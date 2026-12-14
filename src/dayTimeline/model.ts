import type {Chart} from '../domain';
import {inclusiveRangeDays,maxRangeDays} from './dateRange';
import {computeChart} from '../engine';
import {localInstant,validPlace,zoneWall,type TimeOptions} from '../timeBasis';
import {scorePreparedDay,type DirectionScore,type ScoreReport} from '../scoring/runtime';
import {bestPalacesForRows} from '../scoring/briefAnalysis';
import {palaceVerdict} from '../scoring/verdict';
import type {ActionRole} from '../scoring/chartFacts';
import type {PurposeId,PurposeVariant} from '../scoring/purposes.mjs';
import type {QfdkPurpose,ScoringSystem} from '../scoring/systemPreference';

export interface DayRequest {
 date:string;days:number;timeOptions:TimeOptions;dayPolicy:'23'|'00';
 purpose:PurposeId;variant:PurposeVariant;actor:ActionRole;system:ScoringSystem;qfdkPurpose:QfdkPurpose;
}
export interface DayWindow {
 id:string;date:string;start:number;end:number;chart:Chart;hour:string;clockLabel:string;effectiveLabel:string;
 rows:DirectionScore[];bestPalaces:number[];grade:string;score:number|null;rank:number;featured:boolean;
}
export interface DayTimelineData {key:string;request:DayRequest;days:{date:string;start:number;end:number;windows:DayWindow[];report:ScoreReport;featuredIds:string[]}[];}

export function addCivilDays(date:string,count:number){
 const ms=Date.parse(date+'T00:00:00Z');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,10)!==date)throw new Error('请选择有效日期');
 return new Date(ms+count*86400000).toISOString().slice(0,10);
}
export function civilDayBounds(date:string,zone:string){
 addCivilDays(date,0);
 const start=localInstant(date+'T00:00',zone),end=localInstant(addCivilDays(date,1)+'T00:00',zone);
 if(!Number.isFinite(start+end)||end<=start)throw new Error('这一天的当地时间无法确定，请检查地点和时区');
 return {start,end};
}
export function dayRequestKey(request:DayRequest){
 const {date,days,dayPolicy,purpose,variant,actor,system,qfdkPurpose,timeOptions:{solar,place,scene,reference}}=request;
 const location=place?Object.fromEntries(Object.keys(place).sort().map(k=>[k,place[k as keyof typeof place]])):null;
 return JSON.stringify({date,days,dayPolicy,purpose,variant,actor,system,qfdkPurpose,timeOptions:{solar,place:location,scene,reference}});
}
/** Whole days follow the selected place's civil calendar. Every intra-day
 * cut comes from the existing engine: solar hour/day changes and actual terms. */
export function chartWindowsForDay(date:string,timeOptions:TimeOptions,dayPolicy:'23'|'00',check?:()=>void){
 if(!validPlace(timeOptions.place))throw new Error('请先确认本次起局地点');
 if(timeOptions.scene!=='question')throw new Error('请切换问事盘，再查看一天的行动时段');
 const {start,end}=civilDayBounds(date,timeOptions.place.zone),windows:Omit<DayWindow,'rows'|'bestPalaces'|'grade'|'score'|'rank'|'featured'>[]=[];
 let at=start;
 while(at<end){
  check?.();
  const chart=computeChart(at,dayPolicy,start,undefined,timeOptions),next=Math.min(end,Date.parse(chart.nextRelevantBoundary));
  if(!Number.isFinite(next)||next<=at)throw new Error('该日期的时辰边界未能确定，请换一个日期重试');
  const clockLabel=zoneWall(at,timeOptions.place.zone).slice(11,16)+'–'+(next===end?'24:00':zoneWall(next,timeOptions.place.zone).slice(11,16));
  windows.push({id:new Date(at).toISOString(),date,start:at,end:next,chart,hour:chart.pillars[3],clockLabel,effectiveLabel:chart.timeBasis?.effectiveWall.slice(11,16)||clockLabel.slice(0,5)});
  at=next;if(windows.length>64)throw new Error('该日期的时段数异常，请检查起局设置');
 }
 return {date,start,end,windows};
}
/** Select existing range ranks, without averaging eight palaces or inventing
 * another score. Ties at the last selected rank remain tied. */
export function featuredDayWindowIds(windows:DayWindow[],limit=3){
 const candidates=windows.filter(w=>w.rank>0&&w.bestPalaces.length).sort((a,b)=>a.rank-b.rank||a.start-b.start);
 const cutoff=candidates[Math.min(limit,candidates.length)-1]?.rank;
 return cutoff===undefined?[]:candidates.filter(w=>w.rank<=cutoff).map(w=>w.id);
}
type Prepared=ReturnType<typeof chartWindowsForDay>;
export type TimelineWindow=Omit<DayWindow,'chart'|'rows'>;
export type TimelinePreview={
 key:string;request:DayRequest;
 days:Array<Pick<Prepared,'date'|'start'|'end'>&{windows:TimelineWindow[];featuredIds:string[]}>;
};

export function scoreTimelineDay(current:Prepared,request:DayRequest,check?:()=>void):DayTimelineData['days'][number]{
 const report=scorePreparedDay({...request,start:current.start,end:current.end},current.windows,check);
 const byTime=new Map<string,DirectionScore[]>();
 for(const row of report.directions){
  const list=byTime.get(row.start);
  if(list)list.push(row);else byTime.set(row.start,[row]);
 }
 const windows:DayWindow[]=current.windows.map(window=>{
  const rows=byTime.get(window.id)!;
  const bestPalaces=bestPalacesForRows(rows);
  const first=rows.find(row=>bestPalaces.includes(row.palaceId)),verdict=first?palaceVerdict(first.calculation,request.actor):null;
  return {...window,rows,bestPalaces,grade:verdict?.label||'暂无推荐',score:first?.calculation.score??null,rank:first?.rank||0,featured:false};
 });
 const featuredIds=featuredDayWindowIds(windows);
 for(const window of windows)window.featured=featuredIds.includes(window.id);
 return {...current,windows,report,featuredIds};
}
function* timeline(request:DayRequest,check?:()=>void){
 if(!Number.isInteger(request.days)||request.days<1||request.days>maxRangeDays)throw new Error('请选择1至'+maxRangeDays+'天的日期区间');
 inclusiveRangeDays(request.date,addCivilDays(request.date,request.days-1));
 for(let d=0;d<request.days;d++){
  const current=chartWindowsForDay(addCivilDays(request.date,d),request.timeOptions,request.dayPolicy,check);
  yield scoreTimelineDay(current,request,check);
 }
}
export function buildDayTimeline(request:DayRequest,progress?:(day:number,windows:number)=>void):DayTimelineData{
 const days:DayTimelineData['days']=[];
 for(const day of timeline(request)){
  progress?.(days.length,day.windows.length);days.push(day);
 }
 return {key:dayRequestKey(request),request,days};
}
export function buildTimelinePreview(request:DayRequest,check?:()=>void):TimelinePreview{
 const days:TimelinePreview['days']=[];
 for(const {report,windows,...day} of timeline(request,check)){
  days.push({...day,windows:windows.map(({chart,rows,...summary})=>summary)});
 }
 return {key:dayRequestKey(request),request,days};
}

