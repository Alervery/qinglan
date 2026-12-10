import type {Chart} from '../domain';

export const aiGrades=['大吉','中吉','小吉','平','小凶','中凶','大凶'] as const;
export type AiGrade=typeof aiGrades[number];
export type AiLayer='star'|'door'|'deity'|'heaven'|'earth'|'resident'|'event'|'monthGeneral'|'jianchu'|'heavenGeneral'|'lifeStages';
export interface AiTarget {palaceId:number;layer:AiLayer;name:string;reason:string;branch?:string;sources?:string[];}
export interface AiDisplayOptions {lifeReference:'hour'|'day'|'manual';lifeStem:string;monthGeneral?:string;}
export interface AiSource {id:string;title:string;author:string;location:string;excerpt:string;note?:string;}
export interface AiFinding {palaceId:number|null;name:string;conditions:string[];interpretation:string;sources:string[];}
export interface AiPalaceReading {palaceId:number;score:number|null;grade:AiGrade|null;judgment:string;analysis:string;sources:string[];}
export interface AiReport {
 version:'qinglan-ai-v1';id:string;status:'complete'|'clarification';chartFingerprint:string;chartTime:string;
 question:string;purpose:string;actor:'client'|'master'|'unknown';score:number|null;grade:AiGrade|null;
 judgment:string;summary:string;actions:string[];bestDirections:number[];palaces:AiPalaceReading[];
 patterns:AiFinding[];markers:AiFinding[];highlights:{favorable:AiTarget[];unfavorable:AiTarget[];focus:AiTarget[]};
 knowledgeRelease?:{version:string;decisionVersion:string};
 sources:AiSource[];clarificationQuestions:string[];method:string;createdAt:string;model:string;display?:AiDisplayOptions;
}
export interface AiMessage {role:'user'|'assistant';content:string;reasoning?:string;}
export type AiThinking='none'|'low'|'medium'|'high'|'xhigh'|'max';
export interface AiStreamEvent {type:'start'|'text'|'reasoning';text?:string;}
export interface AiSettings {provider:'configured'|'openai'|'deepseek'|'custom';baseUrl:string;model:string;protocol:'chat'|'responses'|'anthropic';hasKey?:boolean;}
export type AiInfer=(prompt:string,signal?:AbortSignal)=>Promise<{text:string;model:string}>;
export interface AiChartRequest {family:'year'|'month'|'day'|'hour';method?:string;author?:'A'|'B';time?:string;}
export interface AiReadingOptions {
 chart:Chart;question:string;purpose:string;mode:'live'|'chat';history?:AiMessage[];birthReference?:unknown;locations?:unknown;
 thinking?:AiThinking;onStream?:(event:AiStreamEvent)=>void;signal?:AbortSignal;onProgress?:(text:string)=>void;infer?:AiInfer;getChart?:(request:AiChartRequest)=>Promise<unknown>|unknown;
 force?:boolean;display?:AiDisplayOptions;
}
export interface AiReadingResult {report:AiReport;model:string;messages:AiMessage[];}
