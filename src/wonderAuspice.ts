import type {Chart} from './domain';
import {factsForChart,type ActionRole} from './scoring/chartFacts';
import {assessPairV3} from './scoring/pairEvaluationV3';
import type {PurposeId,PurposeVariant} from './scoring/purposes.mjs';
import {tombTable} from './threeWondersTomb';

/** Red reasons apply to the actual plate and stem, never to an entire palace. */
export function wonderRestrictions(chart:Chart,actor:ActionRole,purpose:PurposeId,variant:PurposeVariant){
 const result=new Map<string,string[]>();
 const add=(id:number,plate:string,stem:string,reason:string)=>{
  if(!['乙','丙','丁'].includes(stem))return;
  const key=`${id}|${plate}|${stem}`,list=result.get(key)||[];if(!list.includes(reason))list.push(reason);result.set(key,list);
 };
 for(const p of chart.palaces){
  if(p.id===5)continue;
  if(tombTable[p.heaven]?.palace===p.id)add(p.id,'heaven',p.heaven,`${p.heaven}奇入墓。`);
  if(p.residentStem&&tombTable[p.residentStem]?.palace===p.id)add(p.id,'resident',p.residentStem,`寄${p.residentStem}奇入墓。`);
 }
 for(const f of factsForChart(chart,actor,purpose,variant)){
  const pair=assessPairV3(f,null).evaluation;
  if(pair.outcome!=='adverse'&&pair.outcome!=='severe')continue;
  const reason=`天${f.sky}加地${f.earth}：${pair.name}，${pair.reason}`;
  add(f.id,'heaven',f.sky,reason);
  add(f.id,'earth',f.earth,reason);
 }
 return result;
}
