import type {Chart} from '../domain';
import type {ScoreSupport} from './model';
import type {PurposeId,PurposeVariant} from './purposes.mjs';
import type {QfdkPurpose} from './systemPreference';
import {analyzeOpenSource,oceanInput,oceanIntent,type NativeSystem} from './openSource';
import {getYongshenRule} from './vendor/ocean/qimenYongshenRules.mjs';
import {NAMED_FORMATIONS} from './vendor/ocean/qimenScoringEngine.mjs';

type Binding=ScoreSupport['binding'];
const ids=[4,9,2,3,5,7,8,1,6];
export const primaryGoldKey=(palace:number,binding:string,name:string)=>`${palace}|${binding}|${name}`;

/** Read positive components from the same native calculations shown in palace details. */
export function nativeGold(chart:Chart,system:NativeSystem,purpose:PurposeId,variant:PurposeVariant,qPurpose:QfdkPurpose){
 const analysis=analyzeOpenSource(chart,system,purpose,variant,'client',qPurpose),items:ScoreSupport[]=[],primaryKeys=new Set<string>();
 const add=(palace:number,binding:Binding,name:string,value:number,reason:string,limited=false,component:ScoreSupport['component']='formation')=>{
  if(!name||!Number.isFinite(value)||value<=0)return;
  items.push({id:`${system}:${component}:${palace}:${name}`,component,binding,name,palace,value,limited,reason,source:analysis.source});
 };
 const primary=(palace:number,binding:Binding,name:string)=>{if(name)primaryKeys.add(primaryGoldKey(palace,binding,name));};
 if(system==='qfdk'){
  const raw=analysis.raw as {jiuGongAnalysis:Record<string,{xing:string;men:string;shen:string;tianGan:string;diGan:string;kongWang:boolean;menGongRel:string;keYing?:{name:string;jiXiong:string;explain:string}}>;geju:{gong?:string;name:string;jiXiong:string}[];analysis:{yongShen?:{name:string;gong:string}|null}};
  for(const p of analysis.palaces){
   const a=raw.jiuGongAnalysis[p.id],factor=a.kongWang?.5:1,find=(name:string)=>Number(p.lines.find(l=>l.name===name)?.value)||0;
   const door=find('八门'),relation=find('门宫关系'),doorNet=(door+relation)*factor;
   // Combine door identity with its own palace relation; a negative or zero result is not support.
   add(p.id,'door',a.men,doorNet,`${a.men}：门项${door>0?'+':''}${door}，门宫关系${relation>0?'+':''}${relation}${a.kongWang?'；本宫空亡后减半':''}。`,a.kongWang||relation<0,'door');
   const star=find('星宫关系')*factor;
   const displayed=chart.palaces.find(x=>x.id===p.id)!;
   add(p.id,'star',displayed.currentStar,star,`${displayed.currentStar}与宫的关系${a.kongWang?'经空亡减半后':''}提供助力。`,a.kongWang,'star');
   add(p.id,'deity',displayed.deity,find('八神')*factor,`${displayed.deity}在本宫提供助力${a.kongWang?'，空亡后减半':''}。`,a.kongWang,'deity');
   if(a.keYing?.jiXiong==='ji'){
    const reason=`天${a.tianGan}加地${a.diGan}：${a.keYing.name}，${a.keYing.explain}${a.kongWang?'；空亡后减半':''}。`;
    add(p.id,'heaven',a.tianGan,1.5*factor,reason,a.kongWang,'stems');
    add(p.id,'earth',a.diGan,1.5*factor,reason,a.kongWang,'stems');
    if(raw.geju.some(g=>g.gong===String(p.id)&&g.name===a.keYing!.name&&g.jiXiong==='ji'))add(p.id,'patterns',a.keYing.name,1.5*factor,reason,a.kongWang);
   }
  }
  const focus=raw.analysis.yongShen,focusPalace=focus&&chart.palaces.find(p=>p.id===Number(focus.gong));
  if(focus&&focusPalace){if(focus.name===focusPalace.currentDoor)primary(focusPalace.id,'door',focus.name);if(focus.name===focusPalace.currentStar)primary(focusPalace.id,'star',focus.name);if(focus.name===focusPalace.deity)primary(focusPalace.id,'deity',focus.name);if(focus.name===focusPalace.heaven)primary(focusPalace.id,'heaven',focus.name);}
  return {items,primaryKeys,analysis};
 }
 const raw=analysis.raw as {yongshen_nodes:{palace_index:number}[];adjustments:{layer:string;signal:string;effect:string;palace_index?:number|null}[];deltas:{named_formation:number;void_modifier_applied:boolean}};
 const intent=oceanIntent(chart,purpose,variant,'client'),input=oceanInput(chart,intent),rule=getYongshenRule(intent.category,intent.subcategory);
 const symbols=(rule.outputRequirements?.scoreAuditMustIncludeAtLeastOneOf||[]) as string[];
 for(const node of raw.yongshen_nodes){
  const p=input.find(v=>v.index===node.palace_index);if(!p)continue;const id=ids[p.index];
  for(const symbol of symbols){
   if(symbol==='日干'&&p.isDayStem){if(p.sky===intent.dayStem)primary(id,'heaven',p.sky);else if(intent.dayStem==='甲'&&p.sky===p.sky_stems[0])primary(id,'heaven',p.sky);}
   else if(symbol==='时干'&&p.isHourStem){if(p.sky===intent.hourStem)primary(id,'heaven',p.sky);else if(intent.hourStem==='甲'&&p.sky===p.sky_stems[0])primary(id,'heaven',p.sky);}
   else if(symbol==='值使门'&&p.isZhiShi)primary(id,'door',p.door);
   else {const name=symbol.replace(/星$/,'');if(p.door===name)primary(id,'door',name);if(p.star===name)primary(id,'star',name);const original=chart.palaces.find(v=>v.id===id)!;if(p.god===name)primary(id,'deity',original.deity);if(p.sky===name)primary(id,'heaven',name);if(p.earth===name)primary(id,'earth',name);}
  }
 }
 for(const p of analysis.palaces){
  const inputPalace=input.find(v=>ids[v.index]===p.id)!;
  const rawPalace=chart.palaces.find(v=>v.id===p.id)!;
  const find=(name:string)=>Number(p.lines.find(l=>l.name===name)?.value)||0;
  const baseDoor=find('门'),doorLimit=inputPalace.isDoorPressured;
  add(p.id,'door',rawPalace.currentDoor,baseDoor,`${rawPalace.currentDoor}在本次事项的单宫能量中提供助力${doorLimit?'，门迫后已折减':''}。`,doorLimit,'door');
  const starDelta=find('星'),ground=find('月令与刑墓');
  // Month condition and tomb/punishment affect the star's same palace energy.
  add(p.id,'star',rawPalace.currentStar,starDelta+ground,`${rawPalace.currentStar}与月令、刑墓合看，净作用${starDelta+ground>0?'+':''}${starDelta+ground}。`,ground<0,'star');
  add(p.id,'deity',rawPalace.deity,find('神'),`${rawPalace.deity}在本次事项的单宫能量中提供助力。`,false,'deity');
 }
 for(const hit of raw.adjustments.filter(a=>a.layer==='named_formation'&&Number(a.effect)>0&&a.palace_index!=null)){
  const id=ids[hit.palace_index!],p=chart.palaces.find(v=>v.id===id),formation=(NAMED_FORMATIONS as {name:string;sky?:string;earth?:string}[]).find(f=>f.name===hit.signal);
  if(!p)continue;
  const limited=raw.deltas.named_formation===20||raw.deltas.void_modifier_applied,reason=`${hit.signal}符合本次事项的格局助力；多项格局与空亡须合看。`;
  add(id,'patterns',hit.signal,Number(hit.effect),reason,limited);
  if(formation?.sky===p.heaven&&formation?.earth===p.earth){add(id,'heaven',p.heaven,Number(hit.effect),reason,limited,'stems');add(id,'earth',p.earth,Number(hit.effect),reason,limited,'stems');}
 }
 return {items,primaryKeys,analysis};
}
