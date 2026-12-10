import type {ChartPalace,RuleResult} from '../domain';
import {validPlace,zoneWall,type TimeOptions,type TimeEvidence} from '../timeBasis';
import type {chartWindowsForDay} from '../dayTimeline/model';
import {fiveNotMeet} from '../fiveNotMeet';
import {hourTomb} from '../lifeStages';

export const timingTopics={games:'博戏',wealth:'求财综合',travel:'出行综合',career:'求职综合'} as const;
export type TimingTopic=keyof typeof timingTopics;
export type PickGrade='月首选'|'周优选'|'备选';
export interface TimingPick {windowId:string;date:string;grade:PickGrade;reason:string;door?:string;start?:number;end?:number;}
export interface TimingRequest {timeOptions:TimeOptions;dayPolicy:'23'|'00';}
export type TimingDay=ReturnType<typeof chartWindowsForDay>;
export type TimingPalace=Omit<ChartPalace,'results'>&{season?:string;hits:Pick<RuleResult,'name'|'conditions'>[]};
export interface TimingWindow {
 id:string;date:string;start:number;end:number;pillars:string[];term:string;ju:number;yang:boolean;yuan:string;
 timeBasis?:TimeEvidence;palaces:TimingPalace[];five?:boolean;tomb?:boolean;
}
export interface TimingArchive {
 version:1;month:'2026-12';request:TimingRequest;windows:TimingWindow[];
 picks:Record<TimingTopic,TimingPick[]>;sources:{title:string;location:string}[];method:string;
}

export function validMonth(month:string){return /^(19\d{2}|20\d{2})-(0[1-9]|1[0-2])$/.test(month)&&month>='1901-01';}
export function monthDates(month:string){
 if(!validMonth(month))throw new Error('请选择1901年至2099年的有效月份');
 const [year,m]=month.split('-').map(Number),count=new Date(Date.UTC(year,m,0)).getUTCDate();
 return Array.from({length:count},(_,i)=>month+'-'+String(i+1).padStart(2,'0'));
}
export function shiftMonth(month:string,delta:number){
 monthDates(month);const [y,m]=month.split('-').map(Number),next=new Date(Date.UTC(y,m-1+delta,1)).toISOString().slice(0,7);
 return validMonth(next)?next:month;
}
/** Monday-based weeks, clipped at the civil month's edges. */
export function monthWeeks(month:string){
 const dates=monthDates(month),weeks:string[][]=[];
 for(const date of dates){if(!weeks.length||new Date(date+'T12:00:00Z').getUTCDay()===1)weeks.push([]);weeks.at(-1)!.push(date);}
 return weeks;
}
export function timingRequestKey(request:TimingRequest){
 const {solar,place,scene,reference}=request.timeOptions;
 // Keep the saved representative point, including its version. Never upgrade it in place.
 return JSON.stringify({solar,place,scene,reference,dayPolicy:request.dayPolicy});
}
export function assertTimingRequest(request:TimingRequest){
 if(!validPlace(request.timeOptions.place))throw new Error('请先在起局设置中确认本次问事地点');
 if(request.timeOptions.scene!=='question')throw new Error('日历择时使用本次问事地点，请先切回问事盘');
}
export function timingWindow(window:TimingDay['windows'][number]):TimingWindow{
 const {chart}=window;
 return {id:window.id,date:window.date,start:window.start,end:window.end,pillars:chart.pillars,term:chart.term,ju:chart.ju,yang:chart.yang,yuan:chart.yuan,timeBasis:chart.timeBasis,five:fiveNotMeet(chart.pillars[2][0],chart.pillars[3][0]).matched,tomb:hourTomb(chart.pillars[3]).matched,
  palaces:chart.palaces.map(({results,...p})=>({...p,hits:results.filter(r=>r.status==='matched')}))};
}
function endClock(ms:number,date:string,zone:string,seconds=false){
 const wall=zoneWall(ms,zone);
 return wall.slice(0,10)!==date&&wall.slice(11,19)==='00:00:00'?(seconds?'24:00:00':'24:00'):wall.slice(11,seconds?19:16);
}
/** Only whole minutes wholly inside the actual interval are offered as labels. */
export function timingClock(window:Pick<TimingWindow,'start'|'end'|'date'>,zone:string){
 const start=Math.ceil(window.start/60000)*60000,end=Math.floor(window.end/60000)*60000;
 if(end>start)return zoneWall(start,zone).slice(11,16)+'–'+endClock(end,window.date,zone);
 return zoneWall(window.start,zone).slice(11,19)+'–'+endClock(window.end,window.date,zone,true);
}
export function exactTimingClock(ms:number,zone:string){
 return zoneWall(ms,zone).replace('T',' ')+'.'+String(((ms%1000)+1000)%1000).padStart(3,'0');
}
export function clockBasisLabel(zone:string){return zone==='Asia/Shanghai'?'北京时间':`地点钟表时间（${zone}）`;}
export function dateLabel(date:string){return `${Number(date.slice(5,7))}/${Number(date.slice(8))} 周${'日一二三四五六'[new Date(date+'T12:00:00Z').getUTCDay()]}`;}
export function defaultTimingQuestion(topic:TimingTopic,details:string){
 return `${timingTopics[topic]}：比较所选日期各实际时段，选择可以主动推进的时机，逐段说明条件与限制。${details.trim()?'具体事项：'+details.trim():''}`;
}
