import type {Chart} from '../domain';
import {palaces,jiazi} from '../knowledge';
import {starSeason} from '../starSeason';
import {generalWindow,placeMonthGeneral} from '../monthGeneral';
import {branchCells} from '../extensionRings';
import {stageAt} from '../lifeStages';
import {strikeHits} from '../strikePunishment';
import {threeEscape,escapeSpecs} from '../threeEscapes';
import {threeDeception} from '../threeDeceptions';
import type {ScoreFacts} from './core.mjs';
import {effectivePurpose,type PurposeId,type PurposeVariant} from './purposes.mjs';
import {outerBranchesForChart} from './outer';
const branches=[...'子丑寅卯辰巳午未申酉戌亥'];
const mod=(n:number)=>(n%12+12)%12;
const doorElements:Record<string,string>={休门:'水',生门:'土',伤门:'木',杜门:'木',景门:'火',死门:'土',惊门:'金',开门:'金'};
const starElements:Record<string,string>={天蓬:'水',天芮:'土',天冲:'木',天辅:'木',天心:'金',天柱:'金',天任:'土',天英:'火'};
const controls:Record<string,string>={木:'土',土:'水',水:'火',火:'金',金:'木'};
const opposite:Record<number,number>={1:9,9:1,2:8,8:2,3:7,7:3,4:6,6:4};
// Fei pp61–62: DAY branch chooses the noble plate; not the app's dawn/hour method.
const noble:Record<string,[string,string]>={甲:['未','丑'],乙:['申','子'],丙:['酉','亥'],丁:['亥','酉'],戊:['丑','未'],己:['子','申'],庚:['丑','未'],辛:['寅','午'],壬:['卯','巳'],癸:['巳','卯']};
const nobleGods=['腾蛇','朱雀','六合','勾陈','青龙','天空','白虎','太常','玄武','太阴','天后','贵人'];
const reverseGods=['天后','太阴','玄武','太常','白虎','天空','青龙','勾陈','六合','朱雀','腾蛇','贵人'];
function voidBranches(pillar:string){const at=jiazi.indexOf(pillar);if(at<0)throw new Error('缺少完整日时干支');const start=Math.floor(at/10)*10;return [branches[(start+10)%12],branches[(start+11)%12]];}
export type ActionRole='client'|'master'|'unknown';
export function factsForChart(chart:Chart,actor:ActionRole='unknown',purpose:PurposeId='wealth',variant:PurposeVariant='general'):ScoreFacts[]{
 const preset=effectivePurpose(purpose,variant);
 if(chart.pillars.length!==4||!jiazi.includes(chart.pillars[2])||!jiazi.includes(chart.pillars[3]))throw new Error('评分须有完整问事日时柱');
 const day=chart.pillars[2],hour=chart.pillars[3],month=chart.pillars[1][1];
 const mg=placeMonthGeneral(generalWindow(Date.parse(chart.inputTime)).name,hour[1]);
 const mi=branches.indexOf(month),hi=branches.indexOf(hour[1]);if(mi<0||hi<0)throw new Error('缺少月建或时支');
 const yangNoble='亥子丑寅卯辰'.includes(day[1]),target=branches.indexOf(noble[day[0]][yangNoble?0:1]);
 const godSequence=yangNoble?nobleGods:reverseGods;
 const strikes=strikeHits(chart),dayVoids=voidBranches(day),hourVoids=voidBranches(hour);
 const outerBranches=outerBranchesForChart(chart);
 return chart.palaces.filter(p=>p.id!==5).map(p=>{
  const entries=[{stem:p.heaven,role:'主干'},...(p.residentStem?[{stem:p.residentStem,role:'寄干'}]:[])];
  const tomb=(table:Record<string,number>)=>entries.filter(e=>table[e.stem]===p.id);
  const starState=starSeason(p.currentStar,month)?.state;if(!starState)throw new Error('九星或月令不支持');
  const natalDoor=palaces.find(x=>x.door===p.currentDoor)?.id;if(!natalDoor)throw new Error('缺八门本位');
  const limits:string[]=[];
  if(controls[doorElements[p.currentDoor]]===p.element)limits.push('门迫');
  if(controls[p.element]===doorElements[p.currentDoor])limits.push('宫制门');
  for(const [tag,vs] of [['日空支',dayVoids],['时空支',hourVoids]] as const){const hit=p.branches.filter(b=>vs.includes(b));if(hit.length)limits.push(tag+hit.join(''));}
  return {h:branches.indexOf(hour[1]),hour,monthBranch:month,dayStem:day[0],actor,purpose,variant,direction:p.direction,id:p.id,door:p.currentDoor,star:p.currentStar,starState,sky:p.heaven,earth:p.earth,resident:p.residentStem||'',deity:p.deity,
   financeDoor:preset.doors.includes(p.currentDoor),limits,xun:chart.xun,xunStem:chart.xunStem,ju:chart.ju,yang:chart.yang,outerByBranch:outerBranches.filter(b=>p.branches.includes(b.branch)),
   role:{starPalace:controls[starElements[p.currentStar]]===p.element?'星克宫，费书利客':controls[p.element]===starElements[p.currentStar]?'宫克星，费书利主':'无该克向判式'},
   patterns:entries.map(e=>({...e,earth:p.earth,excerpt:'费书十干克应（PDF94–98）；此处作用与分值为工程解释，适用条件见明细'})),
   deshi:entries.filter(e=>({乙:['己','辛'],丙:['戊','庚'],丁:['壬','癸']} as Record<string,string[]>)[e.stem]?.includes(p.earth)),
   escapes:escapeSpecs.filter(e=>threeEscape(p,e.name).matched).map(e=>e.name),deceptions:['真诈','休诈','重诈'].filter(n=>threeDeception(p,n).matched),
   tombA:tomb({乙:2,丙:6,丁:8}),tombB:tomb({乙:6,丙:6,丁:8}),strikes:strikes.filter(x=>x.palace===p.id),
   starFu:p.origin===p.id,starFan:opposite[p.origin]===p.id,doorFu:natalDoor===p.id,doorFan:opposite[natalDoor]===p.id,
   rawByBranch:p.branches.map(b=>{const bi=branches.indexOf(b);return {branch:b,monthGeneral:mg[branchCells.indexOf(b)],
    B_jianchuResearch:[...'建除满平定执破危收成开闭'][mod(bi-mi+hi)],
    B_heavenGeneralResearch:godSequence[mod(bi-(target-11))],lifeReference:day[0],lifeStage:stageAt(day[0],b)};}),
  };
 });
}
export const ringCoverage=[
 ['八方位','定位，不独立赋分'],['四象','固定身份，不与八神同名混用'],['宫名','提供宫五行和固定支位'],['四季','时间背景，不重复加分'],['节气三元','定局依据，月令用于星状态'],['二十四山','按实际地支定位，空支不扩大为整宫'],
 ['九星','等级、月令与主客克向'],['八门','事项适配与门宫关系'],['八神','只在已启用同宫组合参与，不统一配五行'],['地盘干','有序配对，与天盘干分别取用'],['天盘干','主寄干、克应与刑墓分别记录'],
 ['十二月将','本局月将加时，天三门计外圈辅助分'],['十二建除','与本局画布共用月建加时，地四户计辅助分'],['十二天将','与本局画布共用旦暮贵人排法，地私门计辅助分'],['十二长生','明示参考日干；具体三奇入墓在限制项计分，不重复扣墓'],
] as const;
