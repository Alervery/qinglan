import {buildAiChartFacts,type AiChartFacts} from './facts';
import {aiSourceFor} from './knowledge';
import {aiGrades,type AiFinding,type AiGrade,type AiPalaceReading,type AiReport,type AiTarget,type AiSource,type AiDisplayOptions} from './types';
import type {Chart} from '../domain';
import {assertTimingAnswerTable} from './timingAnswerGuide';

const object=(value:unknown):Record<string,unknown>=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
const text=(v:unknown)=>typeof v==='string'?v.trim():'';
const texts=(v:unknown)=>Array.isArray(v)?v.filter((x):x is string=>typeof x==='string'&&!!x.trim()).map(x=>x.trim()):[];
const list=(v:unknown)=>Array.isArray(v)?v:[];
export function parseAiJson(value:string):Record<string,unknown>{const cleaned=value.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');try{return object(JSON.parse(cleaned));}catch{throw new Error('请按约定返回一个完整JSON对象，不要加入围栏或其他文字。');}}
function number(v:unknown):number|null{if(v===null||v===undefined)return null;if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>100)throw new Error('分数必须由AI给出0至100之间的数字，或明确写null。');return v;}
function grade(v:unknown):AiGrade|null{if(v===null||v===undefined||v==='')return null;if(typeof v!=='string'||!aiGrades.includes(v as AiGrade))throw new Error('基本档位请使用大吉、中吉、小吉、平、小凶、中凶、大凶之一；自由评价写在judgment。');return v as AiGrade;}
function palaceId(v:unknown,allowGlobal=false):number|null{if(allowGlobal&&v===null)return null;if(typeof v!=='number'||!Number.isInteger(v)||v<1||v>9)throw new Error('宫位必须对应事实包中的1至9宫。');return v;}
function citations(v:unknown,readIds:Set<string>){const ids=texts(v);for(const id of ids)if(!readIds.has(id))throw new Error(`资料${id}未在本次读到，或仍待核；请先读取已核条目再引用。`);return ids;}
function assertCondition(condition:string,palace:AiChartFacts['palaces'][number]){
 const matches=[...condition.matchAll(/(天盘(?:主干)?|地盘(?:干)?|寄干|寄)[：:\s]*([乙丙丁戊己庚辛壬癸])/g)];
 for(const match of matches){const actual=match[1].startsWith('天盘')?palace.heaven:match[1].startsWith('地盘')?palace.earth:palace.resident;if(actual!==match[2])throw new Error(`${palace.name}的条件“${match[0]}”与盘面不符，请核对主干、寄干和地盘。`);}
 for(const match of condition.matchAll(/(?:临|为|是|见|同宫)[：:\s]*(天蓬|天芮|天冲|天辅|天禽|天心|天柱|天任|天英|开门|休门|生门|伤门|杜门|景门|死门|惊门)/g))if(![palace.star,palace.door,...(palace.resident?['天禽']:[])].includes(match[1]))throw new Error(`${palace.name}的“${match[1]}”条件与实际星门不符。`);
}
export function validateAiReport(value:unknown,chart:Chart,question:string,readIds:Set<string>,model='',additionalSources:Map<string,AiSource>=new Map(),display?:AiDisplayOptions):AiReport{
 const raw=object(value),facts=buildAiChartFacts(chart,display),status=raw.status==='clarification'?'clarification':'complete';
 const sourceIds=new Set(citations(raw.sources,readIds));
 const findings=(v:unknown):AiFinding[]=>list(v).map(item=>{const r=object(item),id=palaceId(r.palaceId,true),conditions=texts(r.conditions),sources=citations(r.sources,readIds);sources.forEach(x=>sourceIds.add(x));if(!text(r.name)||!text(r.interpretation)||!conditions.length||!sources.length)throw new Error('格局和标识需要名称、实际条件、白话作用与已读资料依据。');if(id!==null)conditions.forEach(c=>assertCondition(c,facts.palaces.find(p=>p.id===id)!));return {palaceId:id,name:text(r.name),conditions,interpretation:text(r.interpretation),sources};});
 const patterns=findings(raw.patterns),markers=findings(raw.markers);
 const palaces:AiPalaceReading[]=list(raw.palaces).map(item=>{const r=object(item),id=palaceId(r.palaceId)!;if(id===5)throw new Error('外八宫评分不要将中宫作为择方候选；中宫事实应在相关分析单列。');const sources=citations(r.sources,readIds);sources.forEach(x=>sourceIds.add(x));return {palaceId:id,score:number(r.score),grade:grade(r.grade),judgment:text(r.judgment),analysis:text(r.analysis),sources};});
 if(new Set(palaces.map(p=>p.palaceId)).size!==palaces.length)throw new Error('同一个宫位不能重复给出两份评分。');
 if(status==='complete'&&palaces.length!==8)throw new Error('完整报告需要外八宫各一项独立详解，不要漏宫。');
 if(status==='complete'&&palaces.some(p=>!p.analysis||!p.judgment||!p.sources.length))throw new Error('每宫需要白话详解、自由评价和实际知识依据。');
 const targets=(v:unknown):AiTarget[]=>list(v).map(item=>{const r=object(item),id=palaceId(r.palaceId)!,p=facts.palaces.find(p=>p.id===id)!,layer=text(r.layer) as AiTarget['layer'],name=text(r.name),reason=text(r.reason),sources=citations(r.sources,readIds);sources.forEach(x=>sourceIds.add(x));
  if(!['star','door','deity','heaven','earth','resident','event','monthGeneral','jianchu','heavenGeneral','lifeStages'].includes(layer)||!name||!reason)throw new Error('高亮必须有真实宫位、盘层、名称和本次理由。');
  const outerKey=({monthGeneral:'monthGeneral',jianchu:'jianchu',heavenGeneral:'heavenGeneral',lifeStages:'lifeStage'} as const)[layer as 'monthGeneral'|'jianchu'|'heavenGeneral'|'lifeStages'];
  const branch=typeof r.branch==='string'?r.branch:undefined;
  if(outerKey&&!branch)throw new Error(`${p.name}的外围高亮必须说明实际地支branch，不能把同宫两支混用。`);
  const actual=outerKey?p.outerByBranch.some(b=>b.branch===branch&&b[outerKey]===name):layer==='event'?[...patterns,...markers].some(x=>x.palaceId===id&&x.name===name):p.objects.some(x=>x.layer===layer&&x.name===name);
  if(!actual)throw new Error(`${p.name}的${layer}“${name}”不存在；高亮只能绑定本局真实对象。`);
  return {palaceId:id,layer,name,reason,sources,...(branch?{branch}:{})};});
 const h=object(raw.highlights),highlights={favorable:targets(h.favorable),unfavorable:targets(h.unfavorable),focus:targets(h.focus)};
 const bestDirections=list(raw.bestDirections).map(v=>palaceId(v)!);if(bestDirections.some(id=>id===5)||new Set(bestDirections).size!==bestDirections.length)throw new Error('最佳方位只能是明确选择的外八宫，允许并列，不能包含中宫或重复。');
 const clarificationQuestions=texts(raw.clarificationQuestions);if(status==='clarification'&&!clarificationQuestions.length)throw new Error('需要追问时，请给出影响判断的具体问题。');
 const summary=text(raw.summary),judgment=text(raw.judgment);if(!summary||!judgment)throw new Error('请给出普通用户能听懂的总结和自由评价。');
 if(status==='complete'&&!sourceIds.size)throw new Error('完整解断至少需要一个已读、已核的知识来源。');
 if(status==='complete')assertTimingAnswerTable(summary,question);
 const forbidden=/(?:综断此宫|综断[大小中]?[吉凶]|主生财|旺相得地|哈希校验|未校准|置信度|工程化)/;
 const prose=[summary,judgment,...texts(raw.actions),...palaces.flatMap(p=>[p.analysis,p.judgment]),...patterns.map(p=>p.interpretation),...markers.map(p=>p.interpretation)].join('\n');
 if(forbidden.test(prose))throw new Error('用户正文请改成现代大白话，不要使用机械古汉语句式或内部工程词。原文只放资料出处。');
 return {version:'qinglan-ai-v1',id:'ai-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),status,chartFingerprint:chart.fingerprint,chartTime:chart.inputTime,
  question,purpose:text(raw.purpose)||question,actor:raw.actor==='master'?'master':raw.actor==='unknown'?'unknown':'client',score:number(raw.score),grade:grade(raw.grade),
  judgment,summary,actions:texts(raw.actions),bestDirections,palaces,patterns,markers,highlights,
  sources:[...sourceIds].map(id=>aiSourceFor(id)||additionalSources.get(id)).filter((s):s is AiSource=>!!s),clarificationQuestions,method:text(raw.method),createdAt:new Date().toISOString(),model,...(display?{display:facts.display}:{})};
}
