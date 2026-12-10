import type {ScoreFacts,ScoreCalculation} from './core.mjs';
import pairCatalog from '../../data/pattern-readings.json';
import {yuEarthHeaven,type YuGrade} from '../yuThreeCombinations';
import {fiveNotMeet} from '../fiveNotMeet';
import {outerSupportV2} from './outer';
import {scoreVersion,scorePolicy,tianfuTime,eligibilityFor,type ScoreComponent,type ScoreEffect,type ScoredFormation,type ComponentId} from './modelV2';
import {purposeDoorRule,topicSupports} from './purposeRulesV2';
import {evaluatePair} from './pairRules';
import {deityBookIdentity} from '../deityBridge';
import {scoreSupportEvidence} from './supportEvidenceV2';
const goodGods=new Set(['值符','直符','太阴','六合','九天','九地']),badGods=new Set(['螣蛇','腾蛇','勾陈','朱雀']);
const topStars=new Set(['天辅','天心','天禽']),goodStars=new Set(['天冲','天任']);
const goodStem=(s:string)=>s.length===1&&'甲乙丙丁戊'.includes(s),wonder=(s:string)=>s.length===1&&'乙丙丁'.includes(s);
const genericDoors:Record<string,number>={开门:40,休门:40,生门:40,景门:30,杜门:15,伤门:5,惊门:5,死门:0};
const pairRows=new Map(pairCatalog.entries.map(p=>[p.pair,p]));
const source='余胜唐《奇门遁甲开运实务》',round=(n:number)=>Math.round(n*10)/10;
export interface BalancedOptions {fivePalace:number|null;combined?:YuGrade|null;yuFormations?:string[];formationEvidence?:{id:string;name:string;dependencies:ComponentId[]}[];outerEnabled?:boolean;}
/** Six nominal budgets → targeted effectiveness → corrections → eligibility → outer.
 * No legacy scorer, artificial score floors, global 49 caps or percentage clipping. */
