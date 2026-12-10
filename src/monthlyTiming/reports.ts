import type {AiDayReport} from '../dayTimeline/ai';
import type {TimingPick,TimingRequest,TimingTopic} from './model';
import {timingRequestKey} from './model';

export interface MonthComparison {summary:string;picks:TimingPick[];weeks:{start:string;end:string;summary:string}[];model:string;createdAt:string;}
export interface TimingDayReport {status:'running'|'complete'|'clarification'|'failed'|'interrupted';report?:AiDayReport;error?:string;}
export interface TimingRecord {days:Record<string,TimingDayReport>;comparison?:MonthComparison;comparisonStatus?:'running'|'complete'|'failed'|'interrupted';comparisonError?:string;}
export const emptyTimingRecord=():TimingRecord=>({days:{}});
export function interruptTimingRecord(record:TimingRecord):TimingRecord{
 return {...record,days:Object.fromEntries(Object.entries(record.days).map(([date,day])=>[date,day.status==='running'?{...day,status:'interrupted'}:day])),...(record.comparisonStatus==='running'?{comparisonStatus:'interrupted'}:{})};
}
export function timingReportKey(month:string,topic:TimingTopic,question:string,request:TimingRequest,modelContext:unknown){
 return JSON.stringify(['qinglan-calendar-v1',month,topic,question,timingRequestKey(request),modelContext]);
}
const storageKey='qinglan.calendar.reports.v1',memory=new Map<string,TimingRecord>();
let loaded=false;
function load(){
 if(loaded)return;loaded=true;
 try{const values=JSON.parse(localStorage.getItem(storageKey)||'[]');if(Array.isArray(values))for(const [key,value] of values){
  if(typeof key==='string'&&value?.days&&typeof value.days==='object'&&!Array.isArray(value.days)&&Object.entries(value.days).every(([date,day])=>/^\d{4}-\d{2}-\d{2}$/.test(date)&&['running','complete','clarification','failed','interrupted'].includes((day as TimingDayReport)?.status)&&(!(day as TimingDayReport).report||(day as TimingDayReport).report?.version==='qinglan-ai-day-v1')))memory.set(key,interruptTimingRecord(value));
 }}catch{/* Keep malformed browser data out of the current report. */}
}
export function readTimingRecord(key:string){load();return memory.get(key)||emptyTimingRecord();}
/** Completed days are checkpointed, so a failed month can continue without paying for them again. */
export function saveTimingRecord(key:string,value:TimingRecord):string{
 load();memory.delete(key);memory.set(key,value);while(memory.size>12)memory.delete(memory.keys().next().value!);
 try{
  const rows=[...memory.entries()];while(rows.length>1&&JSON.stringify(rows).length>1_800_000)rows.shift();
  for(;;){try{localStorage.setItem(storageKey,JSON.stringify(rows));return '';}catch(error){if(rows.length===1)throw error;rows.shift();}}
 }catch{return '本机空间不足，报告暂只保留在当前页面。离开前可导出报告。';}
}
export const timingStatusLabel=(day?:TimingDayReport)=>!day?'未分析':({running:'进行中',complete:'已分析',clarification:'待补充',failed:'失败',interrupted:'已停止'} as const)[day.status];
