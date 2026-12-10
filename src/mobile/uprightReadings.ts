import type {Chart} from '../domain';
import type {AiDisplayOptions,AiReport,AiTarget} from '../ai/types';
import {buildAiChartFacts} from '../ai/facts';
import {collectChartEvents} from '../chartEventCollection';
import {buildPalaceReadings} from '../PalaceReading';
import {purposeById,effectivePurpose,type PurposeId,type PurposeVariant} from '../scoring/purposes.mjs';
import type {ActionRole} from '../scoring/chartFacts';
import type {UprightReading} from './upright';
import type {UprightObservation} from './uprightTargets';

export interface CompleteUprightReading extends UprightReading {
 purpose:string;variant:string;actor:string;formations:readonly string[];markers:readonly string[];
 favorableNames:readonly string[];focusNames:readonly string[];restrictionNames:readonly string[];
}
type LocalReadings=ReturnType<typeof buildPalaceReadings>;
const unique=(values:readonly string[])=>[...new Set(values.filter(Boolean))];
const actorLabel=(actor:ActionRole)=>actor==='master'?'守待 · 主方':actor==='client'?'主动 · 客方':'主客待定';
export function uprightAiTargetName(target:AiTarget){
 const plate={heaven:'天盘',earth:'地盘',resident:'寄干'}[target.layer as 'heaven'|'earth'|'resident'];
 return (target.branch?target.branch+'支 · ':'')+(plate?plate+' ':'')+target.name;
}

/** Blue keeps the same traditional member/event classification used by the board.
 * It does not declare a whole palace auspicious or derive a score from members. */
export function localUprightFavorable(chart:Chart,actor:ActionRole):UprightObservation[]{
 const events=collectChartEvents(chart,actor),output:UprightObservation[]=[];
 for(const palace of chart.palaces){
  if(palace.id===5)continue;
  for(const event of events)if(event.palace===palace.id&&event.kind==='good')output.push({palaceId:palace.id,name:event.name});
  for(const [plate,stem] of [['天盘',palace.heaven],['寄干',palace.residentStem],['地盘',palace.earth]])if(stem&&['乙','丙','丁'].includes(stem))output.push({palaceId:palace.id,name:plate+' '+stem});
 }
 return output.filter((item,index)=>output.findIndex(other=>other.palaceId===item.palaceId&&other.name===item.name)===index);
}

export function localUprightReadings(chart:Chart,readings:LocalReadings,purpose:PurposeId,variant:PurposeVariant,actor:ActionRole,favorable:readonly UprightObservation[],focus:readonly UprightObservation[]):Map<number,CompleteUprightReading>{
 const rows=new Map<number,CompleteUprightReading>(),birth=chart.timeBasis?.scene==='birth';
 for(const [id,value] of readings){
  const all=[...value.badges,...value.globalEvents],name=(item:typeof all[number])=>(item.palace===null?'全局 · ':'')+item.name;
  rows.set(id,{summary:value.summary,grade:birth?undefined:value.verdict.label,score:birth?undefined:value.score.score??undefined,
   purpose:purposeById(purpose).name,variant:effectivePurpose(purpose,variant).name,actor:actorLabel(actor),fields:value.fields,
   badges:unique(all.map(name)),formations:unique(all.filter(item=>item.type==='pattern').map(name)),markers:unique(all.filter(item=>item.type!=='pattern').map(name)),
   favorableNames:unique(favorable.filter(item=>item.palaceId===id).map(item=>(item.branch?item.branch+'支 · ':'')+item.name)),focusNames:unique(focus.filter(item=>item.palaceId===id).map(item=>(item.branch?item.branch+'支 · ':'')+item.name)),restrictionNames:unique(all.filter(item=>item.kind==='bad').map(name))});
 }
 return rows;
}

/** AI text/grades stay solely from its current report; plain fields remain facts. */
export function aiUprightReadings(chart:Chart,report:AiReport|null,display:AiDisplayOptions,purpose:PurposeId,variant:PurposeVariant):Map<number,CompleteUprightReading>{
 const rows=new Map<number,CompleteUprightReading>();
 for(const facts of buildAiChartFacts(chart,report?.display||display).palaces){
  const reading=report?.palaces.find(item=>item.palaceId===facts.id),forPalace=(items:AiReport['patterns'])=>items.filter(item=>item.palaceId===null||item.palaceId===facts.id).map(item=>(item.palaceId===null?'全局 · ':'')+item.name);
  const formations=forPalace(report?.patterns||[]),markers=forPalace(report?.markers||[]);
  rows.set(facts.id,{summary:reading?[reading.judgment,reading.analysis].filter(Boolean).join('。'):'盘面要素已列在上方，正在按本次事项整理这个方向的建议。',grade:reading?.grade??undefined,score:reading?.score??undefined,
   purpose:report?.purpose||purposeById(purpose).name,variant:report?'':effectivePurpose(purpose,variant).name,actor:report?actorLabel(report.actor):'等待 AI 判断主客',
   fields:facts.dimensions.map(item=>[item.name,item.value] as const),badges:unique([...formations,...markers]),formations:unique(formations),markers:unique(markers),
   favorableNames:unique((report?.highlights.favorable||[]).filter(item=>item.palaceId===facts.id).map(uprightAiTargetName)),focusNames:unique((report?.highlights.focus||[]).filter(item=>item.palaceId===facts.id).map(uprightAiTargetName)),restrictions:(report?.highlights.unfavorable||[]).filter(item=>item.palaceId===facts.id).map(item=>({name:uprightAiTargetName(item),reason:item.reason})),restrictionNames:unique((report?.highlights.unfavorable||[]).filter(item=>item.palaceId===facts.id).map(uprightAiTargetName))});
 }
 return rows;
}