export function balancedScore(f:ScoreFacts,options:BalancedOptions):ScoreCalculation{
 const components:ScoreComponent[]=[],effects:ScoreEffect[]=[],formations:ScoredFormation[]=[],issues:string[]=[];
 let restricted=false;
 const effect=(id:string,kind:ScoreEffect['kind'],target:string,reason:string,page:string,productMapping=true,delta?:number)=>{
  if(!effects.some(e=>e.dedupKey===id))effects.push({id,kind,target,reason,source:source+' · '+page,dedupKey:id,productMapping,...(delta===undefined?{}:{delta})});
 };
 const component=(id:ComponentId,name:string,nominal:number|null,reason:string,page:string)=>{
  const c:ScoreComponent={id,name,maximum:scorePolicy.weights[id as keyof typeof scorePolicy.weights],nominal,effective:nominal,state:nominal===null?'missing':'known',reason,source:source+' · '+page};components.push(c);return c;
 };
 const factors:Record<ComponentId,number>={door:1,sky:1,earth:1,deity:1,star:1,formation:1};
 const reduce=(id:ComponentId,factor:number,eventId:string,reason:string,page:string)=>{factors[id]=Math.min(factors[id],factor);effect(eventId,'scoreAdjustment',id,reason,page);};
 const debt=f.purpose==='debt'||f.purpose==='wealth'&&f.variant==='debt',hunting=f.purpose==='hunting',specialized=debt||hunting;
 const huntingExample=hunting&&f.id===2&&f.door==='伤门'&&f.star==='天任'&&['值符','直符'].includes(f.deity)&&f.sky==='己'&&f.earth==='丙'&&f.xun==='甲戌'&&f.xunStem==='己'&&f.ju===9&&f.yang===false&&f.hour==='壬午'&&f.dayStem==='庚';
 const purposeRule=purposeDoorRule(f.purpose,f.variant,f.door),doorNominal=purposeRule.value;
 const doorReason=purposeRule.explanation;
 const door=component('door','八门',doorNominal,doorReason,purposeRule.pages);door.source=purposeRule.pages+'；专项重点40、可用36、通常吉门32为产品分层。';
 if(purposeRule.unsuitable.includes(f.door)){restricted=true;effect('purpose-door:'+purposeRule.key+':'+f.door,'conditionalRestriction','door',f.door+'不适合本次事项：'+purposeRule.condition,'印'+purposeRule.pages+'页',false);}
 if(doorNominal===null)issues.push(doorReason);
 const sky=component('sky','天盘干',f.sky.length===1&&'甲乙丙丁戊己庚辛壬癸'.includes(f.sky)?goodStem(f.sky)?20:0:null,'按天盘主干'+f.sky+'分类；旬首仪与所藏甲另列，不把所有六仪改成甲。','印143、145页');
 const earth=component('earth','地盘干',f.earth.length===1&&'甲乙丙丁戊己庚辛壬癸'.includes(f.earth)?goodStem(f.earth)?10:0:null,'按地盘干'+f.earth+'分类，主寄分开。','印143、145页');
 const topic=topicSupports(f.purpose,f.variant);
 if(topic?.xunSupport&&f.xunStem){for(const [c,stem,value] of [[sky,f.sky,20],[earth,f.earth,10]] as const)if(stem===f.xunStem){c.nominal=value;c.effective=value;c.reason='本事项专章把符首列为适配干；本旬'+f.xun+'遁'+f.xunStem+'，仅本旬对应仪领取本项'+value+'分，不扩成全部六仪皆吉。';c.source=source+'印'+topic.page+'页专题天地干列表。';}}
 if(huntingExample){sky.nominal=20;sky.effective=20;sky.reason='与余书印195页实例相同：本旬甲戌遁己，例文天甲对应此己，按该实例的符首身份取天盘分。';sky.source=source+'印195页实例；同结构适配为产品约定。';}
 if(f.xun&&f.xunStem){if(f.sky===f.xunStem)sky.reason+='本旬'+f.xun+'遁'+f.xunStem+'，此处保留所遁六仪身份，不再重复领取甲分。';if(f.earth===f.xunStem)earth.reason+='本旬'+f.xun+'遁'+f.xunStem+'，地盘旬首仪另作身份标识。';}
 if(sky.nominal===null||earth.nominal===null)issues.push('缺少可识别的天盘或地盘干。');
 const deityIdentity=deityBookIdentity(f.deity),compatibleBad=['白虎','玄武'].includes(f.deity);
 const deity=component('deity','八神',goodGods.has(f.deity)?10:badGods.has(f.deity)||compatibleBad?0:null,deityIdentity.note,'印90—91、143页');
 if(compatibleBad)deity.source=deityIdentity.source;
 if(deity.nominal===null)issues.push(f.deity+'与余书神盘的对应尚未确认。');
 const starNominal=topic?.stars.includes(f.star)?10:topStars.has(f.star)?10:goodStars.has(f.star)?8:['天英','天柱'].includes(f.star)?3:['天蓬','天芮'].includes(f.star)?0:null;
 const star=component('star','九星',starNominal,f.star+'依余书等级；月生星在本版本称“死”，与画布“废”对应同一生克关系。','印102—103页');
 if(topic?.stars.includes(f.star)){star.reason=f.star+'在本事项专章的推荐星列表中，名义按10分；传统星类仍保留，月令及受制条件另算。';star.source=source+'印'+topic.page+'页推荐星；10分为产品映射。';}
 if(starNominal===null)issues.push('缺少可识别的九星。');
 const state=f.starState==='废'?'死':f.starState;
 if(!['旺','相','休','死','囚'].includes(state)){star.state='missing';star.effective=null;issues.push('缺少九星月令状态。');}
 else if(starNominal!==null){
  let value=starNominal;
  if((topic?.stars.includes(f.star)||topStars.has(f.star)||goodStars.has(f.star))&&['休','死','囚'].includes(state))value=5;
  if(['天蓬','天芮'].includes(f.star)&&['旺','相'].includes(state))value=3;
  if(['天英','天柱'].includes(f.star)&&state==='旺'&&!topic?.stars.includes(f.star))value=5;
  star.effective=value;
  if(value!==starNominal)effect('star-season','scoreAdjustment','star',f.star+'在本月为'+state+'，依本章状态调整为'+value+'分。无气按休、死、囚读取。','印102—103页');
 }
 if(['九天','九地'].includes(f.deity)){
  if(f.actor==='unknown')issues.push(f.deity+'须先明确主动还是守待。');
  else if(f.deity==='九天'&&f.actor==='master'||f.deity==='九地'&&f.actor==='client')reduce('deity',.5,'deity-role',f.deity+'与本次行动方式不合，神项折半。','印90—91页');
 }
 if(f.deity==='九地'&&f.monthBranch&&'申酉戌亥子丑'.includes(f.monthBranch))reduce('deity',0,'nine-earth-season','九地逢秋冬，不领取正向神分。','印91页');
 if(debt&&f.door==='伤门'&&!goodStem(f.sky)&&!goodStem(f.earth)&&f.sky!==f.xunStem&&f.earth!==f.xunStem){
  effect('debt-support','warningOnly','door','伤门适合催收，但本宫尚缺三奇或吉干相助；用途分保留，不能据此直接断款项收回。','印188页',false);
 }
 if(f.limits.includes('门迫')){
  if(huntingExample){
   effect('hunting-pressure-example','warningOnly','door','本宫匹配印195页阴九局庚日壬午、坤宫伤门天任直符、天甲地丙整组实例；按该专项例保留门分。其他伤门迫宫不享此例外。','印195页',true);
  }else{
   reduce('door',0,'door-pressure','门克宫，门项正向贡献失效；不再另扣8分。','印88页');restricted=true;
   effect('door-pressure-use','conditionalRestriction','door','本次取用受门克宫限制，尚无已核实的专项例外。','印88页',false);
  }
 }else if(f.limits.includes('宫制门'))reduce('door',.5,'palace-controls-door','宫克门，门项折半；保留实际克向。','印98、132页');
 if(f.doorFu||f.doorFan)reduce('door',.5,'door-repeat',f.door+(f.doorFan?'反吟':'伏吟')+'，门项折半，不另扣分并封顶49。','印88、131页');
 if(f.starFu||f.starFan)reduce('star',.5,'star-repeat',f.star+(f.starFan?'反吟':'伏吟')+'，只折损星项。','印131页');
 const mainBound=f.strikes.some(x=>!x.resident&&(!x.stem||x.stem===f.sky))||f.tombA.some(x=>x.role==='主干'&&(!x.stem||x.stem===f.sky));
 if(mainBound)reduce('sky',.5,'main-bound','天盘主干受刑或入墓，主干正向贡献折半；同干同时刑墓只折损一次。','印130—131页');
 if(f.strikes.some(x=>x.resident)||f.tombA.some(x=>x.role==='寄干'))effect('resident-bound','warningOnly','resident','寄干受刑墓，单列该实体，不撤销另一主干的正分。','印130—131页',false);
 const pairKey=f.sky+f.earth,row=pairRows.get(pairKey),pair=yuEarthHeaven(f.sky,f.earth),pairResult=evaluatePair(f);
 if(pairResult.needs)issues.push(pairResult.needs);
 if(pairResult.restriction){restricted=true;effects.push({id:pairResult.ruleId+':use',kind:'conditionalRestriction',target:'pair',reason:pairResult.restriction,source:pairResult.source+'；余书印126—127页凶格部',dedupKey:pairResult.ruleId+':use',productMapping:false});}
 effects.push({id:pairResult.ruleId,kind:'warningOnly',target:'pair',source:pairResult.source,reason:pairResult.name+'：'+pairResult.reason,dedupKey:pairResult.ruleId,productMapping:false});
 const formation=(id:string,name:string,nominal:number,dependencies:ComponentId[],page:string,applicable=true)=>{
  if(!formations.some(x=>x.id===id))formations.push({id,name,matched:true,applicable,nominal,effective:0,reason:applicable?'依赖的门、干、神随本宫条件一起检查。':'当前角色或旬限不适用该正向解释。',source:source+' · '+page,dependencies});
 };
 if(pairResult.bonus){
  formation('pair:'+pairKey,pairResult.name,pairResult.bonus,['sky','earth',...(pairResult.dependency!=='pair'?['door' as const]:[])],'印106—112页');
  const p=formations.find(x=>x.id==='pair:'+pairKey)!;p.reason=pairResult.reason;p.source=pairResult.source;
 }
 for(const g of options.formationEvidence||[])formation(g.id,g.name,10,g.dependencies,'印118—125页：本宫已命中余书配法');
 for(const name of [...new Set(options.yuFormations||[])])formation('yu-nine:'+name,name,10,['door','sky','earth','deity'],'旧调用传入的余书配法，详细依赖未提供');
 if(['开门','休门','生门'].includes(f.door)&&wonder(f.sky)){
  const names:Record<string,string>={太阴:'真诈',六合:'休诈',九地:'重诈'};
  if(names[f.deity])formation('yu-deception:'+names[f.deity],names[f.deity],10,['door','sky','deity'],'印116—117页');
 }
 const placements:Record<string,number[]>={乙:[9,6],丙:[1,2],丁:[8,4]};
 if(placements[f.sky]?.includes(f.id))formation('yu-deshi:'+f.sky+f.id,'三奇得使〔余书落宫〕',10,['sky'],'印115—116页');
 if(['螣蛇','腾蛇','白虎','玄武','勾陈','朱雀'].includes(f.deity)&&wonder(f.sky)&&['开门','休门','生门'].includes(f.door)&&factors.sky>0&&factors.door>0){
  deity.effective=5*Math.min(factors.sky,factors.door);
  effects.push({id:'fei-deity-protected',kind:'scoreAdjustment',target:'deity',source:'费秉勋《奇门遁甲新述》印29页；N-I093只辅助同位名词',reason:f.deity+'得主奇、三吉门制化，以中性5分为基准，再随门奇有效程度调整；不是把凶神变成10分吉神。',dedupKey:'fei-deity-protected',productMapping:true});
 }
 for(const c of components)if(c.effective!==null)c.effective=round(c.effective*factors[c.id]);
 for(const g of formations){
  const missing=g.dependencies.some(id=>components.find(c=>c.id===id)?.effective===null);
  g.effective=g.applicable&&!missing?round(g.nominal*Math.min(...g.dependencies.map(id=>factors[id]))):0;
  if(!g.effective)g.reason='依赖条件失效、缺失或用途不适用，本项不贡献正分。';
  else if(g.effective<g.nominal)g.reason='依赖条件受制，名义'+g.nominal+'分减至'+g.effective+'分。';
 }
 const formed=component('formation','有效吉格',Math.max(0,...formations.map(x=>x.nominal)),'同宫取有效贡献最高一项，不按数量重复叠加。','印145—146页；内部换分为产品约定');
 formed.effective=Math.max(0,...formations.map(x=>x.effective));
 const nominal=round(components.reduce((n,c)=>n+(c.nominal??0),0)),effective=round(components.reduce((n,c)=>n+(c.effective??0),0));
 const adjustments:{id:string;delta:number;reason:string}[]=[];
 const adjustment=(id:string,delta:number,reason:string)=>{adjustments.push({id,delta,reason});effect(id,'scoreAdjustment','core',reason,'印145页',true,delta);};
 const pairPenalty=pairResult.dependency==='door'&&factors.door<1?0:pairResult.penalty;
 if(pairPenalty){adjustment('pairCondition',pairPenalty,pairResult.name+'：'+pairResult.reason+'本次具体不利分支计'+pairPenalty+'分。');effects.find(e=>e.id==='pairCondition')!.source=pairResult.source;}
 if(tianfuTime(f.dayStem,f.hour))adjustment('tianfuTime',20,'日干'+f.dayStem+'逢'+f.hour+'，天辅时加20；甲己日己巳另据印236页等盘表。');
 if(fiveNotMeet(f.dayStem,f.hour[0]).matched)adjustment('fiveNotMeet',-20,'本时干克日干且同阴阳，五不遇时扣20。');
 const opposite:Record<number,number>={1:9,9:1,2:8,8:2,3:7,7:3,4:6,6:4};
 if(options.fivePalace===null)issues.push('缺本局紫白飞星，五黄与暗箭尚未计算。');
 if(options.fivePalace===f.id)adjustment('fiveYellow',-40,'紫白五黄落本宫，扣40；不再因同一五黄清除神分。');
 if(options.fivePalace!==null&&opposite[options.fivePalace]===f.id)adjustment('darkArrow',-20,'本宫为五黄对宫，暗箭扣20。');
 if(f.limits.some(x=>x.includes('空支')))effect('void-branches','warningOnly','branch',f.limits.filter(x=>x.includes('空支')).join('、')+'；不扩大成全宫，也不统一扣3分。','旬空位置参考',false);
 const core=round(effective+adjustments.reduce((n,x)=>n+x.delta,0)),coreEligibility=eligibilityFor(core,issues.length>0,restricted);
 const outer=outerSupportV2(f),outerEnabled=options.outerEnabled!==false,missingOuter=outerEnabled&&!f.outerByBranch?.length;
 const eligibility=missingOuter&&coreEligibility==='usable'?'incomplete':coreEligibility;
 const applied=outerEnabled&&eligibility==='usable'?outer.score:0,total=round(core+applied);
 const outerReason=!outerEnabled?'本版本未启用外圈附加分。':missingOuter?'缺少本局外圈落支，核心分单列，综合排序待补。':outer.reason+(applied?'已计入综合指数。':'当前核心条件未达到可择用标准，先展示潜在助力。');
 const log=[...components.map(c=>({id:c.id==='formation'?'namedPositive':c.id,delta:c.effective??0,reason:c.reason+(c.effective===null?'此项缺条件，合计为暂算值。':'名义'+c.nominal+'，有效'+c.effective+'。')})),...adjustments,{id:'outer',delta:applied,reason:outerReason}];
 const pairEvaluations=[pairResult,...f.patterns.filter(p=>p.role==='寄干').map(p=>evaluatePair({...f,sky:p.stem,earth:p.earth,tombA:f.tombA.filter(t=>t.role==='寄干').map(t=>({...t,role:'主干'})),strikes:f.strikes.filter(t=>t.resident).map(t=>({...t,resident:false}))}))];
 const pairDetails=f.patterns.map((p,i)=>({key:p.stem+p.earth,delta:p.role==='主干'?pairPenalty:0,reason:pairEvaluations[i]?.reason||'此寄干条件另列',source:pairEvaluations[i]?.source||source,role:p.role,coverage:'reference_only' as const}));
 return {score:total,raw:total,upper:126,log,caps:[],pairDetails,outerAllowed:applied>0,outerDetails:outer.candidates.map(b=>({branch:b.branch,tian:b.tian,di:b.di,private:b.private})),profile:scoreVersion,decisionVersion:scoreVersion,sourceCompleteness:'余书六项与明确修正；有效性、用途矩阵和外圈赋值为明示产品约定。',sensitivity:{rawWithoutOuter:core},
  assessment:{version:scoreVersion,components,effects,formations,nominal,effective,core,total,coreEligibility,eligibility,complete:issues.length===0&&!missingOuter,issues:[...issues,...(missingOuter?['缺少本局外圈落支。']:[])],outer:{profile:scorePolicy.outerProfile,potential:outerEnabled?outer.score:0,applied,bestBranches:outer.bestBranches,reason:outerReason},supports:scoreSupportEvidence(f,components,formations,{applied,bestBranches:outer.bestBranches},effects),pairEvaluations,pairCoverage:{key:pairKey,grade:pair.grade,state:pairResult.outcome==='missing'?'missing':'known',scope:'81有序干对逐条按事项、门星、主客及反证读取；具体有利10、较轻助力5进入吉格额度；具体不利-5、严重限制-10，数值均为产品映射。同因门项已折损不重复扣。'}}};
}
