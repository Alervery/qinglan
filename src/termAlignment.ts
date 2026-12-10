import {calendarAt,solarAt} from './engine';
import {jiazi} from './knowledge';
const dayMs=86400000;
export function classifyTermAlignment(termDay:number,headDay:number){return headDay===termDay?'正授':headDay<termDay?'超神':'接气';}
export function termAlignmentReference(ms:number,dayPolicy:'23'|'00'='23'){
 const c=calendarAt(ms,dayPolicy),term=c.l.getPrevJieQi(false);const termMs=Date.parse(term.getSolar().toYmdHms().replace(' ','T')+'+08:00');
 const lunar=solarAt(termMs).getLunar();const dayPillar=dayPolicy==='23'?lunar.getDayInGanZhiExact():lunar.getDayInGanZhiExact2();
 const index=jiazi.indexOf(dayPillar),phase=index%15;
 const dayOrdinal=Math.floor((termMs+8*3600000+(dayPolicy==='23'?3600000:0))/dayMs);
 const offset=phase<10?-phase:15-phase;
 const headOrdinal=dayOrdinal+offset;
 const headIndex=(index+offset+60)%60;
 const date=(ordinal:number)=>new Date(ordinal*dayMs).toISOString().slice(0,10);
 return {term:term.getName(),termMs,termDay:date(dayOrdinal),termDayPillar:dayPillar,termYuan:phase<5?'上元':phase<10?'中元':'下元',
  head:jiazi[headIndex],headDay:date(headOrdinal),headStart:headOrdinal*dayMs-8*3600000-(dayPolicy==='23'?3600000:0),
  previousHead:jiazi[(index-phase+60)%60],previousHeadDay:date(dayOrdinal-phase),
  nextHead:jiazi[(index-phase+15+60)%60],nextHeadDay:date(dayOrdinal-phase+15),
  offsetDays:offset,state:classifyTermAlignment(dayOrdinal,headOrdinal),dayPolicy,
  basis:'交节日元序参考：上中元取本周期上元符头，下元取下一上元符头；非连续置闰配属算法',
  currentFuTou:c.fuTou,currentYuan:['上元','中元','下元'][c.yuan],
 };
}
