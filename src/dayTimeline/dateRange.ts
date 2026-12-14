import {zoneWall} from '../timeBasis';
export const rangeMinDate='1901-01-03';
export const rangeMaxDate='2099-12-29';
export const maxRangeDays=32;
export const rangeStartMs=Date.parse(rangeMinDate+'T00:00:00+08:00');
export const rangeEndMs=Date.parse(rangeMaxDate+'T00:00:00+08:00')+86400000;
export function supportsDemoInstant(ms:number){
 return ms>=rangeStartMs&&ms<rangeEndMs;
}
export function supportsTimelineDate(date:string){return date>=rangeMinDate&&date<=rangeMaxDate;}
// Wall time can advance by 32 days even when the elapsed interval spans an extra DST hour.
export function withinCivilLimit(start:number,end:number,zone:string){
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)return false;
 const wall=(ms:number)=>Date.parse(zoneWall(ms,zone)+'Z')+((ms%1000)+1000)%1000;
 return wall(end)-wall(start)<=maxRangeDays*86400000;
}
export function inclusiveRangeDays(start:string,end:string){
 const valid=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
 if(!valid(start)||!valid(end))throw new Error('请选择完整有效的开始日和结束日');
 if(start<rangeMinDate||end>rangeMaxDate)throw new Error('日期超出支持范围');
 if(end<start)throw new Error('结束日不能早于开始日');
 const days=(Date.parse(end+'T00:00:00Z')-Date.parse(start+'T00:00:00Z'))/86400000+1;
 if(days>maxRangeDays)throw new Error(`一次最多选择${maxRangeDays}天，请缩短日期区间`);
 return days;
}
export function calendarMonthDays(month:string){
 const first=new Date(month+'-01T00:00:00Z'),offset=(first.getUTCDay()+6)%7;
 const total=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
 return [...Array(offset).fill(null),...Array.from({length:total},(_,i)=>month+'-'+String(i+1).padStart(2,'0'))] as (string|null)[];
}
