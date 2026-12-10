import {stemPairEvents} from './stemPairReadings';
import {deityHasWonderDoor} from './deityClassification';
import {eventRoleJudgment} from './eventRoleReading';
import type {Chart,ChartPalace,RuleResult} from './domain';
import type {ActionRole} from './scoring/chartFacts';
import {eventAuspice} from './auspiceEffects';
import {traditionalClass} from './traditionalClasses';
import {strikeHits} from './strikePunishment';
import {tombHits} from './threeWondersTomb';
import {canvasTimeEvents} from './canvasEventBadges';
import {mdEventGroups} from './mdEventRules';
import {termReferences} from './knowledgeBase/termReferences';
import {rules,palaces} from './knowledge';
import type {CanvasRing} from './canvasModel';
import {branchCells,extensionMarker} from './extensionRings';
import {starSeason} from './starSeason';
import {doorPalaceRelation} from './doorPalaceRelation';
import {assessMDEvent} from './mdEventAssessment';

export type CollectionKind='good'|'bad'|'condition';
export type CollectionType='pattern'|'marker'|'member'|'time';
export interface CollectedEvent {id:string;name:string;palace:number|null;place:string;kind:CollectionKind;label:string;type:CollectionType;description:string;conditions:{input:string;value:string;reason:string}[];source:string;roleNote?:string;missingConditions?:string[];}
const md=new Map(mdEventGroups.map(g=>[g.id,g]));
const knownRules=new Map(rules.map(r=>[r.id,r]));
const clean=(s:string)=>s.replace(/〔[^〕]*〕/g,'');
const labels={good:'吉',bad:'凶',condition:'结合条件'};
function shortCondition(r:RuleResult,p:ChartPalace,chart:Chart){
 const name=clean(r.name),relation=doorPalaceRelation(p);
 if(name==='真诈')return '吉门、主奇与太阴相合，利筹谋、隐遁；逢刑墓、门迫时受制。';
 if(name==='休诈')return '吉门、主奇与六合相合，宜祈祷、求助；逢刑墓、门迫时受制。';
 if(name==='重诈')return '吉门、主奇与九地相合，利求财、拜官、筹谋；逢刑墓、门迫时受制。';
 if(name==='门迫')return `${p.currentDoor}属${relation.doorElement}，克${p.name}${p.element}，形成门迫，谋事难展。`;
 if(name==='宫制门')return `${p.name}属${p.element}，克${p.currentDoor}${relation.doorElement}，门的作用受抑。`;
 if(name==='星反吟')return `${p.currentStar}从本位${palaces.find(q=>q.star===p.currentStar)?.name||'原宫'}落到对宫${p.name}，事情多反复变动；得奇可缓和。`;
 if(name==='门反吟')return `${p.currentDoor}从本位${palaces.find(q=>q.door===p.currentDoor)?.name||'原宫'}落到对宫${p.name}，事情易反复，得奇亦宜慎动。`;
 if(name==='三奇得使')return `天盘${p.heaven}临地盘${p.earth}，三奇得使，宜筹谋用事；遇刑墓、门迫时受限。`;
 if(name==='玉女守门')return `本旬值使${chart.chiefDoor}与地盘丁同宫，利宴会喜乐、接洽之事。`;
 if(name==='三奇入墓')return `天盘${p.heaven}落所选墓宫${p.name}，奇的作用受困，谋事宜缓。`;
 if(name.includes('天网'))return `本宫${p.heaven==='癸'?'天盘主干':'寄干'}见癸；按网高、网低及同宫门奇取用。`;
 const branches=md.has(r.ruleId)||r.ruleId.startsWith('rule:')&&['天假','地假','人假','神假','鬼假'].includes(name)?r.variants?.filter(v=>v.status==='matched').map(v=>v.name):[];
 if(branches?.length)return `成立配法：${branches.join('；')}。`;
 return `本宫天盘${p.heaven}、地盘${p.earth}，${p.currentStar}、${p.currentDoor||'无门'}同宫。`;
}

