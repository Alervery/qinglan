import type {TimeOptions} from './timeBasis';
import type {Chart,ChartPalace} from './domain';
import {computeChart,wallTime} from './engine';
export type IntentId='health'|'study'|'talk'|'travel'|'prepare'|'work'|'wealth';
export type Horizon='next'|'month'|'year';
export type IntentField='currentStar'|'currentDoor'|'deity'|'heaven'|'earth'|'rule';
export interface IntentSymbol {name:string;field:IntentField;role:'key'|'support'|'caution';reason:string;source:string;}
export interface IntentProfile {id:IntentId;name:string;keywords:string[];symbols:IntentSymbol[];note:string;source:string;}
const yanbo='https://zh.wikisource.org/zh-hant/煙波釣叟歌';
const zhigui='https://www.shidianguji.com/zh/book/CADAL02031557/chapter/1l6y1gqbmbksq';
const sym=(name:string,field:IntentField,role:IntentSymbol['role'],reason:string,source=yanbo):IntentSymbol=>({name,field,role,reason,source});
const common=[...['乙','丙','丁'].map(n=>sym(n,'heaven','support','本局天盘三奇；只点亮实际天盘干，不把地盘同字当天盘。')),...['值符','六合','太阴'].map(n=>sym(n,'deity','support','八神体系的辅助观察符号；仍须与门、奇和限制并看。'))];
export const profiles:IntentProfile[]=[
 {id:'health',name:'求医 · 传统符号学习',keywords:['治病','看病','求医','就医','医院','病情','治疗','健康','手术'],symbols:[sym('天心','currentStar','key','《奇门旨归》卷九“占请医”以天心为医者，仅展示传统取用。',zhigui),sym('乙','heaven','key','《奇门旨归》卷九“占请医”以乙奇为医者；此处限定天盘干。',zhigui),sym('天芮','currentStar','caution','《奇门旨归》卷九“占病”中的病神符号；不据此判断身体疾病。',zhigui),sym('生门','currentDoor','support','与求医语境有关的门名，仅作传统符号观察。',zhigui),sym('休门','currentDoor','support','作为休养主题的界面学习线索；不是疗效规则。','应用主题映射，未作古法断式'),...common],note:'这里只展示传统取用和条件窗口，不诊断、不判断疗效，也不用于选择医院、手术方向或推迟就医。医疗安排以医生意见和实际需要为准。',source:zhigui},
 {id:'study',name:'学习 · 考试',keywords:['学习','考试','读书','考研','考公','复习','文章','论文'],symbols:[sym('天辅','currentStar','key','《奇门旨归》卷九考试章使用天辅。',zhigui),sym('丁','heaven','key','《奇门旨归》卷九以丁奇为文章，限定天盘。',zhigui),sym('景门','currentDoor','key','传统书文关联；主题索引不保证考试结果。',zhigui),...common],note:'用于学习传统符号与筹划，不保证考试或录取结果。',source:zhigui},
 {id:'talk',name:'沟通 · 协商',keywords:['沟通','协商','谈判','合作','见面','和解','签约'],symbols:[sym('六合','deity','key','八神六合作为和合主题索引，须结合奇门条件。'),sym('开门','currentDoor','key','传统吉门之一，作为协商主题索引。'),sym('休门','currentDoor','support','传统吉门之一。'),...common],note:'用于梳理传统条件。对方意愿、权限和合同内容仍需现实核实。',source:yanbo},
 {id:'travel',name:'出行 · 安排',keywords:['出行','旅行','出差','出门','搬家','远行'],symbols:[sym('开门','currentDoor','key','开、休、生是歌诀的三吉门；此处作为出行主题索引。'),sym('休门','currentDoor','support','歌诀三吉门之一。'),sym('九天','deity','key','歌诀九天行动象意；不据此保证出行安全。'),...common],note:'相对方位学习，不是导航路线。天气、交通和目的地条件须自行核实。',source:yanbo},
 {id:'prepare',name:'低调 · 准备',keywords:['低调','隐藏','保密','准备','退守','休养'],symbols:[sym('杜门','currentDoor','key','歌诀杜门隐形象意；不将门名永久定义为凶。'),sym('太阴','deity','key','歌诀太阴隐蔽象意，限定八神。'),sym('九地','deity','key','歌诀九地潜藏象意。'),...common],note:'用于学习准备与隐蔽主题，实际信息保密措施仍须落实。',source:yanbo},
 {id:'work',name:'工作 · 筹划',keywords:['工作','求职','面试','事业','筹划','推进','项目','办事'],symbols:[sym('开门','currentDoor','key','传统开门用途主题索引。'),sym('生门','currentDoor','support','传统吉门之一，不表示必然成功。'),sym('九天','deity','key','歌诀行动象意。'),...common],note:'只比较已启用条件，不保证面试或项目结果。',source:yanbo},
 {id:'wealth',name:'求财 · 经营筹划',keywords:['发财','赚钱','求财','财运','经营','生意','盈利'],symbols:[sym('生门','currentDoor','key','沿用本项目生门词条的求财与经营取用；只作为主题索引。','《统宗》求财择方及凡例五、六；《元灵经》卷十九财物取用段'),...common],note:'求财主题仅比较已启用条件，不预测收益，不保证发财。经营、财务与投资决策仍须依据现实信息。',source:'沿用项目生门词条已列的传统用途；当前候选为应用筛选口径。'}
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
  const limits=[...conflicts.map(r=>`${r.name}：${r.conditions.map(c=>c.input).join('；')}`),...(p.voidBranches.length?[`支级旬空：${p.voidBranches.join('、')}；不扩张为整宫空亡，筛选保守排除含空支宫。`]:[])];
  const supports=[...(hasKey?[`目的取用：${highlights.filter(s=>s.role==='key').map(s=>s.name).join('、')}`]:[]),...(hasQi?[`天盘三奇：${p.heaven}`]:[]),...(goodDoor?[`主题门：${p.currentDoor}`]:[]),...(goodGod?[`辅助八神：${p.deity}`]:[])];
  // 产品筛选口径，不声称是完整传统择方断式，不对吉凶简单加减分。
  const candidate=hasKey&&hasQi&&goodDoor&&limits.length===0;
  return {palaceId:p.id,direction:p.direction,name:p.name,highlights,supports,limits,ruleIds:[`intent:${profile.id}:v1`,...conflicts.map(r=>r.ruleId)],candidate,tier:candidate?(goodGod?0:1):null};
 });
 return {chartId:chart.chartId,profileId:profile.id,palaces:ps,candidates:ps.filter(p=>p.candidate).sort((a,b)=>a.tier!-b.tier!||a.palaceId-b.palaceId),unknown:['独立同预设校盘仍为0/12，以下均为实验条件候选。','旺衰、墓库、六仪击刑、出生取用和扩展择方尚未纳入；不能称为一年内全规则最佳。']};
}
export function highlightRole(reading:IntentReading|null,palaceId:number,name:string,field:IntentField){const p=reading?.palaces.find(p=>p.palaceId===palaceId);if(field==='rule'&&restrictive.has(name))return p?.limits.some(l=>l.startsWith(name+'：'))?'caution':null;return p?.highlights.find(s=>s.name===name&&s.field===field)?.role??null;}
export interface FutureCandidate {start:string;end:string;chartId:string;palaceId:number;direction:string;name:string;tier:number;supports:string[];ruleIds:string[];pillars:string[];}
export interface SearchResult {profileId:IntentId;start:string;end:string;horizon:Horizon;scanned:number;candidates:FutureCandidate[];earliest:FutureCandidate|null;complete:boolean;truncated:boolean;criteriaVersion:string;}
export function horizonEnd(start:number,horizon:Horizon){const w=wallTime(start);if(horizon==='next'){const h=w.getUTCHours();w.setUTCMinutes(0,0,0);w.setUTCHours(h%2===0?h+3:h+4);}else if(horizon==='month'){const day=w.getUTCDate();w.setUTCDate(1);w.setUTCMonth(w.getUTCMonth()+1);const last=new Date(Date.UTC(w.getUTCFullYear(),w.getUTCMonth()+1,0)).getUTCDate();w.setUTCDate(Math.min(day,last));}else {const month=w.getUTCMonth();w.setUTCFullYear(w.getUTCFullYear()+1);if(w.getUTCMonth()!==month)w.setUTCDate(0);}return w.getTime()-28800000;}
export function searchFuture(profile:IntentProfile,start:number,horizon:Horizon,policy:'23'|'00',progress?:(scanned:number,fraction:number)=>void,timeOptions?:TimeOptions):SearchResult{
 const requestedEnd=horizonEnd(start,horizon);const end=Math.min(requestedEnd,Date.parse('2100-01-01T00:00:00+08:00'));if(start>=end)throw new Error('超出支持年份，不能搜索未来。');
 const candidates:FutureCandidate[]=[];let earliest:FutureCandidate|null=null;let t=Date.parse(computeChart(start,policy,start,undefined,timeOptions).nextRelevantBoundary);let scanned=0;
 while(t<end){const chart=computeChart(t,policy,start,undefined,timeOptions);const reading=readIntent(chart,profile);const next=Math.min(Date.parse(chart.nextRelevantBoundary),end);if(next<=t)throw new Error('引擎边界未前进，搜索已停止。');
  for(const p of reading.candidates){const c:FutureCandidate={start:chart.inputTime,end:new Date(next).toISOString(),chartId:chart.chartId,palaceId:p.palaceId,direction:p.direction,name:p.name,tier:p.tier!,supports:p.supports,ruleIds:p.ruleIds,pillars:chart.pillars};if(!earliest)earliest=c;candidates.push(c);}
  scanned++;if(scanned%24===0)progress?.(scanned,(t-start)/(end-start));t=next;
 }
 candidates.sort((a,b)=>a.tier-b.tier||Date.parse(a.start)-Date.parse(b.start)||a.palaceId-b.palaceId);
 const distinct=candidates.filter((c,i,a)=>a.findIndex(x=>x.start===c.start&&x.palaceId===c.palaceId)===i).slice(0,3);
 return {profileId:profile.id,start:new Date(start).toISOString(),end:new Date(end).toISOString(),horizon,scanned,candidates:distinct,earliest,complete:true,truncated:requestedEnd>end,criteriaVersion:'intent-v1'};
}
