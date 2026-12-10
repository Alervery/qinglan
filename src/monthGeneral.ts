import {solarAt,formatTime} from './engine';
import {branchCells,monthGeneralCells} from './extensionRings';
export const monthByQi:Record<string,string>={冬至:'大吉',大寒:'神后',雨水:'登明',春分:'河魁',谷雨:'从魁',小满:'传送',夏至:'小吉',大暑:'胜光',处暑:'太乙',秋分:'天罡',霜降:'太冲',小雪:'功曹'};
export function generalWindow(ms:number){const l=solarAt(ms).getLunar();const a=l.getPrevQi(false),b=l.getNextQi(false);const epoch=(q:any)=>Date.parse(q.getSolar().toYmdHms().replace(' ','T')+'+08:00');return {name:monthByQi[a.getName()],term:a.getName(),nextTerm:b.getName(),start:epoch(a),end:epoch(b)};}
export function placeMonthGeneral(name:string,hourBranch:string){const origin=monthGeneralCells.indexOf(name),target=branchCells.indexOf(hourBranch);if(origin<0||target<0)throw new Error('月将或时支无效');return branchCells.map((_,i)=>monthGeneralCells[(i-target+origin+12)%12]);}
export function windowExplanation(ms:number){const w=generalWindow(ms);return `从${formatTime(w.start)}（${w.term}交节）到${formatTime(w.end)}（${w.nextTerm}交节前），这套中气换将规则选${w.name}作为月将。不是从农历初一换将。`;}
