import type {ScoreFacts} from './core.mjs';
import {evaluatePair,pairRules,type PairEvaluation} from './pairRules';
import {pairTier} from './rulesV3';
import type {FitTier} from './model';
export interface PairAssessmentV3 {evaluation:PairEvaluation;disposition:'tier'|'general'|'blocked'|'missing';tier?:FitTier;}
const rows=new Map(pairRules.map(r=>[r.pair,r]));
const topicNames:Record<string,string>={wealth:'求财交易',debt:'催收索债',career:'求职任职',exam:'学习考试',relationship:'婚恋交往',cooperation:'合作交涉',health:'求医休养',travel:'出行搬迁',legal:'诉讼调解',lost:'寻人寻物',games:'竞赛游乐',shopping:'购物',other:'综合事项'};
export function assessPairV3(f:ScoreFacts,doorTier:FitTier|null):PairAssessmentV3{
 // Old +/- values belong to v2 only. v3 consumers receive the outcome, never phantom extra points.
 const raw=evaluatePair(f);
 const evaluation={...raw,reason:raw.reason.replace(/\b(wealth|debt|career|exam|relationship|cooperation|health|travel|legal|lost|games|shopping|other)\b/g,t=>topicNames[t]),bonus:0,penalty:0},r=rows.get(evaluation.key);
 if(evaluation.needs)return {evaluation,disposition:'missing'};
 if(!r)return {evaluation,disposition:/^[甲乙丙丁戊己庚辛壬癸]{2}$/.test(evaluation.key)?'general':'missing'};
 if(evaluation.outcome==='notApplicable')return {evaluation,disposition:'general'};
 if(r.mode==='retreat'){
  if(f.purpose==='cooperation'&&f.variant==='confidential')return {evaluation:{...evaluation,outcome:'good',reason:r.meaning+'；本次明确为保密协商，按此用途读取。'},disposition:'tier',tier:1};
  if(r.pair==='己乙')return {evaluation:{...evaluation,outcome:'neutral',reason:r.meaning+'；本次不借隐遁之利，按“其他事情平平”读取。'},disposition:'tier',tier:.5};
  return {evaluation:{...evaluation,outcome:'notApplicable',reason:r.meaning+'；守待不等于隐遁，不领取退避专项助力。'},disposition:'general'};
 }
 if(evaluation.dependency==='bound'&&evaluation.outcome==='neutral')return {evaluation,disposition:'blocked'};
 if(evaluation.dependency==='door'&&evaluation.outcome==='good'&&doorTier===0)return {evaluation:{...evaluation,reason:evaluation.reason+'门作用失效，取消依门吉助，改读通用条件。'},disposition:'blocked'};
 if((r.mode==='activeBad'||r.mode==='star')&&evaluation.outcome==='neutral')return {evaluation,disposition:'general'};
 const tier=pairTier[evaluation.outcome as keyof typeof pairTier];
 return tier===undefined?{evaluation,disposition:'general'}:{evaluation,disposition:'tier',tier};
}
