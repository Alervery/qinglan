import type {Chart} from './domain';
import {strikeHits} from './strikePunishment';
import {tombHits} from './threeWondersTomb';
export function urgencyReading(chart:Chart){
 const strikes=strikeHits(chart),tombs=tombHits(chart);
 return {
  chiefStar:{name:chart.chiefStar,palaces:chart.palaces.filter(p=>p.currentStar===chart.chiefStar).map(p=>p.name)},
  spiritChief:chart.palaces.filter(p=>p.deity==='值符').map(p=>p.name),
  doors:chart.palaces.filter(p=>p.id!==5&&['开门','休门','生门'].includes(p.currentDoor)).map(p=>({
   palace:p.name,direction:p.direction,door:p.currentDoor,heaven:p.heaven,earth:p.earth,resident:p.residentStem,
   mainWonder:['乙','丙','丁'].includes(p.heaven),
   conditions:p.results.filter(r=>r.status==='matched').map(r=>({name:r.name,proof:r.conditions})),
   restrictions:[...strikes.filter(s=>s.palace===p.id).map(s=>(s.resident?'寄干':'主干')+s.stem+'击刑'),...tombs.filter(t=>t.palace===p.id).map(t=>(t.resident?'寄干':'主干')+t.stem+'入墓')],
  })),
 };
}
