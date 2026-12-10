import {analyzeOpenSource,nativeCalculation} from './openSource';
import type {ScoringSystem,QfdkPurpose} from './systemPreference';
import {buildFocusReading} from './focusReading';
import type {Chart} from '../domain';
import {hostGuestEvidence} from './hostGuestEvidence';
import {computeChart} from '../engine';
import {validPlace,basisOptions,type TimeOptions} from '../timeBasis';
import {factsForChart,type ActionRole,ringCoverage} from './chartFacts';
import {scoreFacts,scoringVersion,type ScoreFacts,type ScoreCalculation} from './score';
import {balancedScore} from './balanced';
import {chartScoringOptions} from './chartOptions';
import {scoreVersion,eligibilityOrder} from './model';
import {readYuCombinations,yuFlyingStarsForChart} from '../yuThreeCombinations';
import {effectivePurpose,type PurposeId,type PurposeVariant} from './purposes.mjs';
import {buildLocalScoreSummary} from './summary';
export interface DirectionScore {id:string;start:string;end:string;chartId:string;fingerprint:string;palaceId:number;direction:string;rank:number;tieCount:number;facts:ScoreFacts;calculation:ScoreCalculation<number|null>;}
export interface ScoreReport {system?:ScoringSystem;qfdkPurpose?:QfdkPurpose;version:string;purpose:PurposeId;variant:PurposeVariant;purposeName:string;purposeScope:string;actor:ActionRole;calibration:'uncalibrated';scope:'snapshot'|'range';start:string;end:string;timeOptions?:TimeOptions;dayPolicy:'23'|'00';complete:boolean;windows:number;directions:DirectionScore[];directionCount?:number;coverage:typeof ringCoverage;warnings:string[];sensitivity:{name:string;bestIds:string[]}[];robustness:{stableBest:boolean;candidateIds:string[];scope:string};}
const warnings=['余书印145页六项比例用于分项；每个等级的换分由本程序明确设定。','余书已核盘表提供本局紫白飞星；费书干格解读单列；外圈按本局实际同支命中作有界增强，最高6分，不解除取用限制。'];
function sorted(rows:DirectionScore[]){
 const state=(r:DirectionScore)=>r.calculation.assessment?.eligibility||(r.calculation.native?(r.calculation.native.palace.tone==='good'?'usable':r.calculation.native.palace.tone==='bad'?'notSuitable':'borderline'):'incomplete');
 rows.sort((a,b)=>eligibilityOrder[state(a)]-eligibilityOrder[state(b)]||(b.calculation.score??-1)-(a.calculation.score??-1)||a.start.localeCompare(b.start)||a.palaceId-b.palaceId);
 const key=(r:DirectionScore)=>state(r)+':'+r.calculation.score,counts=new Map<string,number>();
 for(const r of rows)if(state(r)!=='incomplete')counts.set(key(r),(counts.get(key(r))||0)+1);
 const ranks=new Map<string,number>();let n=1;for(const [k,count] of counts){ranks.set(k,n);n+=count;}
 return rows.map(r=>({...r,rank:ranks.get(key(r))||0,tieCount:counts.get(key(r))||0}));
}
function rowsFor(chart:Chart,end:string,actor:ActionRole,purpose:PurposeId,variant:PurposeVariant,context?:Pick<ScoreFacts,'subjectRole'>,system:ScoringSystem='comprehensive-beta',qfdkPurpose:QfdkPurpose='综合'):DirectionScore[]{
 const native=system==='comprehensive-beta'?null:analyzeOpenSource(chart,system,purpose,variant,actor,qfdkPurpose);
 const flying=yuFlyingStarsForChart(chart).stars,five=Number(Object.keys(flying).find(id=>flying[Number(id)]===5));
 return factsForChart(chart,actor,purpose,variant).map(f=>{
  if(context?.subjectRole)f.subjectRole=context.subjectRole;
  const palace=chart.palaces.find(p=>p.id===f.id)!;
  return {id:chart.inputTime+':'+f.id,start:chart.inputTime,end,chartId:chart.chartId,fingerprint:chart.fingerprint,palaceId:f.id,direction:f.direction,rank:0,tieCount:0,facts:f,calculation:native?nativeCalculation(native,native.palaces.find(p=>p.id===f.id)!):balancedScore(f,chartScoringOptions(chart,palace))};
 });
}
function sensitivity(rows:DirectionScore[]){
 const usable=rows.filter(r=>r.calculation.assessment?.eligibility==='usable'),max=Math.max(...usable.map(r=>r.calculation.score!).filter(Number.isFinite));
 return [{name:'当前配置；未启用参数扰动评估',bestIds:usable.filter(r=>r.calculation.score===max).map(r=>r.id)}];
}
function report(rows:DirectionScore[],start:string,end:string,actor:ActionRole,scope:ScoreReport['scope'],windows:number,purpose:PurposeId,variant:PurposeVariant,timeOptions:TimeOptions|undefined,dayPolicy:'23'|'00',system:ScoringSystem='comprehensive-beta',qfdkPurpose:QfdkPurpose='综合'):ScoreReport{const p=effectivePurpose(purpose,variant),checks=sensitivity(rows),candidateIds=[...new Set(checks.flatMap(x=>x.bestIds))],stableBest=checks.every(x=>[...x.bestIds].sort().join('|')===[...checks[0].bestIds].sort().join('|'));return {system,qfdkPurpose,version:system==='comprehensive-beta'?scoreVersion:system,purpose,variant,purposeName:system==='qfdk'?'qfdk · '+qfdkPurpose:p.name,purposeScope:p.scope,actor,calibration:'uncalibrated',scope,start,end,timeOptions,dayPolicy,complete:rows.every(r=>r.calculation.native||r.calculation.assessment?.complete),windows,directions:sorted(rows),coverage:ringCoverage,warnings:system!=='comprehensive-beta'?['使用当前盘落点，按'+system+'原生规则计算。']: [...warnings,'事项取用参考：'+p.source+'；五档基础、时局与外圈依次结算；专项不适用回到有据通用规则。',...(p.scope==='symbol_study'?['本结果仅为传统符号学习，不用于疾病诊疗、医院选择、手术时机、真实失物定位或中奖/投注决策。']:[])],sensitivity:checks,robustness:{stableBest,candidateIds,scope:'当前版本未启用参数扰动评估；stableBest仅描述单一配置，不能解释为稳健性'}};}
export function scoreCurrentChart(chart:Chart,actor:ActionRole='unknown',purpose:PurposeId='wealth',variant:PurposeVariant='general',context?:Pick<ScoreFacts,'subjectRole'>,selection:{system?:ScoringSystem;qfdkPurpose?:QfdkPurpose}={}){if(chart.timeBasis?.scene==='birth')throw new Error('出生盘不作为本次择时择方输入，请先切换问事盘');if(chart.timeBasis&&!validPlace(chart.timeBasis.place))throw new Error('新问事盘缺地点，暂停评分；无校时元数据的旧快照保持原口径');return report(rowsFor(chart,chart.nextRelevantBoundary,actor,purpose,variant,context,selection.system,selection.qfdkPurpose),chart.inputTime,chart.nextRelevantBoundary,actor,'snapshot',1,purpose,variant,basisOptions(chart.timeBasis),chart.dayPolicy==='00'?'00':'23',selection.system,selection.qfdkPurpose);}
export interface RangeRequest {system?:ScoringSystem;qfdkPurpose?:QfdkPurpose;start:number;end:number;timeOptions:TimeOptions;dayPolicy:'23'|'00';actor:ActionRole;purpose?:PurposeId;variant?:PurposeVariant;}
/** Uses actual engine/solar/term boundaries. A civil date is not fixed to 12 charts. */
export function scoreRange(request:RangeRequest,progress?:(windows:number,fraction:number)=>void):ScoreReport{
 const {start,end,timeOptions,actor,dayPolicy}=request;
 const purpose=request.purpose||'wealth',variant=request.variant||'general';effectivePurpose(purpose,variant);
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||end-start>32*86400000)throw new Error('请选择不超过32天的有效时间范围');
 if(!validPlace(timeOptions.place))throw new Error('请先确认本次起局地点；范围查询不会静默退回北京时间');
 if(timeOptions.scene!=='question')throw new Error('出生盘请先切换问事盘，再搜索时间方位');
 if(end>Date.parse('2100-01-01T00:00:00+08:00'))throw new Error('范围超出2099年支持上限');
 const rows:DirectionScore[]=[];let at=start,windows=0;
 while(at<end){
  const chart=computeChart(at,dayPolicy,start,undefined,timeOptions);
  const next=Math.min(end,Date.parse(chart.nextRelevantBoundary));
  if(!Number.isFinite(next)||next<=at)throw new Error('排盘边界未前进，停止查询，不输出残缺结果');
  rows.push(...rowsFor(chart,new Date(next).toISOString(),actor,purpose,variant,undefined,request.system,request.qfdkPurpose));at=next;windows++;
  if(windows>10000)throw new Error('边界数超出保护限制');
  if(windows%8===0)progress?.(windows,(at-start)/(end-start));
 }
 return report(rows,new Date(start).toISOString(),new Date(end).toISOString(),actor,'range',windows,purpose,variant,timeOptions,dayPolicy,request.system,request.qfdkPurpose);
}
export function scoringAiEvidence(r:ScoreReport){return {system:r.system,qfdkPurpose:r.qfdkPurpose,version:r.version,purpose:r.purpose,variant:r.variant,purposeScope:r.purposeScope,purposeName:r.purposeName,actor:r.actor,calibration:r.calibration,scope:r.scope,start:r.start,end:r.end,timeBasis:r.timeOptions,dayPolicy:r.dayPolicy,robustness:r.robustness,localSummary:buildLocalScoreSummary(r),focusEvidence:buildFocusReading(r.directions.filter(x=>x.start===r.start),r.purpose,r.variant),complete:r.complete,warnings:r.warnings,ringCoverage:r.coverage,
 candidates:r.directions.slice(0,8).map(x=>({id:x.id,rank:x.rank,tieCount:x.tieCount,start:x.start,end:x.end,fingerprint:x.fingerprint,palaceId:x.palaceId,direction:x.direction,score:x.calculation.score,native:x.calculation.native,subjectRole:x.facts.subjectRole,assessment:x.calculation.assessment,supports:x.calculation.assessment?.supports||x.calculation.log.filter(v=>v.delta>0&&v.id!=='base'),constraints:[...x.calculation.log.filter(v=>v.delta<0),...(x.calculation.assessment?.effects.filter(e=>e.kind==='conditionalRestriction'||e.kind==='hardBlock')||[]),...(x.calculation.assessment?.components.filter(c=>c.tier!==undefined&&c.tier<=.25).map(c=>({id:c.id,reason:c.reason,kind:'adverseFit'}))||[])],caps:x.calculation.caps,rawByBranch:x.facts.rawByBranch,scoredOuterByBranch:x.facts.outerByBranch,outerPlacementSource:'本局画布排法；rawByBranch为旧费书研究参考，不参与外圈赋分',hostGuest:hostGuestEvidence(x.facts),patterns:x.calculation.pairDetails.map(p=>({...p,author:'本次采用的作者与干对证据见逐条source；天地干只计一次'}))})),
 restriction:'只解释本地计算，不改分、不重排，不将截取的前8条称为全部候选；完整排序保存在本地。'};}
