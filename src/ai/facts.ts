import type {DayChart as Chart} from '../dayTimeline/dayChart';
import {fourSymbolCells} from '../fourSymbols';
import {directionPalaces} from '../canvasModel';
import {branchCells} from '../extensionRings';
import {generalWindow,placeMonthGeneral} from '../monthGeneral';
import {placeJianchu,placeHeavenGenerals} from '../extensionPlacement';
import {stageAt} from '../lifeStages';
import type {AiDisplayOptions} from './types';

export const stemElements:Record<string,string>={甲:'木',乙:'木',丙:'火',丁:'火',戊:'土',己:'土',庚:'金',辛:'金',壬:'水',癸:'水'};
const starElements:Record<string,string>={天蓬:'水',天芮:'土',天冲:'木',天辅:'木',天禽:'土',天心:'金',天柱:'金',天任:'土',天英:'火'};
const doorElements:Record<string,string>={休门:'水',生门:'土',伤门:'木',杜门:'木',景门:'火',死门:'土',惊门:'金',开门:'金'};
const produces:Record<string,string>={木:'火',火:'土',土:'金',金:'水',水:'木'};
const controls:Record<string,string>={木:'土',土:'水',水:'火',火:'金',金:'木'};
const snapshots=new WeakMap<Chart,Map<string,ReturnType<typeof extractFacts>>>();
function phaseRelation(subject:string,object:string){return subject===object?'同五行':produces[subject]===object?'前者生后者':produces[object]===subject?'后者生前者':controls[subject]===object?'前者克后者':controls[object]===subject?'后者克前者':null;}

