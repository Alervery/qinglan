export const scoringVersion:string;
export interface ScoreFacts {
 h:number;hour:string;monthBranch?:string;dayStem:string;actor:'client'|'master'|'unknown';purpose?:import('./purposes.mjs').PurposeId;variant?:import('./purposes.mjs').PurposeVariant;direction:string;id:number;door:string;star:string;starState:string;sky:string;earth:string;resident:string;deity:string;financeDoor:boolean;
 xun?:string;xunStem?:string;
 ju?:number;yang?:boolean;
 subjectRole?:'detained'|'official'|'ordinary';
 limits:string[];role:{starPalace:string};patterns:{stem:string;earth:string;role:string;excerpt:string|null}[];
 deshi:{role:string}[];deceptions:string[];escapes:string[];
 tombA:{role:string;stem?:string}[];tombB:{role:string;stem?:string}[];strikes:{resident:boolean;stem?:string}[];
 starFu:boolean;starFan:boolean;doorFu:boolean;doorFan:boolean;
 rawByBranch:{branch:string;monthGeneral:string;B_jianchuResearch:string;B_heavenGeneralResearch:string;lifeReference?:string;lifeStage?:string}[];
 outerByBranch?:{branch:string;monthGeneral:string;jianchu:string;heavenGeneral:string;lifeReference:string;lifeStage:string}[];
}
export interface ScoreCalculation<T extends number|null=number> {
 native?:import('./openSource').NativeCalculation;
 assessment?:import('./model').ScoreAssessment<T>;
 score:T;raw:T;upper:number;log:{id:string;delta:number;reason:string}[];caps:{id:string;max:number;reason:string}[];
 pairDetails:{key:string;delta:number;reason:string;source:string|null;role:string;restricted?:boolean;coverage?:'reference_only'}[];
 outerAllowed:boolean;outerDetails:{branch:string;tian:boolean;di:boolean;private:boolean}[];profile:string;decisionVersion:string;sourceCompleteness:string;sensitivity:{rawWithoutOuter:T};
}
export function calculate(facts:ScoreFacts,profile?:'A'|'B'):ScoreCalculation;
export const decisions:{id:string;basis:string;sourcePriority:string;engineering:string}[];
export const weights:unknown;
