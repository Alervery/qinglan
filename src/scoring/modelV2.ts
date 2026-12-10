export const scoreVersion='qinglan-local-focus-v2.3';
export const scorePolicy={weights:{door:40,sky:20,earth:10,deity:10,star:10,formation:10},outerEach:2,outerMaximum:6,outerProfile:'canvas-current-v1',usableMinimum:60,borderlineMinimum:50,starStateProfile:'yu-102-103'} as const;
export type ComponentId=keyof typeof scorePolicy.weights;
export type EvidenceState='known'|'notApplicable'|'disabled'|'missing'|'conflict';
export type Eligibility='usable'|'borderline'|'notSuitable'|'restricted'|'incomplete';
export type EffectKind='hardBlock'|'conditionalRestriction'|'scoreAdjustment'|'warningOnly';
export interface ScoreEffect {id:string;kind:EffectKind;target:string;source:string;reason:string;dedupKey:string;productMapping:boolean;delta?:number;}
export interface ScoreComponent {id:ComponentId;name:string;maximum:number;nominal:number|null;effective:number|null;state:EvidenceState;reason:string;source:string;}
export interface ScoredFormation {id:string;name:string;matched:boolean;applicable:boolean;nominal:number;effective:number;reason:string;source:string;dependencies:ComponentId[];}
export interface ScoreSupport {id:string;component:ComponentId|'outer';binding:'door'|'heaven'|'earth'|'deity'|'star'|'patterns'|'monthGeneral'|'jianchu'|'heavenGeneral';name:string;palace:number;branch?:string;value:number;limited:boolean;reason:string;source:string;}
export interface ScoreAssessment {
 version:string;components:ScoreComponent[];effects:ScoreEffect[];formations:ScoredFormation[];
 nominal:number;effective:number;core:number;total:number;coreEligibility:Eligibility;eligibility:Eligibility;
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