/** No score, ranking, matched event or existing reading enters this snapshot. */
function resolveDisplay(chart:Chart,display?:AiDisplayOptions){
 const lifeReference=display?.lifeReference||'day',lifeStem=lifeReference==='hour'?chart.pillars[3][0]:lifeReference==='day'?chart.pillars[2][0]:display?.lifeStem||'';
 if(!stemElements[lifeStem])throw new Error('请先选定十二长生所依的天干。');
 return {lifeReference,lifeStem,monthGeneral:display?.monthGeneral||generalWindow(Date.parse(chart.inputTime)).name};
}
function extractFacts(chart:Chart,display:ReturnType<typeof resolveDisplay>){
 const monthBranch=chart.pillars[1][1],hourBranch=chart.pillars[3][1],dayStem=chart.pillars[2][0];
 const monthGenerals=placeMonthGeneral(display.monthGeneral,hourBranch),jianchu=placeJianchu(monthBranch,hourBranch),heavenGenerals=placeHeavenGenerals(display.monthGeneral,hourBranch,dayStem).cells;
 const outer=branchCells.map((branch,i)=>({branch,monthGeneral:monthGenerals[i],jianchu:jianchu[i],heavenGeneral:heavenGenerals[i],
  lifeReference:display.lifeStem,lifeReferenceKind:display.lifeReference,lifeStage:stageAt(display.lifeStem,branch),dayLifeReference:dayStem,dayLifeStage:stageAt(dayStem,branch)}));
 const season='寅卯辰'.includes(monthBranch)?'春':'巳午未'.includes(monthBranch)?'夏':'申酉戌'.includes(monthBranch)?'秋':'冬';
 const resident=chart.palaces.find(p=>p.residentStem);
 const palaces=chart.palaces.map(p=>{
  const byBranch=outer.filter(b=>p.branches.includes(b.branch));
  const star=p.id===5?'天禽':p.currentStar;
  const objects=[{layer:'star',name:star,element:starElements[star]??null,...(p.id===5?{positionRole:'本位'}:{})},{layer:'door',name:p.currentDoor,element:doorElements[p.currentDoor]??null},
   {layer:'deity',name:p.deity,element:null},{layer:'heaven',name:p.heaven,element:stemElements[p.heaven]??null},
   {layer:'earth',name:p.earth,element:stemElements[p.earth]??null},{layer:'resident',name:p.residentStem||'',element:stemElements[p.residentStem||'']??null},
   ...(p.residentStem?[{layer:'star',name:'天禽',element:'土',positionRole:'随芮寄宫'}]:[]),
   ...byBranch.flatMap(b=>[{layer:'monthGeneral',name:b.monthGeneral,branch:b.branch,element:null},{layer:'jianchu',name:b.jianchu,branch:b.branch,element:null},
    {layer:'heavenGeneral',name:b.heavenGeneral,branch:b.branch,element:null},{layer:'lifeStages',name:b.lifeStage,branch:b.branch,element:null,referenceKind:b.lifeReferenceKind,referenceStem:b.lifeReference}])].filter(x=>x.name);
  return {id:p.id,name:p.name,direction:p.direction,element:p.element,trigram:p.trigram,mountains:[...p.mountains],branches:[...p.branches],
   fourSymbols:fourSymbolCells[directionPalaces.indexOf(p.id)]||null,season,monthBranch,term:chart.term,yuan:chart.yuan,
   star,door:p.currentDoor||null,deity:p.deity||null,heaven:p.heaven||null,earth:p.earth,resident:p.residentStem||null,
   starOrigin:p.origin,voidBranches:[...p.voidBranches],horse:p.horse,outerByBranch:byBranch,objects,
   elementRelations:objects.filter(x=>x.element).map(x=>({subject:{layer:x.layer,name:x.name,element:x.element},object:{layer:'palace',name:p.name,element:p.element},relation:phaseRelation(x.element!,p.element)})),
   dimensions:[{name:'宫名',value:p.name+' · '+p.element},{name:'八方',value:p.direction},{name:'四象',value:fourSymbolCells[directionPalaces.indexOf(p.id)]||'四象交界'},
    {name:'四季',value:season+' · '+monthBranch+'月'},{name:'节气三元',value:chart.term+' · '+chart.yuan},{name:'二十四山',value:p.mountains.join(' ')},
    {name:'九星',value:star},{name:'八门',value:p.currentDoor||'本盘中宫无八门落点'},{name:'八神',value:p.deity||'本盘中宫无八神落点'},
    {name:'天盘',value:p.heaven||'本盘中宫无独立天盘主干'},{name:'地盘',value:p.earth},
    {name:'月将',value:byBranch.map(b=>b.branch+':'+b.monthGeneral).join(' / ')},{name:'建除',value:byBranch.map(b=>b.branch+':'+b.jianchu).join(' / ')},
    {name:'天将',value:byBranch.map(b=>b.branch+':'+b.heavenGeneral).join(' / ')},{name:'长生',value:byBranch.map(b=>b.branch+':'+b.lifeReference+b.lifeStage).join(' / ')}]};
 });
 return {version:'qinglan-ai-facts-v1',chartId:chart.chartId,chartFingerprint:chart.fingerprint,chartTime:chart.inputTime,
  timeBasis:chart.timeBasis||{solar:false,legacy:true,timeZone:chart.timeZone,dayPolicy:chart.dayPolicy},pillars:[...chart.pillars],
  term:chart.term,yuan:chart.yuan,fuTou:chart.fuTou,yang:chart.yang,ju:chart.ju,xun:chart.xun,xunStem:chart.xunStem,
  chiefStar:chart.chiefStar,chiefDoor:chart.chiefDoor,nextRelevantBoundary:chart.nextRelevantBoundary,display,
  center:{earthStem:chart.palaces.find(p=>p.id===5)?.earth,natalStar:'天禽',residentPalaceId:resident?.id??null,residentStem:resident?.residentStem??null},
  palaces,definitions:{fixed:['宫位','宫五行','方位','二十四山'],dynamic:['星','门','神','天盘干','地盘干','寄干','外围落支'],
   outerIdentity:'八神与十二天将独立；外围逐支分析，不能跨支拼条件；画布长生以各行lifeReference及lifeReferenceKind为准；日干参考另存dayLifeReference/dayLifeStage，不能冒充画布所选口径',elements:'五行属于名词自身；没有给八神、节气、格局统一配五行'}};
}
export function buildAiChartFacts(chart:Chart,display?:AiDisplayOptions){const resolved=resolveDisplay(chart,display),key=JSON.stringify(resolved);let rows=snapshots.get(chart);if(!rows){rows=new Map();snapshots.set(chart,rows);}const existing=rows.get(key);if(existing)return existing;const facts=extractFacts(chart,resolved);rows.set(key,facts);return facts;}
export type AiChartFacts=ReturnType<typeof buildAiChartFacts>;
