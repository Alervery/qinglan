import {focusFor} from './scoring/purposes.mjs';
import {palaceVerdict} from './scoring/verdict';
import type {Chart} from './domain';
import {collectChartEvents} from './chartEventCollection';
import {factsForChart,type ActionRole} from './scoring/chartFacts';
import {scoreFacts} from './scoring/score';
import {balancedScore} from './scoring/balanced';
import {chartScoringOptions} from './scoring/chartOptions';
import {readYuCombinations,yuFlyingStarsForChart} from './yuThreeCombinations';
import {effectivePurpose,type PurposeId,type PurposeVariant} from './scoring/purposes.mjs';
import {fourSymbolCells} from './fourSymbols';
import {directionPalaces} from './canvasModel';
import {analyzeOpenSource,nativeCalculation} from './scoring/openSource';
import type {ScoringSystem,QfdkPurpose} from './scoring/systemPreference';

function computePalaceReadings(chart:Chart,purpose:PurposeId,actor:ActionRole='client',variant:PurposeVariant='general',system:ScoringSystem='comprehensive-beta',qPurpose:QfdkPurpose='综合'){
 const native=system==='comprehensive-beta'?null:analyzeOpenSource(chart,system,purpose,variant,actor,qPurpose);
 const events=native?.events||collectChartEvents(chart,actor);
 const facts=factsForChart(chart,actor,purpose,variant);
 const focus=focusFor(purpose,variant);
 const focalLimited=facts.some(f=>focus.primary.some(k=>[f.door,f.star,f.deity,f.sky].includes(k))&&(f.limits.some(s=>!s.includes('空支'))||f.doorFan||f.doorFu||f.strikes.some(x=>!x.resident)||f.tombA.some(x=>x.role==='主干')));
 return new Map(facts.map(f=>{
  const items=events.filter(e=>e.palace===f.id);
  const palace=chart.palaces.find(p=>p.id===f.id)!;
  const branches=f.outerByBranch!;
  if(native){const n=native.palaces.find(p=>p.id===f.id)!,score=nativeCalculation(native,n),verdict=palaceVerdict(score,actor);
   const fields=[['宫名',palace.name+' · '+palace.element],['八方',palace.direction],['四象',fourSymbolCells[directionPalaces.indexOf(f.id)]||'四象交界'],['四季',chart.pillars[1][1]+'月'],['节气三元',chart.term+' · '+chart.yuan],['二十四山',palace.mountains.join(' ')],['九星',f.star],['八门',f.door],['八神',f.deity],['天盘',f.sky+(f.resident?' · 寄'+f.resident:'')],['地盘',f.earth],['月将',branches.map(b=>b.branch+':'+b.monthGeneral).join(' / ')],['建除',branches.map(b=>b.branch+':'+b.jianchu).join(' / ')],['天将',branches.map(b=>b.branch+':'+b.heavenGeneral).join(' / ')],['长生',branches.map(b=>b.branch+':'+b.lifeStage).join(' / ')]];
   return [f.id,{facts:f,items,score,verdict,summary:n.summary,fields,badges:items.filter(e=>e.type!=='member'),globalEvents:events.filter(e=>e.palace===null),branches}] as const;
  }
  const score=balancedScore(f,chartScoringOptions(chart,palace)),verdict=palaceVerdict(score,actor),goal=effectivePurpose(purpose,variant);
  const deity=items.find(e=>e.name===f.deity&&e.type==='member');
  const deityText=deity?.description.split(/[，；。]/)[0]||'宜结合门奇安排事务';
  const good=[...new Set(score.assessment!.formations.filter(g=>g.effective>0).map(g=>g.name))];
  const obstacles=[...new Set([...f.limits.filter(v=>!v.includes('空支')),...(f.doorFan?['门反吟']:[]),...(f.starFan?['星反吟']:[]),...(f.strikes.length?['击刑']:[]),...(f.tombA.length?['入墓']:[])])];
  const adoptedPair=score.assessment!.pairEvaluations?.[0];
  const roleText=adoptedPair?.adopted==='B'?adoptedPair.reason.split(/[；。]/)[0]:(actor==='master'?'本次以守待为主':'本次以主动为主');
  const branch=[...branches].sort((a,b)=>{
   const n=(v:typeof a)=>Number(['太冲','小吉','从魁'].includes(v.monthGeneral))+Number(['除','危','定','开'].includes(v.jianchu))+Number(['六合','太阴','太常'].includes(v.heavenGeneral));
   return n(b)-n(a);
  })[0];
  const detail=focusFor(purpose,variant);
  const isPrimary=detail.primary.some(k=>[f.door,f.star,f.deity,f.sky].includes(k));
  const doorComponent=score.assessment!.components.find(c=>c.id==='door')!,doorTier=doorComponent.nominal;
  const doorLimited=doorComponent.effective!==null&&doorTier!==null&&doorComponent.effective<doorTier;
  const specialist=score.assessment!.specialist;
  const support=(isPrimary?'本次重点，':'')+(specialist?specialist.reason+'。':f.door+(doorLimited?'适配作用受制；':doorTier===40?'切合本次行动；':doorTier===30?'本次可用；':'合看本次用途；'))+(good.length?good[0].replace(/〔[^〕]*〕/g,'')+'助力；':'');
  const action=purpose==='health'?'及时就医，医疗安排听取医生意见':purpose==='lost'?'按实际线索查找':purpose==='games'?(variant==='gambling'?'不据盘决定投注':variant==='overview'?'结合实际活动条件安排':'结合实际准备安排比赛'):score.assessment?.eligibility==='incomplete'?'先补齐有关条件':score.assessment?.eligibility==='restricted'?'先处理制约，再决定是否推进':verdict.tone==='bad'?'先处理制约，暂缓行动':verdict.tone==='neutral'?'先落实条件，再比较其他方位':f.doorFan||f.doorFu?'等待变动再推进':!isPrimary&&focalLimited?'先处理重点宫制约，再借本宫助力':'按已有条件稳步推进';
  const extra=[...obstacles];
  if(score.log.some(x=>x.id==='fiveYellow'))extra.push('五黄');
  if(score.log.some(x=>x.id==='darkArrow'))extra.push('暗箭');
  if(score.log.some(x=>x.id==='fiveNotMeet'))extra.push('五不遇时');
  const constraint=extra.length?'另见'+extra.slice(0,2).join('、')+(extra.length>2?'等':'')+'；':'';
  const pairCaution=score.assessment!.pairEvaluations?.some(x=>['adverse','severe'].includes(x.outcome))||false;
  const resident=f.resident;
  const outerPoints=score.assessment!.outer.applied;
  const outer=score.assessment!.outer;
  const roleBrief=roleText.startsWith('本次以')?'':roleText+'。';
  const summary='问'+(purpose==='wealth'&&variant==='general'?'求财':goal.name)+'，'+support+f.star+f.starState+'，'+f.deity+deityText.replace(f.deity,'')+'。天'+f.sky+'加地'+f.earth+(pairCaution?'有制约':'合看')+(resident?'，寄干'+resident:'')+'。'+constraint+roleBrief+'外圈'+(outer.bestBranches.join('／')||branch.branch)+'支'+(outerPoints?'+'+outerPoints:'潜在'+outer.potential)+'；'+(specialist&&specialist.status!=='candidate'?specialist.reason:action)+'。';
  const season='寅卯辰'.includes(chart.pillars[1][1])?'春':'巳午未'.includes(chart.pillars[1][1])?'夏':'申酉戌'.includes(chart.pillars[1][1])?'秋':'冬';
  const fields=[
   ['宫名',palace.name+' · '+palace.element],['八方',palace.direction],['四象',fourSymbolCells[directionPalaces.indexOf(f.id)]||'四象交界'],
   ['四季',season+' · '+chart.pillars[1][1]+'月'],['节气三元',chart.term+' · '+chart.yuan],['二十四山',palace.mountains.join(' ')],
   ['九星',f.star+' · '+f.starState],['八门',f.door],['八神',f.deity],
   ['天盘',f.sky+(f.resident?' · 寄'+f.resident:'')],['地盘',f.earth],
   ['月将',branches.map(b=>b.branch+':'+b.monthGeneral).join(' / ')],
   ['建除',branches.map(b=>b.branch+':'+b.jianchu).join(' / ')],
   ['天将',branches.map(b=>b.branch+':'+b.heavenGeneral).join(' / ')],
   ['长生',branches.map(b=>b.branch+':'+b.lifeReference+b.lifeStage).join(' / ')]
  ];
  const badges=items.filter(e=>e.type!=='member');
  const globalEvents=events.filter(e=>e.palace===null);
  return [f.id,{facts:f,items,score,verdict,summary,fields,badges,globalEvents,branches}] as const;
 }));
}
const readingCache=new WeakMap<Chart,Map<string,ReturnType<typeof computePalaceReadings>>>();
export function buildPalaceReadings(chart:Chart,purpose:PurposeId,actor:ActionRole='client',variant:PurposeVariant='general',system:ScoringSystem='comprehensive-beta',qPurpose:QfdkPurpose='综合'){
 let values=readingCache.get(chart);if(!values){values=new Map();readingCache.set(chart,values);}
 const key=[purpose,actor,variant,system,qPurpose].join('|'),saved=values.get(key);if(saved)return saved;
 const value=computePalaceReadings(chart,purpose,actor,variant,system,qPurpose);values.set(key,value);return value;
}
