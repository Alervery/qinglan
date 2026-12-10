import type {ScoreCalculation} from './core.mjs';
export const scoreVersion='qinglan-score-v4';
export const scoreSystemName='专项综合评分';
export const scorePolicy={weights:{door:40,stems:30,deity:10,star:10,formation:10},outerEach:2,outerMaximum:6,outerProfile:'canvas-current-v1',usableMinimum:60,borderlineMinimum:50,starStateProfile:'yu-102-103'} as const;
/** sky/earth are accepted only by archived v2 records and source dependencies. */
export type ComponentId=keyof typeof scorePolicy.weights|'sky'|'earth';
export type FitTier=0|0.25|0.5|0.75|1;
export type LiveScoreCalculation=ScoreCalculation<number|null>;
export const tierNames:Record<FitTier,string>={0:'不适用／失效',0.25:'不利',0.5:'中平／有制约',0.75:'有利',1:'充分有利'};
export const roundScore=(n:number)=>Math.round((n+Number.EPSILON)*10)/10;
/** a is a maximum increment, not a fixed bonus. No clipping or starting points. */
export function boundedBoost(x:number,a:number){return x+4*a*(x/100)*(1-x/100);}
export type EvidenceState='known'|'notApplicable'|'disabled'|'missing'|'conflict';
export type Eligibility='usable'|'borderline'|'notSuitable'|'restricted'|'incomplete';
export type EffectKind='hardBlock'|'conditionalRestriction'|'scoreAdjustment'|'warningOnly';
export interface ScoreEffect {id:string;kind:EffectKind;target:string;source:string;reason:string;dedupKey:string;productMapping:boolean;delta?:number;}
export interface ScoreComponent {id:ComponentId;name:string;maximum:number;nominal:number|null;effective:number|null;state:EvidenceState;reason:string;source:string;tier?:FitTier;positive?:boolean;ruleIds?:string[];}
export interface ScoredFormation {id:string;name:string;matched:boolean;applicable:boolean;nominal:number;effective:number;reason:string;source:string;dependencies:ComponentId[];counted?:boolean;duplicateOf?:string;}
export interface ScoreSupport {id:string;component:ComponentId|'outer';binding:'door'|'heaven'|'earth'|'deity'|'star'|'patterns'|'monthGeneral'|'jianchu'|'heavenGeneral';name:string;palace:number;branch?:string;value:number;limited:boolean;reason:string;source:string;}
export interface RuleUse {id:string;effectKey:string;owner:ComponentId|'time'|'outer';source:string;condition:string;targets:string[];counted:boolean;reason:string;}
export interface ScoreStage {id:string;name:string;before:number;after:number;delta:number;reason:string;}
export interface ScoreAssessment<T extends number|null=number> {
 specialist?:import('./specialist').SpecialistAssessment;
 version:string;components:ScoreComponent[];effects:ScoreEffect[];formations:ScoredFormation[];
 nominal:number;effective:number;core:T;total:T;coreEligibility:Eligibility;eligibility:Eligibility;
 base?:number|null;knownSubtotal?:number;stages?:ScoreStage[];ruleUses?:RuleUse[];
 stems?:{sky:{name:string;role:string;reason:string};earth:{name:string;role:string;reason:string};method:'pair'|'general'|'missing';positive:boolean};
 complete:boolean;issues:string[];outer:{profile:string;potential:number;applied:number;bestBranches:string[];reason:string};
 pairCoverage:{key:string;grade:string|null;state:EvidenceState;scope:string};
 pairEvaluations?:import('./pairRules').PairEvaluation[];
 supports?:ScoreSupport[];
}
export const eligibilityOrder:Record<Eligibility,number>={usable:0,borderline:1,restricted:2,notSuitable:3,incomplete:4};
export const eligibilityLabels:Record<Eligibility,string>={usable:'可择用',borderline:'再比较',restricted:'有条件未满足',notSuitable:'宜缓行',incomplete:'条件待核'};
export function eligibilityFor(core:number,incomplete:boolean,restricted:boolean):Eligibility{return incomplete?'incomplete':restricted?'restricted':core>=60?'usable':core>=50?'borderline':'notSuitable';}
export function tianfuTime(day:string,hour:string){
 const map:Record<string,string>={甲:'己巳',己:'己巳',乙:'甲申',庚:'甲申',丙:'甲午',辛:'甲午',丁:'甲辰',壬:'甲辰',戊:'甲寅',癸:'甲寅'};
 return !!map[day]&&map[day]===hour;
}
