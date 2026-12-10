import type {Chart} from './domain';
export function startingTianyiProof(chart:Chart){
 const origin=chart.palaces.find(p=>p.earth===chart.xunStem);
 const effectiveHourStem=chart.pillars[3][0]==='甲'?chart.xunStem:chart.pillars[3][0];
 const hourPalace=chart.palaces.find(p=>p.earth===effectiveHourStem);
 const host=(id:number|undefined)=>id===5?2:id;
 return {timePillar:chart.pillars[3],xun:chart.xun,instrument:chart.xunStem,origin,
  hostedOrigin:chart.palaces.find(p=>p.id===host(origin?.id)),effectiveHourStem,hourPalace,
  hostedHourPalace:chart.palaces.find(p=>p.id===host(hourPalace?.id)),
  chiefStar:chart.chiefStar,chiefDoor:chart.chiefDoor,
  starLocation:chart.palaces.find(p=>p.currentStar===chart.chiefStar)?.name,
  doorLocation:chart.palaces.find(p=>p.currentDoor===chart.chiefDoor)?.name,
 };
}
