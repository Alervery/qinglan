import {calculate,type ScoreFacts,type ScoreCalculation} from './core.mjs';
export type {ScoreFacts,ScoreCalculation} from './core.mjs';
export const scoringVersion='purpose-engineering-v0.8';
export interface ScoredCandidate {id:string;rank:number;tieCount:number;facts:ScoreFacts;calculation:ScoreCalculation;}
/** Source compatibility belongs before arithmetic. Unsupported author profiles are not coerced into B. */
export function scoreFacts(facts:ScoreFacts,profile='B'){
 if(profile!=='B')throw new Error('当前仅启用费书主体＋显式工程映射；余书完整评分尚缺数据');
 if(!['client','master','unknown'].includes(facts.actor))throw new Error('缺少本次主客状态，不默认客方');
 if(!'甲乙丙丁戊己庚辛壬癸'.includes(facts.dayStem)||facts.dayStem.length!==1)throw new Error('缺少问事日干，不能套用教学日限制');
 if(!Number.isInteger(facts.id)||facts.id<1||facts.id>9||facts.id===5)throw new Error('择方须为外八宫');
 if(!facts.patterns.some(p=>p.role==='主干'&&p.stem===facts.sky&&p.earth===facts.earth))throw new Error('缺主干有序配对，不可当中性');
 if(!['旺','相','休','废','囚'].includes(facts.starState))throw new Error('月令状态缺失或不支持');
 if(!facts.rawByBranch.length)throw new Error('缺少实际支位，不能评估空支或外圈');
 if(!['开门','休门','生门','伤门','杜门','景门','死门','惊门'].includes(facts.door)||!['天蓬','天芮','天冲','天辅','天心','天柱','天任','天英','天禽'].includes(facts.star))throw new Error('星门名不支持');
 const result=calculate(facts,'B');
 if(!Number.isFinite(result.score)||!Number.isFinite(result.raw)||result.score<0||result.score>100)throw new Error('评分输入不完整，停止排序');
 return result;
}
export function rankFacts(facts:ScoreFacts[]):ScoredCandidate[]{
 const ids=facts.map(f=>`${f.hour}:${f.id}`);
 if(new Set(ids).size!==ids.length)throw new Error('同一时柱宫位重复；跨日期须由时间窗口排序器分组');
 const results=facts.map((f,i)=>({id:ids[i],facts:f,calculation:scoreFacts(f),rank:0,tieCount:0}));
 results.sort((a,b)=>b.calculation.score-a.calculation.score||a.facts.h-b.facts.h||a.facts.id-b.facts.id);
 return results.map(r=>({...r,rank:1+results.filter(x=>x.calculation.score>r.calculation.score).length,tieCount:results.filter(x=>x.calculation.score===r.calculation.score).length}));
}
