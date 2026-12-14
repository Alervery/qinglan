import {commitRecords,migrateRecords,readRecords} from '../recordStore';
import type {AiDayReport} from '../dayTimeline/ai';
import type {TimingPick,TimingRequest,TimingTopic} from './model';
import {timingRequestKey} from './model';

export interface MonthComparison {summary:string;picks:TimingPick[];weeks:{start:string;end:string;summary:string}[];model:string;createdAt:string;}
export interface TimingDayReport {
 status:'running'|'complete'|'clarification'|'failed'|'interrupted';
 report?:AiDayReport;
 error?:string;
 doorsByWindow?:Record<string,Record<number,string>>;
}
export interface TimingRecord {days:Record<string,TimingDayReport>;comparison?:MonthComparison;comparisonStatus?:'running'|'complete'|'failed'|'interrupted';comparisonError?:string;}
export const emptyTimingRecord=():TimingRecord=>({days:{}});
export function interruptTimingRecord(record:TimingRecord):TimingRecord{
 return {...record,days:Object.fromEntries(Object.entries(record.days).map(([date,day])=>[date,day.status==='running'?{...day,status:'interrupted'}:day])),...(record.comparisonStatus==='running'?{comparisonStatus:'interrupted'}:{})};
}
export function timingReportKey(month:string,topic:TimingTopic,question:string,request:TimingRequest,modelContext:unknown){
 return JSON.stringify(['qinglan-calendar-v1',month,topic,question,timingRequestKey(request),modelContext]);
}
const storageKey='qinglan.calendar.reports.v1';
type CalendarRow={date:string;day:TimingDayReport}|{summary:Omit<TimingRecord,'days'>};
function validDay(date:string,day:TimingDayReport){
 return /^\d{4}-\d{2}-\d{2}$/.test(date)&&['running','complete','clarification','failed','interrupted'].includes(day?.status)
  &&(!day.report||day.report.version==='qinglan-ai-day-v1');
}
function putChanges(store:IDBObjectStore,key:string,value:TimingRecord,previous?:TimingRecord){
 const {days,...summary}=value;
 for(const [date,day] of Object.entries(days)){
  if(day!==previous?.days[date])store.put({date,day},[key,date]);
 }
 if(!previous||previous.comparison!==value.comparison||previous.comparisonStatus!==value.comparisonStatus||previous.comparisonError!==value.comparisonError){
  store.put({summary},[key,'summary']);
 }
}
let migration:Promise<void>|undefined;
function ready(){
 return migration??=migrateRecords('calendar',storageKey,(store,rows)=>{
  if(!Array.isArray(rows))return;
  for(const row of rows){
   if(!Array.isArray(row)||typeof row[0]!=='string'||!row[1]?.days)continue;
   const record:TimingRecord=row[1];
   const days=Object.fromEntries(Object.entries(record.days).filter(([date,day])=>validDay(date,day)));
   putChanges(store,row[0],{...record,days});
  }
 }).catch(error=>{migration=undefined;throw error;});
}
export async function readTimingRecord(key:string):Promise<TimingRecord>{
 await ready();
 const rows=await readRecords<CalendarRow[]>('calendar',store=>store.getAll(IDBKeyRange.bound([key,''],[key,'\uffff'])));
 const value=emptyTimingRecord();
 for(const row of rows){
  if('summary' in row)Object.assign(value,row.summary);
  else if(validDay(row.date,row.day))value.days[row.date]=row.day;
 }
 return interruptTimingRecord(value);
}
export async function saveTimingRecord(key:string,value:TimingRecord,previous?:TimingRecord){
 await ready();
 await commitRecords(['calendar'],tx=>putChanges(tx.objectStore('calendar'),key,value,previous));
}
export const timingStatusLabel=(day?:TimingDayReport)=>!day?'未分析':({running:'进行中',complete:'已分析',clarification:'待补充',failed:'失败',interrupted:'已停止'} as const)[day.status];
