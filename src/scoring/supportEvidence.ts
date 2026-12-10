import type {ScoreFacts} from './core.mjs';
import type {ScoreComponent,ScoredFormation,ScoreSupport,ScoreEffect,ScoreAssessment} from './model';
import {traditionalClass} from '../traditionalClasses';
/** Only explicit positive evidence lights gold. A low nonzero fit score is not support. */
export function scoreSupportEvidence(f:ScoreFacts,components:ScoreComponent[],formations:ScoredFormation[],outer:{applied:number;bestBranches:string[]},effects:ScoreEffect[]=[],stems?:ScoreAssessment<number|null>['stems']):ScoreSupport[]{
 const out:ScoreSupport[]=[];
 const add=(c:ScoreComponent,binding:ScoreSupport['binding'],name:string,value=c.effective??0,reason?:string)=>{
  if(!c.positive||c.effective===null||c.effective<=0)return;
  const caution=effects.filter(e=>e.target===c.id&&e.kind==='warningOnly').map(e=>e.reason).join('');
  out.push({id:c.id+':'+f.id+':'+name,component:c.id,binding,name,palace:f.id,value,limited:c.nominal!==null&&c.effective<c.nominal,reason:reason||name+'：'+c.reason+caution,source:c.source});
 };
 for(const c of components){
  if(c.id==='door')add(c,'door',f.door);
  if(c.id==='star')add(c,'star',f.star);
  if(c.id==='deity'&&traditionalClass(f.deity,'deity',f.actor,f.monthBranch)?.kind==='good')add(c,'deity',f.deity);
  if(c.id==='stems'&&stems?.positive){
   const good=(s:string)=>'甲乙丙丁戊'.includes(s)&&s.length===1;
   const members=stems.method==='pair'?[{name:f.sky,binding:'heaven' as const},{name:f.earth,binding:'earth' as const}]:[{name:f.sky,binding:'heaven' as const},{name:f.earth,binding:'earth' as const}].filter(x=>good(x.name)||x.name===f.xunStem);
   for(const m of members)add(c,m.binding,m.name,(c.effective??0)/members.length,f.sky+'加'+f.earth+'共同形成天地干助力，本组共'+c.effective+'分；成员不另领取整组分。'+c.reason);
  }
 }
 for(const g of formations)if(g.counted&&g.applicable&&g.effective>0)out.push({id:g.id,component:'formation',binding:'patterns',name:g.name,palace:f.id,value:g.effective,limited:g.effective<g.nominal,reason:g.name+'：本次采用的新增组合助力'+g.effective+'分。',source:g.source});
 if(outer.applied>0)for(const b of f.outerByBranch||[])if(outer.bestBranches.includes(b.branch)){
  const entries=[['monthGeneral',b.monthGeneral,['太冲','小吉','从魁'].includes(b.monthGeneral)],['jianchu',b.jianchu,['除','危','定','开'].includes(b.jianchu)],['heavenGeneral',b.heavenGeneral,['六合','太阴','太常'].includes(b.heavenGeneral)]] as const;
  const matched=entries.filter(x=>x[2]);
  for(const [binding,name] of matched)out.push({id:'outer:'+b.branch+':'+binding,component:'outer',binding,name,palace:f.id,branch:b.branch,value:outer.applied/matched.length,limited:false,reason:b.branch+'支'+name+'参与本次外圈增强；该支实际共增加'+outer.applied+'分，各项不重复领取整组增益。',source:'实际外圈落支与有界增强结果'});
 }
 return out;
}
