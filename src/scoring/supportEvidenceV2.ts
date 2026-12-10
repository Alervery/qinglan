import type {ScoreFacts} from './core.mjs';
import type {ScoreComponent,ScoredFormation,ScoreSupport,ScoreEffect} from './modelV2';
import {purposeDoorRule,topicSupports} from './purposeRulesV2';
import {traditionalClass} from '../traditionalClasses';
/** Evidence attached to the score itself. Visuals consume it, never rescore a term. */
export function scoreSupportEvidence(f:ScoreFacts,components:ScoreComponent[],formations:ScoredFormation[],outer:{applied:number;bestBranches:string[]},effects:ScoreEffect[]=[]):ScoreSupport[]{
 const out:ScoreSupport[]=[],doorRule=purposeDoorRule(f.purpose,f.variant,f.door),topic=topicSupports(f.purpose,f.variant);
 const add=(component:ScoreComponent['id'],binding:ScoreSupport['binding'],name:string,accept:boolean)=>{
  const c=components.find(c=>c.id===component);
  if(!accept||!c||c.effective===null||c.effective<=0)return;
  const caution=effects.filter(e=>e.target===component&&e.kind==='warningOnly').map(e=>e.reason).join('');
  out.push({id:component+':'+f.id+':'+name,component,binding,name,palace:f.id,value:c.effective,limited:c.nominal!==null&&c.effective<c.nominal,reason:name+'：本次'+c.name+'有效贡献'+c.effective+'分。'+caution,source:c.source});
 };
 add('door','door',f.door,doorRule.suitable.includes(f.door)||doorRule.genericFallback&&['开门','休门','生门'].includes(f.door));
 add('sky','heaven',f.sky,true);add('earth','earth',f.earth,true);
 add('deity','deity',f.deity,traditionalClass(f.deity,'deity',f.actor,f.monthBranch)?.kind==='good');
 add('star','star',f.star,traditionalClass(f.star,'star')?.kind==='good'||!!topic?.stars.includes(f.star));
 for(const g of formations)if(g.applicable&&g.effective>0)out.push({id:g.id,component:'formation',binding:'patterns',name:g.name,palace:f.id,value:g.effective,limited:g.effective<g.nominal,reason:g.name+'：本次有效助力'+g.effective+'分，同宫吉格取最高一项。',source:g.source});
 if(outer.applied>0)for(const b of f.outerByBranch||[])if(outer.bestBranches.includes(b.branch)){
  for(const [binding,name,matched] of [['monthGeneral',b.monthGeneral,['太冲','小吉','从魁'].includes(b.monthGeneral)],['jianchu',b.jianchu,['除','危','定','开'].includes(b.jianchu)],['heavenGeneral',b.heavenGeneral,['六合','太阴','太常'].includes(b.heavenGeneral)]] as const)
   if(matched)out.push({id:'outer:'+b.branch+':'+binding,component:'outer',binding,name,palace:f.id,branch:b.branch,value:2,limited:false,reason:b.branch+'支'+name+'：已计入本次同支外圈助力。',source:'本次评分的实际外圈落支与取用结果'});
 }
 return out;
}
