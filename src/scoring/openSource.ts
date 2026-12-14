import type {Chart} from '../domain';
import type {CollectedEvent} from '../chartEventCollection';
import type {ScoreCalculation,ScoreFacts} from './core.mjs';
import type {ScoringSystem,QfdkPurpose} from './systemPreference';
import type {PurposeId,PurposeVariant} from './purposes.mjs';
import {jieduan,overallDeep,MEN_INFO,SHEN_INFO} from './vendor/qfdk/jieduan.mjs';
import {calculateQimenScore,evaluatePalace,buildPolarityMaps,buildLevel,scoreDoor,scoreStar,scoreGod} from './vendor/ocean/qimenScoringEngine.mjs';
import {getYongshenRule} from './vendor/ocean/qimenYongshenRules.mjs';
import {getNineStarProsperity} from './vendor/ocean/qimenProsperity.mjs';
import {SAN_QI_TOMB_PALACE,EXPLICIT_STEM_TOMB_PALACE,XUN_HEAD_PUNISHMENT_PALACE} from './vendor/ocean/qimenClassicalRules.mjs';
import sources from './vendor/sources.json';
import {jiazi} from '../knowledge';
export type NativeSystem=Exclude<ScoringSystem,'comprehensive-beta'>;
export interface NativePalace {id:number;score:number;grade:string;tone:'good'|'bad'|'neutral';summary:string;lines:{name:string;value:number|string;reason:string}[];}
export interface NativeAnalysis {system:NativeSystem;source:string;purposeName:string;overall:string;overallGrade:string;questionScore?:number;questionLines?:{name:string;value:string|number;reason:string}[];bestIds:number[];focus:string[];palaces:NativePalace[];events:CollectedEvent[];raw:unknown;}
export interface NativeCalculation {system:NativeSystem;palace:NativePalace;analysis:Omit<NativeAnalysis,'palaces'|'raw'|'events'>;}
const ids=[4,9,2,3,5,7,8,1,6];
const doorElements:Record<string,string>={休门:'水',生门:'土',伤门:'木',杜门:'木',景门:'火',死门:'土',惊门:'金',开门:'金'};
const controls:Record<string,string>={木:'土',土:'水',水:'火',火:'金',金:'木'};
const tone=(s:string):NativePalace['tone']=>s.includes('凶')||['谨慎','低迷'].includes(s)?'bad':s.includes('吉')||['强势','有利'].includes(s)?'good':'neutral';
const oceanGrades:Record<string,string>={strong:'强势',good:'有利',medium:'平稳',cautious:'谨慎',low:'低迷'};
export function nativeSource(system:NativeSystem){const s=sources[system];return s.repository+'/blob/'+s.commit+'/lib/'+(system==='qfdk'?'jieduan.js':'qimenScoringEngine.js');}
export function qfdkInput(chart:Chart,purpose:QfdkPurpose){
 const map=(key:'currentStar'|'currentDoor'|'deity'|'heaven'|'earth')=>Object.fromEntries(chart.palaces.map(p=>[p.id,key==='currentStar'&&p.currentStar==='天芮'&&p.residentStem?'禽芮':key==='deity'&&p.deity==='螣蛇'?'腾蛇':p[key]]));
 return {jiuXing:map('currentStar'),baMen:map('currentDoor'),baShen:map('deity'),tianPan:map('heaven'),diPan:map('earth'),anGan:{},kongWangGong:chart.palaces.filter(p=>p.voidBranches.length).map(p=>String(p.id)),maStar:{gong:String(chart.palaces.find(p=>p.horse)?.id||'')},siZhu:{year:chart.pillars[0],month:chart.pillars[1],day:chart.pillars[2],time:chart.pillars[3]},zhiFuGong:String(chart.palaces.find(p=>p.deity==='值符')?.id||''),zhiShiGong:String(chart.palaces.find(p=>p.currentDoor===chart.chiefDoor)?.id||''),purpose};
}
export function oceanIntent(chart:Chart,purpose:PurposeId,variant:PurposeVariant,role:ScoreFacts['actor']){
 const categories:Record<string,string>={wealth:'finance_wealth',debt:'finance_wealth',career:'career_business',exam:'exam_study',relationship:'relationship',cooperation:'career_business',health:'health_action',legal:'lawsuit_legal',lost:'item_transaction',home:'fengshui_house'};
 const sub:Record<string,string>={stock:'investment_business',trade:'trade_buy_sell',shopping:'trade_buy_sell',debt:'debt_repayment',wait_payment:'debt_repayment',interview:'job_search'};
 const subcategory=purpose==='wealth'?sub[variant]||(variant==='general'?'general_wealth':''):purpose==='career'&&(variant==='general'||variant==='interview')?'job_search':purpose==='cooperation'?'project_business':purpose==='relationship'&&variant==='general'?'pursuit_dating':'';
 return {category:categories[purpose]||'general',subcategory,role:role==='unknown'?'auto':role,yearStem:chart.pillars[0][0],monthStem:chart.pillars[1][0],dayStem:chart.pillars[2][0],hourStem:chart.pillars[3][0],xunHead:chart.xun,isFuYin:chart.palaces.filter(p=>p.id!==5).every(p=>p.currentStar===p.star),isFanYin:false};
}
export function oceanInput(chart:Chart,intent:ReturnType<typeof oceanIntent>){
 const branches=[...'子丑寅卯辰巳午未申酉戌亥'],dayStart=Math.floor(jiazi.indexOf(chart.pillars[2])/10)*10,dayVoids=[branches[(dayStart+10)%12],branches[(dayStart+11)%12]],dayBranch=branches.indexOf(chart.pillars[2][1]),dayHorse=['寅','亥','申','巳'][dayBranch%4];
 const visible=(pillar:string)=>pillar[0]==='甲'?({'子':'戊','戌':'己','申':'庚','午':'辛','辰':'壬','寅':'癸'} as Record<string,string>)[pillar[1]]:pillar[0];
 const punishment=XUN_HEAD_PUNISHMENT_PALACE[chart.xun];
 const opposite:Record<number,number>={1:9,9:1,2:8,8:2,3:7,7:3,4:6,6:4};
 intent.isFanYin=chart.palaces.filter(p=>p.id!==5).every(p=>chart.palaces.find(q=>q.id===opposite[p.id])?.star===p.currentStar);
 return chart.palaces.map(p=>{const index=ids.indexOf(p.id),stems=[p.heaven,p.residentStem].filter(Boolean);return {index,name:p.name+p.id+'宫',element:p.element,branches:p.branches,door:p.currentDoor,star:p.currentStar,god:p.deity==='螣蛇'?'腾蛇':p.deity,sky:p.heaven,earth:p.earth,ji_sky:p.residentStem||'',sky_stems:stems,is_center:p.id===5,hosts_center:!!p.residentStem,isKong:p.voidBranches.length>0||p.branches.some(b=>dayVoids.includes(b)),hasMa:p.horse||p.branches.includes(dayHorse),isZhiFu:p.deity==='值符',isZhiShi:p.currentDoor===chart.chiefDoor,isDayStem:stems.includes(visible(chart.pillars[2])),isHourStem:stems.includes(visible(chart.pillars[3])),isDoorPressured:controls[doorElements[p.currentDoor]]===p.element,isTomb:stems.some(s=>(SAN_QI_TOMB_PALACE[s!]??EXPLICIT_STEM_TOMB_PALACE[s!])===index),isPunishment:p.deity==='值符'&&index===punishment,prosperity:getNineStarProsperity(p.currentStar,chart.pillars[1])};});
}
const savedAnalyses=new WeakMap<Chart,Map<string,NativeAnalysis>>();
export function analyzeOpenSource(chart:Chart,system:NativeSystem,purpose:PurposeId,variant:PurposeVariant,actor:ScoreFacts['actor'],qPurpose:QfdkPurpose='综合'):NativeAnalysis{
 let states=savedAnalyses.get(chart);
 if(!states){states=new Map();savedAnalyses.set(chart,states);}
 const key=[system,purpose,variant,actor,system==='qfdk'?qPurpose:''].join('|');
 const prior=states.get(key);if(prior)return prior;
 const value=computeOpenSource(chart,system,purpose,variant,actor,qPurpose);
 if(states.size>=6)states.delete(states.keys().next().value!);
 states.set(key,value);
 return value;
}
function computeOpenSource(chart:Chart,system:NativeSystem,purpose:PurposeId,variant:PurposeVariant,actor:ScoreFacts['actor'],qPurpose:QfdkPurpose='综合'):NativeAnalysis{
 const source=nativeSource(system),events:CollectedEvent[]=[];
 const event=(id:string,name:string,palace:number|null,kind:CollectedEvent['kind'],type:CollectedEvent['type'],description:string)=>{const p=chart.palaces.find(p=>p.id===palace);events.push({id:system+':'+id,name,palace,place:p?p.direction+'（'+p.name+'）':'全局',kind,label:kind==='good'?'吉':kind==='bad'?'凶':'平',type,description,conditions:[{input:'本局星门神干',value:'matched',reason:description}],source});};
 if(system==='qfdk'){
  const input=qfdkInput(chart,qPurpose),raw=jieduan(input);
  const palaces:NativePalace[]=chart.palaces.filter(p=>p.id!==5).map(p=>{const a=raw.jiuGongAnalysis[p.id];
   for(const [name,description,kind] of [[a.men,a.menFeature,MEN_INFO[a.men]?.type],[a.xing,a.xingFeature,''],[a.shen,a.shenFeature,SHEN_INFO[a.shen]?.type]])if(name){event(p.id+':'+name,name,p.id,kind==='ji'?'good':kind==='xiong'?'bad':'condition','member',description);if(!kind)events[events.length-1].label='—';}
   if(a.kongWang)event(p.id+':void','空亡',p.id,'condition','marker','本宫含时空支，qfdk将单宫吉凶力量减半。');
   if(a.yiMa)event(p.id+':horse','驿马',p.id,'condition','marker','本宫为当前盘驿马落宫。');
   if(a.menPo)event(p.id+':pressure','门迫',p.id,'bad','marker','门克宫，qfdk单宫分扣2分。');
   const typeDelta=(type:string)=>type==='ji'?1:type==='xiong'?-1:0;
   return {id:p.id,score:a.score,grade:a.jiXiongText,tone:tone(a.jiXiongText),summary:Array.isArray(a.explain)?a.explain.join('。'):String(a.explain||''),lines:[{name:'八门',value:typeDelta(MEN_INFO[a.men]?.type),reason:a.menFeature},{name:'八神',value:typeDelta(SHEN_INFO[a.shen]?.type),reason:a.shenFeature},{name:'星宫关系',value:({生入:1,比和:.5,克入:-1,生出:.5} as Record<string,number>)[a.xingGongRel]||0,reason:a.xingGongRel},{name:'门宫关系',value:({克出:-2,克入:-1,生入:1,比和:1,生出:.5} as Record<string,number>)[a.menGongRel]||0,reason:a.menGongRel},{name:'十干克应',value:typeDelta(a.keYing?.jiXiong)*1.5,reason:(a.keYing?.name||'无对应克应')+'：'+(a.keYing?.explain||'')},{name:'空亡',value:a.kongWang?'合计 × 0.5':'不折减',reason:a.kongWang?'含时空支，吉凶力量减半':'本宫不含时空支'},{name:'单宫原分',value:a.score,reason:a.jiXiongText}]};});
  raw.geju.forEach((g:any,i:number)=>event('pattern:'+i,g.name,g.gong?Number(g.gong):null,g.jiXiong==='ji'?'good':g.jiXiong==='xiong'?'bad':'condition','pattern',g.explain));
  // Native overallDeep includes the unoccupied centre when finding a best palace.
  // Feed outer-palace analyses only for direction selection; do not rank the centre.
  const outer=Object.fromEntries(Object.entries(raw.jiuGongAnalysis).filter(([id])=>id!=='5'));
  const overall=overallDeep(input,outer,raw.geju);
  const max=Math.max(...palaces.map(p=>p.score));
  return {system,source,purposeName:qPurpose,overall:(overall.overallJiXiong.includes('ji')?'宜进，':'宜守，')+overall.suggestions[0],overallGrade:overall.overallJiXiongText,bestIds:palaces.filter(p=>p.score===max).map(p=>p.id),focus:overall.yongShen?[overall.yongShen.name+'在'+overall.yongShen.direction+'，'+overall.yongShen.jiXiongText+'。']:[],palaces,events,raw:{...raw,analysis:overall}};
 }
 const intent=oceanIntent(chart,purpose,variant,actor),palaceInput=oceanInput(chart,intent),rule=getYongshenRule(intent.category,intent.subcategory);
 const raw=calculateQimenScore({intent,palaces:palaceInput,yongshenRule:rule}),polarity=buildPolarityMaps(raw.polarity_overrides);
 const palaces:NativePalace[]=palaceInput.filter(p=>!p.is_center).map(p=>{const a=evaluatePalace(p,intent,polarity),id=ids[p.index],grade=oceanGrades[buildLevel(a.energy_score)];
  for(const [name,delta] of [[p.door,scoreDoor(p.door,intent,polarity,p.name).delta],[p.star,scoreStar(p.star).delta],[p.god,scoreGod(p.god).delta]] as [string,number][])event(id+':'+name,name,id,delta>0?'good':delta<0?'bad':'condition','member',name+'在本次用途下'+(delta>0?'提供助力':delta<0?'有制约':'作用平稳')+'。');
  for(const [hit,name] of [[p.isKong,'空亡'],[p.hasMa,'驿马'],[p.isDoorPressured,'门迫'],[p.isTomb,'入墓'],[p.isPunishment,'六仪击刑']] as [boolean,string][])if(hit)event(id+':'+name,name,id,name==='驿马'||name==='空亡'?'condition':'bad','marker',p.name+'命中'+name+'，按 ocean 规则取用。');
  const labels:Record<string,string>={ground:'月令与刑墓',door:'门',star:'星',god:'神'};
  return {id,score:a.energy_score,grade,tone:tone(grade),summary:p.star+p.prosperity+'，'+p.door+'、'+p.god+'同宫。'+a.reasons.join('；')+'。',lines:Object.entries(a.components).map(([k,v])=>({name:labels[k]||k,value:v as number,reason:k==='ground'?'月令'+p.prosperity+(p.isTomb||p.isPunishment?'，刑墓减力':''):a.reasons[({door:0,star:1,god:2} as Record<string,number>)[k]]||''}))};});
 for(const [i,a] of raw.adjustments.entries())if(a.layer==='named_formation')event('formation:'+i,a.signal,a.palace_index==null?null:ids[a.palace_index],Number(a.effect)>0?'good':Number(a.effect)<0?'bad':'condition','pattern',a.signal+'，本次'+(Number(a.effect)>0?'有助力':'有制约')+'。');
 const max=Math.max(...palaces.map(p=>p.score)),overallGrade=oceanGrades[raw.level];
 const core=(rule.outputRequirements?.scoreAuditMustIncludeAtLeastOneOf||[]) as string[];
 const focus=core.map(symbol=>{const matches=palaceInput.filter(p=>!p.is_center&&(symbol==='日干'?p.isDayStem:symbol==='时干'?p.isHourStem:symbol==='值使门'?p.isZhiShi:symbol==='值符'?p.isZhiFu:[p.door,p.star,p.god,p.sky,p.earth].includes(symbol.replace(/星$/,''))));return matches.length?symbol+'在'+matches.map(p=>{const n=palaces.find(n=>n.id===ids[p.index])!,place=chart.palaces.find(c=>c.id===n.id)!;return place.direction+'（'+place.name+'），单宫能量'+n.score+' · '+n.grade;}).join('；')+'。':symbol+'在本次外八宫未见落点，先确认其所在位置。';});
 const questionLines=raw.adjustments.map((a:any)=>({name:a.signal,value:a.effect,reason:a.layer==='modifier'?'核心用神空亡，整件事指数向平稳线折减。':a.layer==='palace'?'本宫的门、星、神与月令合看。':a.layer==='risk'?'本次事项宜谨慎安排。':a.layer==='named_formation'?'本次用途命中'+a.signal+'。':String(a.reason).replace(/工程指标记为/g,'显示').replace(/工程/g,'')}));
 return {system,source,purposeName:rule.label||rule.title||'本次事项',questionScore:raw.final_score,questionLines,overall:raw.final_score>=70?'宜进，按本次事项条件稳步推进。':raw.final_score>=55?'宜守，先落实条件，再作安排。':'宜守，本次事项受制，先处理阻力。',overallGrade,bestIds:palaces.filter(p=>p.score===max).map(p=>p.id),focus,palaces,events,raw};
}
export function nativeCalculation(analysis:NativeAnalysis,palace:NativePalace):ScoreCalculation<number|null>{
 const {palaces,raw,events,...context}=analysis;
 return {native:{system:analysis.system,palace,analysis:context},score:palace.score,raw:palace.score,upper:analysis.system==='ocean'?100:Number.MAX_SAFE_INTEGER,log:[],caps:[],pairDetails:[],outerAllowed:false,outerDetails:[],profile:analysis.system,decisionVersion:analysis.system,sourceCompleteness:'complete',sensitivity:{rawWithoutOuter:palace.score}};
}
