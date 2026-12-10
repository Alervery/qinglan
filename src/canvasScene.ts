import type {Chart} from './domain';
import type {CanvasRing} from './canvasModel';
import {directionPalaces} from './canvasModel';
import {palaces} from './knowledge';
import {extensionTemplates} from './extensionRings';
import {placeJianchu,placeHeavenGenerals} from './extensionPlacement';
import {placeMonthGeneral} from './monthGeneral';
import {stagesFor} from './lifeStages';
import {jadeDoorForChart} from './jadeDoor';
import {guiNetPositions} from './guiNet';
import {doorPalaceRelation} from './doorPalaceRelation';
import {strikeHits} from './strikePunishment';
import {tombHits} from './threeWondersTomb';

export type SceneContext={chart:Chart;base:boolean;general:string;lifeStem:string};
/** One projection for all three shapes. Animation never computes a landing. */
export function projectCanvasRing(r:CanvasRing,{chart,base,general,lifeStem}:SceneContext):CanvasRing{
 if(r.system==='lifeStages')return {...r,name:`十二长生 · 参考${lifeStem}`,cells:stagesFor(lifeStem)};
 if(r.system==='branch')return {...r,name:'二十四山 · 固定方位'};
 if(r.system==='monthGeneral')return {...r,name:base?'十二月将 · 原支参考':'十二月将 · 加时演示',cells:base?[...extensionTemplates[1].cells]:placeMonthGeneral(general,chart.pillars[3][1])};
 if(r.system==='jianchu')return {...r,name:base?'十二建除 · 名目参考':'十二建除 · 月建加时',cells:base?[...extensionTemplates[2].cells]:placeJianchu(chart.pillars[1][1],chart.pillars[3][1])};
 if(r.system==='heavenGeneral')return {...r,name:base?'十二天将 · 名目参考':'十二天将 · 当前落支',cells:base?[...extensionTemplates[3].cells]:placeHeavenGenerals(general,chart.pillars[3][1],chart.pillars[2][0]).cells};
 if(!r.binding)return r;
 const cells=directionPalaces.map(id=>{
  const fixed=palaces.find(p=>p.id===id)!,current=chart.palaces.find(p=>p.id===id)!;
  if(r.binding==='star')return base?fixed.star:current.currentStar==='天芮'?'天芮\n天禽':current.currentStar;
  if(r.binding==='door')return base?fixed.door:current.currentDoor;
  if(r.binding==='deity')return current.deity;
  if(r.binding==='heaven')return current.residentStem?current.heaven+'\n寄'+current.residentStem:current.heaven;
  if(r.binding==='earth')return current.earth;
  if(r.binding==='patterns')return current.results.filter(x=>x.status==='matched').map(x=>x.name).join('\n');
  return fixed.name;
 });
 return {...r,cells,name:r.binding==='star'?(base?'本位九星':'本局九星'):r.binding==='door'?(base?'本位八门':'本局八门'):r.binding==='deity'?(base?'八神〔神盘〕·冻结参考':'本局八神〔神盘〕'):r.name};
}
export function centerScene(chart:Chart){
 const center=chart.palaces.find(p=>p.id===5),resident=chart.palaces.find(p=>p.residentStem);
 const effective=chart.pillars?.[3]?.[0]==='甲'?chart.xunStem:chart.pillars?.[3]?.[0];
 return {earth:center?.earth||'',residentStem:resident?.residentStem||'',residentPalace:resident?.id??null,residentName:resident?.name||'待核',hourLocated:!!effective&&center?.earth===effective};
}
export function currentCenterNote(chart:Chart){const c=centerScene(chart);return `中五宫 · 土\n地盘干：${c.earth}\n天禽随天芮 → ${c.residentName}\n寄干：${c.residentStem} → ${c.residentName}`;}
/** Development-only evidence consumed by DOM verification, never by animation. */
export function canvasAuditSnapshot(chart:Chart,rings:CanvasRing[]){return {
 fingerprint:chart.fingerprint,time:chart.inputTime,chiefStar:chart.chiefStar,chiefDoor:chart.chiefDoor,center:centerScene(chart),
 palaces:chart.palaces.map(p=>({id:p.id,earth:p.earth,heaven:p.heaven,resident:p.residentStem||'',star:p.currentStar,door:p.currentDoor,deity:p.deity,matched:p.results.filter(r=>r.status==='matched').map(r=>r.name)})),
 rings:rings.map(r=>({id:r.id,binding:r.binding,system:r.system,cells:r.cells})),
 events:{jade:jadeDoorForChart(chart).filter(v=>v.status==='matched').map(v=>v.palace.id),net:guiNetPositions(chart).map(v=>({palace:v.palaceId,resident:v.resident})),door:chart.palaces.filter(p=>p.id!==5).flatMap(p=>{const v=doorPalaceRelation(p);return v.doorControls||v.palaceControls?[{palace:p.id,label:v.label}]:[];}),strikes:strikeHits(chart),tombs:tombHits(chart)},
};}
