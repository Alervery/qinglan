import type {TimeEvidence} from './timeBasis';
export type Mode='live'|'manual'|'fixed';
export type Status='matched'|'not_matched'|'unknown'|'not_applicable'|'unsupported';
export interface Term {id:string;name:string;aliases:string[];system:string;category:string;brief:string;detail:string;related:string[];sources:string[];location:string;status:'verified'|'pending';groups:number[];}
export interface Rule {id:string;version:string;name:string;terms:string[];source:string;condition:string;exclusions:string;status:'verified'|'pending';kind:string;top?:string;bottom?:string;}
export interface RuleResult {ruleId:string;name:string;status:Status;palaceId:number|null;conditions:{input:string;value:string;reason:string}[];basis?:{profile:string;evidence:'implementation-reference';source:string};aliases?:string[];variants?:RuleResult[];}
export interface Palace {id:number;name:string;direction:string;element:string;trigram:string;mountains:string[];branches:string[];star:string;door:string;}
export interface ChartPalace extends Palace {earth:string;heaven:string;residentStem?:string;currentStar:string;currentDoor:string;deity:string;origin:number;results:RuleResult[];voidBranches:string[];horse:boolean;}
export interface Chart {timeBasis?:TimeEvidence;chartId:string;fingerprint:string;inputTime:string;calculatedAt:string;nextRelevantBoundary:string;calendarVersion:string;rulesVersion:string;timeZone:string;dayPolicy:string;pillars:string[];term:string;yuan:string;fuTou:string;yang:boolean;ju:number;xun:string;xunStem:string;chiefStar:string;chiefDoor:string;palaces:ChartPalace[];results:RuleResult[];trace:string[];warnings:string[];}