function sourceFor(r:RuleResult){
 const group=md.get(r.ruleId);if(group)return `${group.source.startsWith('yu-')?'余胜唐《奇门遁甲开运实务》':group.source.startsWith('fei-')?'费秉勋《奇门遁甲新述》':group.source.startsWith('faqiao-')?'《奇门法窍》':'《奇门遁甲笔记》'} · ${group.location}`;
 return termReferences[r.name]||knownRules.get(r.ruleId)?.source||r.basis?.source||'沿用本盘该项识别条件；此处不另定吉凶。';
}
/** Complete matched facts, independent of which canvas rings happen to be visible. */
export function collectChartEvents(chart:Chart,actor:ActionRole='client',extensions:CanvasRing[]=[]):CollectedEvent[]{
 const output:CollectedEvent[]=[],seen=new Set<string>();
 const add=(e:CollectedEvent)=>{if(!seen.has(e.id)){seen.add(e.id);output.push(e);}};
 for(const p of chart.palaces){
  const place=`${p.name} · ${p.direction}`;
  for(const r of p.results.filter(r=>r.status==='matched')){
   const name=clean(r.name),role=eventRoleJudgment(name,p.heaven+p.earth,p.currentDoor,actor),roleNote=role?.description;
   const assessed=assessMDEvent(r,chart,actor);
   const kind:CollectionKind=role?(role.kind==='neutral'?'condition':role.kind):assessed?.kind?(assessed.kind==='neutral'?'condition':assessed.kind):eventAuspice(r.name,chart,p.id)||'condition';
   const conditions=r.conditions.filter(c=>!['not_matched','未成立'].includes(c.value));
   const isVoid=name==='空亡',isPosition=!!assessed&&['定位','网点','墓态'].includes(assessed.label);
   add({id:`event:${p.id}:${r.ruleId}`,name:r.name,palace:p.id,place,kind,label:role?.label||assessed?.label||(isVoid?'空支':labels[kind]),type:isVoid||isPosition?'marker':'pattern',description:roleNote||assessed?.brief||(isVoid?`本宫含本时旬空支${p.voidBranches.join('、')}；不直接把整宫判凶。`:shortCondition(r,p,chart)),conditions,source:role?.source||assessed?.source||sourceFor(r),roleNote,missingConditions:assessed?.missing});
  }
  for(const [binding,name] of [['star',p.currentStar],...(p.residentStem&&p.id!==5?[["star","天禽"] as const]:[]),['door',p.currentDoor],['deity',p.deity]] as const){
   if(!name)continue;const classification=traditionalClass(name,binding,actor,chart.pillars[1]?.[1],deityHasWonderDoor(p));if(!classification)continue;
   const kind=classification.kind==='neutral'?'condition':classification.kind;
   const season=binding==='star'?starSeason(name,chart.pillars[1]?.[1]):null;
   add({id:`member:${p.id}:${binding}:${name}`,name,palace:p.id,place,kind,label:classification.label,type:'member',description:binding==='deity'?(classification.kind==='neutral'?'主奇与吉门同宫，凶性有制，原有阻碍可缓和。':['九天','九地'].includes(name)?`${name==='九天'?'利进取、开展事务，守待不宜':'利守藏，出击不宜'}${classification.label==='秋冬不宜'?'；当前'+chart.pillars[1]?.[1]+'月，秋冬条件不利':''}。`:({值符:'诸神之首，利求名、任事。',太阴:'利潜藏、避难，宜暗中筹划。',六合:'利合作、交易、婚姻与调解。',螣蛇:'防疑惑、惊扰与虚实不明；得奇得门可解。',白虎:'防争斗、损伤，行事宜慎；得奇得门可解。',玄武:'防欺瞒、盗失与暗中阻碍；得奇得门可解。'} as Record<string,string>)[name]||'查看同宫门、星与干格。'):season?`${name}在${season.monthBranch}月为${season.state}；旺衰与星的吉凶身份分开看。`:'这是名词的传统分类，仍须结合本宫旺衰与其他条件。',conditions:[],source:classification.note});
  }
  if(p.voidBranches.length&&!output.some(e=>e.palace===p.id&&clean(e.name)==='空亡'))add({id:`marker:${p.id}:void`,name:'空亡',palace:p.id,place,kind:'condition',label:'空支',type:'marker',description:`本宫含本时旬空支${p.voidBranches.join('、')}；不直接把整宫判凶。`,conditions:[],source:'沿用当前盘的时旬空支；与日空、整宫空亡分开。'});
  if(p.horse)add({id:`marker:${p.id}:horse`,name:'驿马',palace:p.id,place,kind:'condition',label:'动象',type:'marker',description:'本时驿马落在此宫；是否适合行动须结合事项。',conditions:[],source:'沿用当前盘已经计算的时支驿马落点。'});
 }
 for(const hit of strikeHits(chart))add({id:`marker:${hit.palace}:strike:${hit.stem}:${hit.resident}`,name:`六仪击刑 · ${hit.resident?'寄干':'天盘'}${hit.stem}`,palace:hit.palace,place:`${hit.name} · ${hit.direction}`,kind:'bad',label:'凶',type:'marker',description:`${hit.jia}所遁${hit.stem}落${hit.name}，${hit.relation}，谋事易受阻，宜慎动。`,conditions:[],source:termReferences['六仪击刑']||'沿用青岚六仪击刑表，天盘主干与寄干分别识别。'});
 for(const hit of tombHits(chart)){
  if(!hit.resident&&output.some(e=>e.id===`event:${hit.palace}:selected:three-wonders-tomb`))continue;
  add({id:`marker:${hit.palace}:tomb:${hit.stem}:${hit.resident}`,name:`三奇入墓 · ${hit.resident?'寄干':'天盘'}${hit.stem}`,palace:hit.palace,place:`${hit.name} · ${hit.direction}`,kind:'bad',label:'凶',type:'marker',description:`${hit.stem}落所选${hit.branch}墓宫，主干与寄干分别记录。`,conditions:[],source:'《遁甲演义》所引王璋墓表：乙未、丙戌、丁丑；沿用当前盘所选表。'});
 }
 for(const event of canvasTimeEvents(chart))add({id:`time:${event.name}`,name:event.name,palace:null,place:'全局时间',kind:'bad',label:'时间限制',type:'time',description:event.detail,conditions:[],source:termReferences[event.name]||'沿用当前时柱事件，与落宫事件分开。'});
 for(const ring of extensions){
  if(!['monthGeneral','jianchu','heavenGeneral'].includes(ring.system||''))continue;
  ring.cells.forEach((name,i)=>{
   const marker=extensionMarker(ring.system,name),branch=branchCells[i],p=chart.palaces.find(p=>p.branches.includes(branch));
   if(!marker||!p)return;
   add({id:`extension:${p.id}:${ring.system}:${name}:${branch}`,name:`${marker} · ${name}`,palace:p.id,place:`${p.name} · ${branch}支`,kind:'good',label:'吉项参考',type:'marker',description:`${name}当前落${branch}支。这里只列成员落点；还须核同支奇、门及其他制约，不把整宫算作完整吉方。`,conditions:[],source:`${ring.name}的当前排法；${termReferences[marker.replace(' · 天马方','')]||'沿用本圈所选参考口径。'}`});
  });
 }
 for(const event of stemPairEvents(chart))add(event);
 const typeOrder:Record<CollectionType,number>={pattern:0,marker:1,time:2,member:3};
 return output.sort((a,b)=>typeOrder[a.type]-typeOrder[b.type]||(a.palace??0)-(b.palace??0));
}
