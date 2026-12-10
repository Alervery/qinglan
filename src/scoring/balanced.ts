import type {ScoreFacts} from './core.mjs';
import type {YuGrade} from '../yuThreeCombinations';
import {fiveNotMeet} from '../fiveNotMeet';
import {outerSupportV2} from './outer';
import {scoreVersion,scorePolicy,tianfuTime,eligibilityFor,roundScore,boundedBoost,type ScoreComponent,type ScoreEffect,type ScoredFormation,type ComponentId,type FitTier,type RuleUse,type ScoreStage,type LiveScoreCalculation} from './model';
import {purposeDoorRule,topicSupports} from './purposeRules';
import {assessPairV3} from './pairEvaluationV3';
import {evaluatePair} from './pairRules';
import {genericDoorTier,formationKey,ruleOwnership} from './rulesV3';
import {scoreSupportEvidence} from './supportEvidence';
import {assessSpecialist} from './specialist';
export interface BalancedOptions {chart?:import('../domain').Chart;fivePalace:number|null;combined?:YuGrade|null;yuFormations?:string[];formationEvidence?:{id:string;name:string;dependencies:ComponentId[]}[];outerEnabled?:boolean;}
const starsTop=new Set(['天辅','天心','天禽']),starsGood=new Set(['天冲','天任']);
const godsGood=new Set(['值符','直符','太阴','六合','九天','九地']),godsBad=new Set(['螣蛇','腾蛇','勾陈','朱雀','白虎','玄武']);
const validStem=(s:string)=>s.length===1&&'甲乙丙丁戊己庚辛壬癸'.includes(s),goodStem=(s:string)=>validStem(s)&&'甲乙丙丁戊'.includes(s),wonder=(s:string)=>s.length===1&&'乙丙丁'.includes(s);
const minTier=(a:FitTier,b:FitTier)=>Math.min(a,b) as FitTier;
/** Source-scoped tiers -> bounded time changes -> eligibility -> bounded same-branch support. */
export function balancedScore(f:ScoreFacts,options:BalancedOptions):LiveScoreCalculation{
 const components:ScoreComponent[]=[],effects:ScoreEffect[]=[],formations:ScoredFormation[]=[],issues:string[]=[],ruleUses:RuleUse[]=[],stages:ScoreStage[]=[];
 const byId=new Map(ruleOwnership.map(r=>[r.id,r]));let restricted=false;
 const use=(id:string,owner:RuleUse['owner'],reason:string,targets:string[],counted=true,effectKey=id)=>{
  if(ruleUses.some(r=>r.effectKey===effectKey))return;
  const row=byId.get(id);ruleUses.push({id,effectKey,owner,source:row?.source||'余书已核配方；五档为v3参数',condition:row?.condition||reason,targets,counted,reason});
 };
 const effect=(id:string,target:string,reason:string,kind:ScoreEffect['kind']='scoreAdjustment',source?:string)=>{
  if(effects.some(e=>e.dedupKey===id))return;
  effects.push({id,kind,target,reason,source:source||byId.get(id)?.source||'本地已核规则；五档为产品约定',dedupKey:id,productMapping:true});
 };
 const component=(id:keyof typeof scorePolicy.weights,name:string,tier:FitTier|null,nominalTier:FitTier|null,reason:string,source:string,positive=false)=>{
  const maximum=scorePolicy.weights[id],c:ScoreComponent={id,name,maximum,tier:tier??undefined,nominal:nominalTier===null?null:maximum*nominalTier,effective:tier===null?null:maximum*tier,state:tier===null?'missing':'known',reason,source,positive};components.push(c);return c;
 };
 const mainBound=f.strikes.some(x=>!x.resident&&(!x.stem||x.stem===f.sky))||f.tombA.some(x=>x.role==='主干'&&(!x.stem||x.stem===f.sky));
 const mainWonder=wonder(f.sky)&&!mainBound;
 const topic=topicSupports(f.purpose,f.variant),doorRule=purposeDoorRule(f.purpose,f.variant,f.door);
 const huntingExample=f.purpose==='hunting'&&f.id===2&&f.door==='伤门'&&f.star==='天任'&&['值符','直符'].includes(f.deity)&&f.sky==='己'&&f.earth==='丙'&&f.xun==='甲戌'&&f.xunStem==='己'&&f.ju===9&&f.yang===false&&f.hour==='壬午'&&f.dayStem==='庚';
 let doorTier:FitTier|null=doorRule.tier==='专项重点'?1:doorRule.tier==='专项可用'?.75:genericDoorTier[f.door]??null;
 const doorNominal=doorTier,doorReasons=[f.door+'：'+doorRule.tier+'。'+doorRule.condition];
 if(doorTier===null)issues.push('缺少可识别的八门。');
 if(f.limits.includes('门迫')&&!huntingExample){doorTier=0;restricted=true;doorReasons.push('门克宫，门的取用作用失效。');effect('door-pressure','door','门克宫使门项失效，依门组合随之失效；不追加全宫处罚。','conditionalRestriction');use('door-pressure','door',doorReasons.at(-1)!,['door','dependent formations']);}
 else if(huntingExample&&f.limits.includes('门迫')){doorReasons.push('整组匹配余书印195页实例，保留该门专项用途。');effect('hunting-pressure-example','door',doorReasons.at(-1)!,'warningOnly','余书印195页完整实例');}
 if(doorTier!==null&&f.limits.includes('宫制门')){doorTier=minTier(doorTier,.5);doorReasons.push('宫克门，有利作用受制，最高中平档。');}
 if(doorTier!==null&&(f.doorFu||f.doorFan)){
  const cap:FitTier=mainWonder||f.actor==='master'&&!f.doorFan?1:f.doorFan?.25:.5;
  doorTier=minTier(doorTier,cap);doorReasons.push(f.door+(f.doorFan?'反吟':'伏吟')+(cap===1?'；保留有效奇或守待的适用条件。':'；按实际制约降低档位，不重复折半。'));
 }
 if(f.limits.includes('宫制门')||f.doorFu||f.doorFan){effect('door-state','door',doorReasons.slice(1).join(''));use('door-state','door',doorReasons.slice(1).join(''),['door']);}
 component('door','八门',doorTier,doorNominal,doorReasons.join(''),'余95—98页及'+doorRule.pages,doorTier!==null&&doorTier>=.5&&(doorRule.suitable.includes(f.door)||['开门','休门','生门'].includes(f.door)));
 use('purpose-door','door',doorReasons[0],['door']);
 const assessed=assessPairV3(f,doorTier),pair=assessed.evaluation;
 if(assessed.disposition==='missing')issues.push(pair.needs||'缺少'+f.sky+'加'+f.earth+'的必要判断条件。');
 if(pair.restriction){restricted=true;effect(pair.ruleId+':restriction','stems',pair.restriction,'conditionalRestriction',pair.source);}
 const stemsValid=validStem(f.sky)&&validStem(f.earth),skyTopic=!!topic?.xunSupport&&!!f.xunStem&&f.sky===f.xunStem,earthTopic=!!topic?.xunSupport&&!!f.xunStem&&f.earth===f.xunStem;
 const skyGood=goodStem(f.sky)||skyTopic||huntingExample,earthGood=goodStem(f.earth)||earthTopic;
 const stemMethod:'pair'|'general'|'missing'=assessed.disposition==='tier'?'pair':assessed.disposition==='missing'?'missing':'general';
 let stemTier:FitTier|null=stemMethod==='missing'||!stemsValid?null:stemMethod==='pair'?assessed.tier!:skyGood&&earthGood?(skyTopic&&earthTopic?1:.75):skyGood||earthGood?.5:.25;
 let stemReason=stemMethod==='pair'?pair.name+'：'+pair.reason:'没有可套用的专项干对，按通用干性质及已成立的专题身份合看；'+pair.reason;
 if(!stemsValid)issues.push('缺少可识别的天盘或地盘干。');
 const stemNominal=stemTier;
 if(pair.restriction&&stemTier!==null){stemTier=0;stemReason+='本次有明确不宜用事条件，天地干项不再保留普通不利档。'+pair.restriction;}
 if(stemMethod==='pair'&&pair.dependency==='door'&&stemTier!==null&&stemTier>.5&&doorTier!==null&&doorTier<.75){stemTier=minTier(stemTier,doorTier);stemReason+='本条依赖的门受制，助力随之降低。';}
 if(mainBound){
  if(stemTier!==null&&stemTier>.5)stemTier=.5;
  stemReason+='天盘主干受刑墓，有利作用最高中平档；不据此给地盘干判刑墓，也不反推凶干受制转吉。';
  use('stem-bound','stems','天盘主干刑墓只形成一次最终档位。',['heaven']);effect('stem-bound','stems','天盘主干刑墓只在天地干项处理一次，寄干与地盘干分开。');
 }
 const position=({乙:[3,9,6],丙:[9,1,2],丁:[7,8,4]} as Record<string,number[]>)[f.sky]?.includes(f.id);
 if(position){
  if(stemMethod==='general'&&stemTier!==null&&stemTier>=.5&&!mainBound)stemTier=stemTier===.75?1:.75;
  use('stem-position','stems','三奇得位只归天地干项，不在组合重复领取。',['heaven'],stemMethod==='general'&&!mainBound);
  stemReason+='三奇得位在本项读取，不抵销已有不利干对。';
 }
 if(f.strikes.some(x=>x.resident)||f.tombA.some(x=>x.role==='寄干'))effect('resident-bound','resident','随芮寄干刑墓只作该寄干参考，不撤销另一主干分数。','warningOnly','余130—131页');
 const stemPositive=stemTier!==null&&stemTier>=.5&&(stemMethod==='pair'?['good','partial'].includes(pair.outcome):skyGood||earthGood);
 component('stems','天地干及配合',stemTier,stemNominal,stemReason,pair.source+'；余143页通用分类，155/158等页专题身份；五档为产品参数',stemPositive);
 use(stemMethod==='pair'?pair.ruleId:'stem-general','stems',stemReason,['heaven','earth'],stemTier!==null);
 effect(pair.ruleId,'stems',pair.name+'：'+pair.reason,'warningOnly',pair.source);
 let starTier:FitTier|null=topic?.stars.includes(f.star)||starsTop.has(f.star)?1:starsGood.has(f.star)?.75:['天英','天柱'].includes(f.star)?.5:['天蓬','天芮'].includes(f.star)?.25:null;
 const starNominal=starTier,starReasons=[f.star+'按既定星类和本事项推荐读取，不改变传统分类。'];
 const state=f.starState==='废'?'死':f.starState;
 if(starTier===null)issues.push('缺少可识别的九星。');
 if(!['旺','相','休','死','囚'].includes(state)){starTier=null;issues.push('缺少九星月令状态。');}
 else if(starTier!==null){
  if((starsTop.has(f.star)||starsGood.has(f.star)||topic?.stars.includes(f.star))&&['休','死','囚'].includes(state)){starTier=minTier(starTier,.5);starReasons.push('本月无气，吉助按中平档。');}
  if(['天蓬','天芮'].includes(f.star)&&['旺','相'].includes(state)&&!topic?.stars.includes(f.star)){starTier=.5;starReasons.push('本章对这两星旺相另有可用条件，按中平档，不把所有旺星判吉。');}
  if(f.starFu||f.starFan){starTier=minTier(starTier,mainWonder?1:f.starFan?.25:.5);starReasons.push(f.star+(f.starFan?'反吟':'伏吟')+(mainWonder?'，同宫有效主奇条件另读。':'，最低成立档一次处理，不连乘。'));}
 }
 component('star','九星',starTier,starNominal,starReasons.join(''),'余102—103、131—132页及本事项已核推荐星',starTier!==null&&starTier>=.5&&(starsTop.has(f.star)||starsGood.has(f.star)||!!topic?.stars.includes(f.star)));
 use('star-class-season','star',starReasons.join(''),['star']);if(f.starFu||f.starFan)use('star-repeat','star',starReasons.at(-1)!,['star']);
 let deityTier:FitTier|null=godsGood.has(f.deity)?.75:godsBad.has(f.deity)?.25:null;
 const deityNominal=deityTier,deityReasons=[f.deity+'按本次用途及已核对应关系读取。'];
 if(deityTier===null)issues.push('缺少'+f.deity+'的可用神盘对应。');
 if(['九天','九地'].includes(f.deity)){
  if(f.actor==='unknown'){deityTier=null;issues.push(f.deity+'需要明确本次主动还是守待。');}
  else {const fits=f.deity==='九天'?f.actor==='client':f.actor==='master';deityTier=fits?1:.5;deityReasons.push(fits?'本次行动方式与该神用途相合。':'本次行动方式不合，按中平档。');}
 }
 if(f.deity==='九地'&&!f.monthBranch){deityTier=null;issues.push('九地的季节条件需要本次月支。');}
 if(f.deity==='九地'&&f.monthBranch&&'申酉戌亥子丑'.includes(f.monthBranch)&&deityTier!==null){deityTier=minTier(deityTier,.25);deityReasons.push('余书春夏则生、秋冬则凶，本次按不利档，不假称完全失效。');}
 if(godsBad.has(f.deity)&&mainWonder&&['开门','休门','生门'].includes(f.door)&&doorTier!==null&&doorTier>=.5){deityTier=.5;deityReasons.push('有效主奇与三吉门同宫，费书制化到中平，不当吉神金项。');}
 component('deity','八神',deityTier,deityNominal,deityReasons.join(''),'余90—91、143页；费17、29页同位与制化',deityTier!==null&&deityTier>=.75&&godsGood.has(f.deity));use('deity-use','deity',deityReasons.join(''),['deity']);
 if((f.purpose==='debt'||f.purpose==='wealth'&&f.variant==='debt')&&f.door==='伤门'&&!skyGood&&!earthGood)effect('debt-support','door','伤门适合催收，但本宫尚缺三奇或吉干相助；不能据门分直接断款项收回。','warningOnly','余188页');
 const dependencies=(ids:ComponentId[])=>[...new Set(ids.map(id=>id==='sky'||id==='earth'?'stems':id))];
 const addFormation=(id:string,name:string,deps:ComponentId[],source:string)=>{
  const key=formationKey(name);if(formations.some(g=>formationKey(g.name)===key))return;
  const ds=dependencies(deps),pairFamily=['戊丙','己丙'].includes(pair.key)?'青龙返首':['丙戊','丙己'].includes(pair.key)?'飞鸟跌穴':undefined;
  const pairAlias=key===formationKey(pair.name)||key===pairFamily;
  const sameDoorEffect=stemMethod==='pair'&&pair.dependency==='door'&&ds.includes('door')&&ds.includes('stems')&&!ds.includes('deity')&&!ds.includes('star');
  const duplicate=pairAlias||/得使|升殿/.test(key)||sameDoorEffect;
  const unsupported=ds.length===0,missing=ds.some(d=>components.find(c=>c.id===d)?.effective===null);
  const unavailable=ds.some(d=>{const c=components.find(c=>c.id===d);return !c||c.effective===0||c.tier!==undefined&&c.tier<=.25;});
  const applicable=!duplicate&&!unsupported&&!missing&&!unavailable,tier=applicable?Math.min(...ds.map(d=>components.find(c=>c.id===d)?.tier??0)):0;
  const reason=duplicate?'已由天地干或同一门条件计入，只作说明，不重复加分。':unsupported?'没有完整实际依赖，只保留参考，不凭名称赋分。':missing?'缺必要前提，不能认作新增助力。':unavailable?'依赖的有效助力失效或不利，不领取新增组合分。':'完整同宫组合含有前项未单独计入的配合作用，同类只取最高一项。';
  formations.push({id,name,matched:true,applicable,nominal:10,effective:10*tier,reason,source,dependencies:ds,counted:false,...(duplicate?{duplicateOf:pair.ruleId}:{})});
  if(missing&&!duplicate)issues.push(name+'缺少会改变组合判断的条件。');
  use('extra-formation','formation',name+'：'+reason,['patterns'],applicable,'formation:'+key);
 };
 for(const g of options.formationEvidence||[])addFormation(g.id,g.name,g.dependencies,'余118—125页已核完整同宫配方');
 for(const name of [...new Set(options.yuFormations||[])])if(!(options.formationEvidence||[]).some(g=>formationKey(g.name)===formationKey(name)))formations.push({id:'reference:'+name,name,matched:true,applicable:false,nominal:0,effective:0,reason:'只有名称，没有完整实际配方；保留参考，不凭名称赋分。',source:'历史名称输入',dependencies:[],counted:false});
 if(['开门','休门','生门'].includes(f.door)&&wonder(f.sky)){
  const names:Record<string,string>={太阴:'真诈',六合:'休诈',九地:'重诈'};
  if(names[f.deity])addFormation('yu-deception:'+names[f.deity],names[f.deity],['door','stems','deity'],'余116—117页同宫三诈');
 }
 const winner=formations.filter(g=>g.applicable&&g.effective>0).sort((a,b)=>b.effective-a.effective||a.id.localeCompare(b.id))[0];
 if(winner)winner.counted=true;
 for(const g of formations)if(g.applicable&&!g.counted)g.reason+='本次不与较强组合累加。';
 for(const u of ruleUses)if(u.owner==='formation')u.counted=!!winner&&u.effectKey==='formation:'+formationKey(winner.name);
 component('formation','额外组合助力',winner?(winner.effective/10 as FitTier):0,winner?1:0,winner?winner.name+'：'+winner.reason:'没有可计新增组合助力，不补中性基础分。','余145页组合额度；新增作用及五档为产品参数',!!winner);
 const knownSubtotal=roundScore(components.reduce((s,c)=>s+(c.effective??0),0)),nominal=roundScore(components.reduce((s,c)=>s+(c.nominal??0),0));
 if(options.fivePalace===null)issues.push('缺少本局紫白飞星，尚不能判断五黄与暗箭。');
 if(!validStem(f.dayStem)||!/^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]$/.test(f.hour))issues.push('缺少完整问事日干或时柱，尚不能判断时局。');
 const base=components.some(c=>c.effective===null)||issues.length?null:knownSubtotal;
 let core:number|null=base;
 const stage=(id:string,name:string,after:(before:number)=>number,reason:string)=>{
  use(id,'time',reason,['core'],core!==null);effect(id,'core',reason);
  if(core===null)return;const before=core;core=after(before);const row={id,name,before,after:core,delta:core-before,reason};stages.push(row);effects.find(e=>e.id===id)!.delta=roundScore(row.delta);
 };
 if(tianfuTime(f.dayStem,f.hour))stage('tianfuTime','天辅时',x=>boundedBoost(x,20),'本时为天辅时，增强已有支持，上限20；0保持0，接近满分自然收敛。');
 if(validStem(f.dayStem)&&validStem(f.hour[0]||'')&&fiveNotMeet(f.dayStem,f.hour[0]).matched)stage('fiveNotMeet','五不遇时',x=>x*.8,'本时成立五不遇，核心保留80%，不另扣固定20分。');
 const opposite:Record<number,number>={1:9,9:1,2:8,8:2,3:7,7:3,4:6,6:4};
 if(options.fivePalace===f.id)stage('fiveYellow','五黄',x=>x*.6,'本宫紫白五黄，核心保留60%；不清神分，不重复作全宫限制。');
 else if(options.fivePalace!==null&&opposite[options.fivePalace]===f.id)stage('darkArrow','暗箭',x=>x*.8,'本宫为五黄对宫，核心保留80%。');
 if(f.limits.some(s=>s.includes('空支')))effect('void-branches','branch',f.limits.filter(s=>s.includes('空支')).join('、')+'；按实际支位提示，不扩大为全宫扣分。','warningOnly','实际日时旬空支');
 const roundingDelta=core===null?0:roundScore(core)-core;
 core=core===null?null:roundScore(core);
 const coreEligibility=eligibilityFor(core??0,core===null,restricted),outer=outerSupportV2(f),outerEnabled=options.outerEnabled!==false;
 const missingOuter=outerEnabled&&coreEligibility==='usable'&&!f.outerByBranch?.length;
 if(missingOuter)issues.push('缺少本局外圈实际落支，最终分待补。');
 const complete=issues.length===0&&core!==null,eligibility=missingOuter?'incomplete':coreEligibility;
 const outerAmount=outerEnabled&&complete&&eligibility==='usable'?outer.score:0;
 const total=complete&&core!==null?roundScore(boundedBoost(core,outerAmount)):null;
 const applied=total!==null&&core!==null?roundScore(total-core):0;
 const outerReason=!outerEnabled?'本次未启用外圈。':missingOuter?'缺少实际落支，不能假定没有助力。':outer.reason+(outerAmount?'核心已可用；有界增强实际增加'+applied+'分。':'核心未达可用或存在限制；仅列潜在助力。');
 use('outer','outer',outerReason,['monthGeneral','jianchu','heavenGeneral'],outerAmount>0);
 const log=[...components.flatMap(c=>c.effective===null?[]:[{id:c.id,delta:c.effective,reason:c.reason}]),...stages.map(s=>({id:s.id,delta:s.delta,reason:s.reason})),...(roundingDelta?[{id:'rounding',delta:roundingDelta,reason:'核心统一显示一位小数，资格按该显示值判断。'}]:[]),...(total!==null?[{id:'outer',delta:total-(core??total),reason:outerReason}]:[])];
 const pairEvaluations=[pair,...f.patterns.filter(p=>p.role==='寄干').map(p=>({...evaluatePair({...f,sky:p.stem,earth:p.earth,tombA:f.tombA.filter(x=>x.role==='寄干').map(x=>({...x,role:'主干'})),strikes:f.strikes.filter(x=>x.resident).map(x=>({...x,resident:false}))}),bonus:0,penalty:0}))];
 for(const c of components)c.ruleIds=ruleUses.filter(u=>u.owner===c.id).map(u=>u.effectKey);
 const result:LiveScoreCalculation={score:total,raw:total,upper:100,log,caps:[],pairDetails:pairEvaluations.map((p,i)=>({key:p.key,delta:0,reason:p.reason+'；'+(i?'寄干单列，不领取第二套分数。':'归入天地干，不另加减。'),source:p.source,role:i?'寄干':'主干',coverage:'reference_only'})),outerAllowed:outerAmount>0,outerDetails:outer.candidates.map(b=>({branch:b.branch,tian:b.tian,di:b.di,private:b.private})),profile:scoreVersion,decisionVersion:scoreVersion,sourceCompleteness:'本地已核规则与明确v3参数；评分不表示成功率。',sensitivity:{rawWithoutOuter:core},assessment:{version:scoreVersion,components,effects,formations,nominal,effective:knownSubtotal,knownSubtotal,base,core,total,coreEligibility,eligibility,complete,issues:[...new Set(issues)],stages,ruleUses,stems:{sky:{name:f.sky,role:'天盘主干',reason:skyTopic?'本旬符首适配本事项':goodStem(f.sky)?'通用有利干；实际条件另读':'通用不利干；不等于无作用'},earth:{name:f.earth,role:'地盘干',reason:earthTopic?'本旬符首适配本事项':goodStem(f.earth)?'通用有利干；不套天盘刑墓':'通用不利干；实际配合另读'},method:stemMethod,positive:stemPositive},outer:{profile:scorePolicy.outerProfile,potential:outerEnabled?outer.score:0,applied,bestBranches:outerAmount?outer.bestBranches:[],reason:outerReason},pairEvaluations,pairCoverage:{key:pair.key,grade:pair.outcome,state:assessed.disposition==='missing'?'missing':'known',scope:'81有序干对按具体用途、主客、门星、旬限及反证读取；天地干统一30分，干对及别名不另加分。'}}};
 result.assessment!.supports=scoreSupportEvidence(f,components,formations,{applied,bestBranches:outerAmount?outer.bestBranches:[]},effects,result.assessment!.stems);
 const a=result.assessment!,specialist=assessSpecialist(f,a,options.chart);a.specialist=specialist;
 // Keep the fit amount visible, but never let another purpose or a failed prerequisite win.
 if(a.eligibility==='usable'&&specialist.status!=='candidate')a.eligibility='borderline';
 // A failed recommendation does not erase another member's real positive evidence.
 // Only the inapplicable door and combinations depending on it lose purpose gold.
 if(specialist.status==='auxiliary'||specialist.limitations.some(l=>l.id==='topic-support'))a.supports=a.supports?.filter(s=>s.binding!=='door'&&!(s.binding==='patterns'&&a.formations.some(g=>g.id===s.id&&g.dependencies.includes('door'))));
 return result;
}
