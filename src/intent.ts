import type {TimeOptions} from './timeBasis';
import type {Chart} from './domain';
import {computeChart,wallTime} from './engine';
export type IntentId='health'|'study'|'talk'|'travel'|'prepare'|'work'|'wealth';
export type Horizon='next'|'month'|'year';
export type IntentField='currentStar'|'currentDoor'|'deity'|'heaven'|'earth'|'rule';
export interface IntentSymbol {name:string;field:IntentField;role:'key'|'support'|'caution';reason:string;source:string;}
export interface IntentProfile {id:IntentId;name:string;keywords:string[];symbols:IntentSymbol[];note:string;source:string;}
const yanbo='https://zh.wikisource.org/zh-hant/煙波釣叟歌';
const zhigui='https://www.shidianguji.com/zh/book/CADAL02031557/chapter/1l6y1gqbmbksq';
const sym=(name:string,field:IntentField,role:IntentSymbol['role'],reason:string,source=yanbo):IntentSymbol=>({name,field,role,reason,source});
const common=[...['乙','丙','丁'].map(n=>sym(n,'heaven','support','标记本局天盘乙、丙、丁。')),...['值符','六合','太阴'].map(n=>sym(n,'deity','support','八神辅助符号，须与门、奇和限制合看。'))];
export const profiles:IntentProfile[]=[
 {id:'health',name:'求医 · 传统符号学习',keywords:['治病','看病','求医','就医','医院','病情','治疗','健康','手术'],symbols:[sym('天心','currentStar','key','《奇门旨归》卷九“占请医”以天心为医者。',zhigui),sym('乙','heaven','key','《奇门旨归》卷九“占请医”以乙奇为医者，取天盘干。',zhigui),sym('天芮','currentStar','caution','《奇门旨归》卷九“占病”中的病神符号。',zhigui),sym('生门','currentDoor','support','与求医语境有关的门。',zhigui),sym('休门','currentDoor','support','休门在这里用于说明休养之象。','现代休养取象'),...common],note:'本页介绍求医的传统取用，不用于选择医院、安排手术或推迟就医。就医请听取医生意见。',source:zhigui},
 {id:'study',name:'学习 · 考试',keywords:['学习','考试','读书','考研','考公','复习','文章','论文'],symbols:[sym('天辅','currentStar','key','《奇门旨归》卷九考试章使用天辅。',zhigui),sym('丁','heaven','key','《奇门旨归》卷九以丁奇为文章，限定天盘。',zhigui),sym('景门','currentDoor','key','传统书文取用线索。',zhigui),...common],note:'用于对照传统文书与学业符号、辅助备考节奏规划。',source:zhigui},
 {id:'talk',name:'沟通 · 协商',keywords:['沟通','协商','谈判','合作','见面','和解','签约'],symbols:[sym('六合','deity','key','八神六合作为和合主题索引，须结合奇门条件。'),sym('开门','currentDoor','key','传统吉门之一，作为协商主题索引。'),sym('休门','currentDoor','support','传统吉门之一。'),...common],note:'用于梳理沟通与合作条件，具体条款与对方意愿仍须结合实际情况确认。',source:yanbo},
 {id:'travel',name:'出行 · 安排',keywords:['出行','旅行','出差','出门','搬家','远行'],symbols:[sym('开门','currentDoor','key','开、休、生是歌诀的三吉门；此处作为出行主题索引。'),sym('休门','currentDoor','support','歌诀三吉门之一。'),sym('九天','deity','key','歌诀九天主远行与发散之象。'),...common],note:'提供传统相对方位参考，具体行程仍须结合天气与交通安排。',source:yanbo},
 {id:'prepare',name:'低调 · 准备',keywords:['低调','隐藏','保密','准备','退守','休养'],symbols:[sym('杜门','currentDoor','key','歌诀杜门主隐蔽蓄势之象。'),sym('太阴','deity','key','歌诀太阴主隐蔽筹划，限定八神。'),sym('九地','deity','key','歌诀九地主潜藏固守之象。'),...common],note:'用于对照隐蔽蓄势与筹备阶段的传统符号。',source:yanbo},
 {id:'work',name:'工作 · 筹划',keywords:['工作','求职','面试','事业','筹划','推进','项目','办事'],symbols:[sym('开门','currentDoor','key','传统开门用途主题索引。'),sym('生门','currentDoor','support','传统三吉门之一，主生发推进。'),sym('九天','deity','key','歌诀行动象意。'),...common],note:'按已启用条件对照工作与项目筹划方位。',source:yanbo},
 {id:'wealth',name:'求财 · 经营筹划',keywords:['发财','赚钱','求财','财运','经营','生意','盈利'],symbols:[sym('生门','currentDoor','key','生门传统用于求财与经营。','《统宗》求财择方及凡例五、六；《元灵经》卷十九财物取用段'),...common],note:'按已启用条件对照经营与求财方位。',source:'沿用生门词条的传统用途。'}
];
export function parseIntent(text:string):IntentProfile[]{const trimmed=text.trim().replace(/(?:不想|不要|不打算|并非|不是)[^，。；,;]*/g,'');if(!trimmed||text.length>800)return [];const matched=profiles.filter(p=>p.keywords.some(k=>trimmed.includes(k)));return matched.length>1&&!/低调|隐藏|保密|退守/.test(trimmed)?matched.filter(p=>p.id!=='prepare'):matched;}
const restrictive=new Set(['白入荧','荧入白','螣蛇夭矫','朱雀投江','青龙逃走','白虎猖狂','大格','刑格','上格','门迫','宫制门','星反吟','门反吟']);
export interface PalaceIntent {palaceId:number;direction:string;name:string;highlights:IntentSymbol[];supports:string[];limits:string[];ruleIds:string[];candidate:boolean;tier:number|null;}
export interface IntentReading {chartId:string;profileId:IntentId;palaces:PalaceIntent[];candidates:PalaceIntent[];unknown:string[];}
export function readIntent(chart:Chart,profile:IntentProfile):IntentReading{
 const ps=chart.palaces.filter(p=>p.id!==5).map(p=>{
  const highlights=profile.symbols.filter(s=>s.field!=='rule'&&p[s.field]===s.name).filter((s,i,a)=>a.findIndex(t=>t.name===s.name&&t.field===s.field)===i);
  const hasKey=highlights.some(s=>s.role==='key');const hasQi=['乙','丙','丁'].includes(p.heaven);const goodDoor=profile.id==='prepare'?p.currentDoor==='杜门':['开门','休门','生门'].includes(p.currentDoor);const goodGod=['值符','六合','太阴'].includes(p.deity)||(profile.id==='prepare'&&p.deity==='九地');
  const conflicts=p.results.filter(r=>r.status==='matched'&&restrictive.has(r.name));
  const limits=[...conflicts.map(r=>`${r.name}：${r.conditions.map(c=>c.input).join('；')}`),...(p.voidBranches.length?[`空支：${p.voidBranches.join('、')}（含空支宫暂不列入）`]:[])];
  const supports=[...(hasKey?[`目的取用：${highlights.filter(s=>s.role==='key').map(s=>s.name).join('、')}`]:[]),...(hasQi?[`天盘三奇：${p.heaven}`]:[]),...(goodDoor?[`主题门：${p.currentDoor}`]:[]),...(goodGod?[`辅助八神：${p.deity}`]:[])];
  // 产品筛选口径，不声称是完整传统择方断式，不对吉凶简单加减分。
  const candidate=hasKey&&hasQi&&goodDoor&&limits.length===0;
  return {palaceId:p.id,direction:p.direction,name:p.name,highlights,supports,limits,ruleIds:[`intent:${profile.id}:v1`,...conflicts.map(r=>r.ruleId)],candidate,tier:candidate?(goodGod?0:1):null};
 });
 return {chartId:chart.chartId,profileId:profile.id,palaces:ps,candidates:ps.filter(p=>p.candidate).sort((a,b)=>a.tier!-b.tier!||a.palaceId-b.palaceId),unknown:['以下方位按本次已启用的条件筛选。','尚未纳入旺衰、墓库、六仪击刑、出生取用和扩展择方，不能称为全年最佳。']};
}
export function highlightRole(reading:IntentReading|null,palaceId:number,name:string,field:IntentField){const p=reading?.palaces.find(p=>p.palaceId===palaceId);if(field==='rule'&&restrictive.has(name))return p?.limits.some(l=>l.startsWith(name+'：'))?'caution':null;return p?.highlights.find(s=>s.name===name&&s.field===field)?.role??null;}
export interface FutureCandidate {start:string;end:string;chartId:string;palaceId:number;direction:string;name:string;tier:number;supports:string[];ruleIds:string[];pillars:string[];}
export interface SearchResult {profileId:IntentId;start:string;end:string;horizon:Horizon;scanned:number;candidates:FutureCandidate[];earliest:FutureCandidate|null;complete:boolean;truncated:boolean;criteriaVersion:string;}
export function horizonEnd(start:number,horizon:Horizon){const w=wallTime(start);if(horizon==='next'){const h=w.getUTCHours();w.setUTCMinutes(0,0,0);w.setUTCHours(h%2===0?h+3:h+4);}else if(horizon==='month'){const day=w.getUTCDate();w.setUTCDate(1);w.setUTCMonth(w.getUTCMonth()+1);const last=new Date(Date.UTC(w.getUTCFullYear(),w.getUTCMonth()+1,0)).getUTCDate();w.setUTCDate(Math.min(day,last));}else {const month=w.getUTCMonth();w.setUTCFullYear(w.getUTCFullYear()+1);if(w.getUTCMonth()!==month)w.setUTCDate(0);}return w.getTime()-28800000;}
export function searchFuture(profile:IntentProfile,start:number,horizon:Horizon,policy:'23'|'00',progress?:(scanned:number,fraction:number)=>void,timeOptions?:TimeOptions,check?:()=>void):SearchResult{
 const requestedEnd=horizonEnd(start,horizon);const end=Math.min(requestedEnd,Date.parse('2100-01-01T00:00:00+08:00'));if(start>=end)throw new Error('超出支持年份，不能搜索未来。');
 const candidates:FutureCandidate[]=[];let earliest:FutureCandidate|null=null;let t=Date.parse(computeChart(start,policy,start,undefined,timeOptions).nextRelevantBoundary);let scanned=0;
 const compare=(a:FutureCandidate,b:FutureCandidate)=>a.tier-b.tier||a.start.localeCompare(b.start)||a.palaceId-b.palaceId;
 while(t<end){check?.();const chart=computeChart(t,policy,start,undefined,timeOptions);const reading=readIntent(chart,profile);const next=Math.min(Date.parse(chart.nextRelevantBoundary),end);if(next<=t)throw new Error('引擎边界未前进，搜索已停止。');
  for(const p of reading.candidates){const c:FutureCandidate={start:chart.inputTime,end:new Date(next).toISOString(),chartId:chart.chartId,palaceId:p.palaceId,direction:p.direction,name:p.name,tier:p.tier!,supports:p.supports,ruleIds:p.ruleIds,pillars:chart.pillars};if(!earliest)earliest=c;
   if(candidates.length===3&&compare(c,candidates[2])>=0)continue;
   const duplicate=candidates.findIndex(x=>x.start===c.start&&x.palaceId===c.palaceId);
   if(duplicate>=0){if(compare(c,candidates[duplicate])>=0)continue;candidates.splice(duplicate,1);}
   candidates.push(c);candidates.sort(compare);if(candidates.length>3)candidates.pop();
  }
  scanned++;if(scanned%24===0)progress?.(scanned,(t-start)/(end-start));t=next;
 }
 return {profileId:profile.id,start:new Date(start).toISOString(),end:new Date(end).toISOString(),horizon,scanned,candidates,earliest,complete:true,truncated:requestedEnd>end,criteriaVersion:'intent-v1'};
}
