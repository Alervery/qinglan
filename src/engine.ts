import {timeFormatter} from './timeFormatters';
import {timeEvidence,effectiveEpoch,solarBoundary,type TimeOptions} from './timeBasis';
import {jadeDoor} from './jadeDoor';
import {atopxSupplementResults,atopxPatternVersion,mergeAtopxResults} from './atopxPatterns';
import {guiNetBand} from './guiNet';
import {doorPalaceRelation} from './doorPalaceRelation';
import {stemRoleResult} from './stemRoleRules';
import {threeEscape,escapeSpecs} from './threeEscapes';
import {threeDeception} from './threeDeceptions';
import {threeWondersDeShi} from './threeWondersDeShi';
import {fiveFake} from './fiveFakes';
import {earthNet} from './earthNet';
import {mdSupplementResults,mergeMDResults} from './mdEventRules';
import {Solar} from 'lunar-javascript';
import {palaces,ring,stems,branches,jiazi,rules} from './knowledge';
import type {Chart,ChartPalace,Rule,RuleResult} from './domain';
export const mod=(n:number,m:number)=>((n%m)+m)%m;
const sequence=[...'戊己庚辛壬癸丁丙乙'];
const gods=['值符','螣蛇','太阴','六合','白虎','玄武','九地','九天'];
export const juTable:Record<string,number[]>={冬至:[1,7,4],小寒:[2,8,5],大寒:[3,9,6],立春:[8,5,2],雨水:[9,6,3],惊蛰:[1,7,4],春分:[3,9,6],清明:[4,1,7],谷雨:[5,2,8],立夏:[4,1,7],小满:[5,2,8],芒种:[6,3,9],夏至:[9,3,6],小暑:[8,2,5],大暑:[7,1,4],立秋:[2,5,8],处暑:[1,4,7],白露:[9,3,6],秋分:[7,1,4],寒露:[6,9,3],霜降:[5,8,2],立冬:[6,9,3],小雪:[5,8,2],大雪:[4,7,1]};
const yangTerms=['冬至','小寒','大寒','立春','雨水','惊蛰','春分','清明','谷雨','立夏','小满','芒种'];
const controls:Record<string,string>={木:'土',土:'水',水:'火',火:'金',金:'木'};
export function earthPlate(ju:number,yang:boolean){if(!Number.isInteger(ju)||ju<1||ju>9)throw new Error('局数必须为1—9');return Object.fromEntries(sequence.map((stem,i)=>[mod(ju-1+(yang?1:-1)*i,9)+1,stem]));}
const host=(n:number)=>n===5?2:n;
export function evaluateRule(rule:Rule,p:Partial<ChartPalace>,pillars:string[]=[],context?:{chiefDoor:string;chiefStar?:string;earthDingPalaceId?:number}):RuleResult{
 const result=(status:RuleResult['status'],input:string,value:string,reason:string):RuleResult=>({ruleId:rule.id,name:rule.name,status,palaceId:p.id??null,conditions:[{input,value,reason}]});
 if(rule.kind==='stem-role')return stemRoleResult(rule.name,p,pillars);
 if(rule.status==='pending')return result('unsupported','自动建议','未启用',rule.condition);
 if(rule.kind==='three-wonders-de-shi')return threeWondersDeShi(p);
 if(rule.kind==='five-fake')return fiveFake(rule.name,p,context?.chiefStar);
 if(rule.kind==='earth-net')return earthNet(p,pillars[3]);
 if(p.id===5)return result('not_applicable','宫位','中五','本判式适用于外八宫');
 let matched=false;let input='';
 if(rule.kind==='jade-door'){const proof=jadeDoor(p,context?.chiefDoor,context?.earthDingPalaceId);return {ruleId:rule.id,name:rule.name,status:proof.status,palaceId:p.id??null,conditions:proof.conditions};}
 if(rule.kind==='heaven-gui-net'){if(!p.heaven||!p.id)return result('unknown','天盘主干／固定宫','缺输入','仅所选天上癸口径');return {ruleId:rule.id,name:rule.name,status:p.heaven==='癸'?'matched':'not_matched',palaceId:p.id,conditions:[{input:'天盘主干癸',value:String(p.heaven==='癸'),reason:'当前'+p.heaven+'；地盘癸不代替，寄癸另作参考'},{input:'固定落宫数',value:String(p.id),reason:guiNetBand(p.id)+'；高低分段不是线性吉凶或真实网高尺寸'}]};}
 if(rule.kind==='pair'){if(!p.heaven||!p.earth)return result('unknown','天盘干／地盘干','缺输入','不能把缺数据当不成立');input=`天盘${p.heaven}／地盘${p.earth}`;matched=p.heaven===rule.top&&p.earth===rule.bottom;}
 else if(rule.kind==='door-controls-palace'||rule.kind==='palace-controls-door'){const v=doorPalaceRelation(p);if(v.status!=='known')return result('unknown','门／宫五行','缺输入','不能把缺数据当未成立');matched=rule.kind==='door-controls-palace'?v.doorControls:v.palaceControls;return {ruleId:rule.id,name:rule.name,status:matched?'matched':'not_matched',palaceId:p.id??null,conditions:[{input:'本局门自身五行',value:p.currentDoor+'·'+v.doorElement,reason:'门的属性不随移宫改变；生门艮八土、死门坤二土'},{input:'固定宫五行',value:(p.name||String(p.id))+'·'+v.palaceElement,reason:'固定底图属性，不用天盘干或星五行替代'},{input:rule.kind==='door-controls-palace'?'门克宫〔门迫口径〕':'宫克门〔宫制门／宫迫口径〕',value:String(matched),reason:'实际关系：'+v.relation+'；法窍门克宫为门迫、宫克门为宫迫，异本名目不得反转实际生克'}]};}
 else if(['true-deception','rest-deception','heavy-deception'].includes(rule.kind)){if(!p.currentDoor||!p.heaven||!p.deity)return result('unknown','门／天盘主干／八神','缺输入','同宫条件缺失，不能当作未命中');const proof=threeDeception(p,rule.name);matched=proof.matched;input=`天盘主干${p.heaven}／门${p.currentDoor}／八神${p.deity}；寄干${p.residentStem||'无'}单列参考`;return {ruleId:rule.id,name:rule.name,status:matched?'matched':'not_matched',palaceId:p.id??null,conditions:[{input:'天盘主干三奇',value:String(proof.mainWonder),reason:`当前${p.heaven}；乙丙丁之一即可，不要求三奇齐聚`},{input:'同宫吉门',value:String(proof.goodDoor),reason:`当前${p.currentDoor}；开休生之一`},{input:`同宫八神${proof.god}`,value:String(proof.deityMatches),reason:`当前${p.deity}；不使用十二天将同名神`},{input:'寄奇参考',value:String(proof.residentReference),reason:`寄干${p.residentStem||'无'}按本应用寄宫预设单列，不替代主干规则判定`}]};}
 else if(rule.kind.startsWith('star-')){if(!p.origin||!p.id)return result('unknown','星原宫','缺输入','原宫未确定');input=`原宫${p.origin}→落宫${p.id}`;matched=rule.kind==='star-still'?p.origin===p.id:p.origin===10-p.id;}
 else if(rule.kind.startsWith('door-')){const o=palaces.find(x=>x.door===p.currentDoor)?.id;if(!o||!p.id)return result('unknown','门原宫','缺输入','门未确定');input=`原宫${o}→落宫${p.id}`;matched=rule.kind==='door-still'?o===p.id:o===10-p.id;}
 else if(escapeSpecs.some(s=>s.kind===rule.kind)){const proof=threeEscape(p,rule.name);return {ruleId:rule.id,name:rule.name,status:proof.complete?(proof.matched?'matched':'not_matched'):'unknown',palaceId:p.id??null,conditions:proof.conditions};}
 else return result('unsupported','判式','未实现','未知判式不套用人遁');
 return result(matched?'matched':'not_matched',input,String(matched),rule.condition);
}
export function formatTime(time:string|number|Date,zone='Asia/Shanghai',seconds=false){return timeFormatter('zh-CN',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',...(seconds?{second:'2-digit'}:{}),hourCycle:'h23'}).format(new Date(time));}
export function wallTime(ms:number){return new Date(ms+8*3600000);}
export function solarAt(ms:number){const d=wallTime(ms);return Solar.fromYmdHms(d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate(),d.getUTCHours(),d.getUTCMinutes(),d.getUTCSeconds());}
const solarEpoch=(s:any)=>Date.parse(s.toYmdHms().replace(' ','T')+'+08:00');
export function calendarAt(ms:number,dayPolicy:'23'|'00'='23'){
 const w=wallTime(ms);if(!Number.isFinite(ms)||w.getUTCFullYear()<1901||w.getUTCFullYear()>2099)throw new Error('试验版支持1901—2099年标准北京时间。');
 const l=solarAt(ms).getLunar();const day=dayPolicy==='23'?l.getDayInGanZhiExact():l.getDayInGanZhiExact2();
 const dayIdx=jiazi.indexOf(day);const z=mod(Math.floor((w.getUTCHours()+1)/2),12);const time=stems[(stems.indexOf(day[0])%5*2+z)%10]+branches[z];
 const prev=l.getPrevJieQi(false),next=l.getNextJieQi(false);const fuIdx=dayIdx-dayIdx%5;const fuTou=jiazi[fuIdx];const fb=branches.indexOf(fuTou[1]);const yuan=[0,6,3,9].includes(fb)?0:[2,8,5,11].includes(fb)?1:2;
 const term=prev.getName();const hour=new Date(w);hour.setUTCMinutes(0,0,0);hour.setUTCHours(w.getUTCHours()%2===0?w.getUTCHours()+1:w.getUTCHours()+2);const midnight=new Date(w);midnight.setUTCHours(24,0,0,0);
 const boundary=Math.min(hour.getTime()-8*3600000,midnight.getTime()-8*3600000,solarEpoch(next.getSolar()));
 return {l,pillars:[l.getYearInGanZhiExact(),l.getMonthInGanZhiExact(),day,time],term,yuan,fuTou,yang:yangTerms.includes(term),ju:juTable[term]?.[yuan]??1,nextRelevantBoundary:new Date(boundary).toISOString()};
}
function freeze<T>(o:T):T{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(v=>freeze(v));Object.freeze(o);}return o;}
export function computeChart(ms:number,dayPolicy:'23'|'00'='23',calculatedAt=Date.now(),teaching?:{yang:boolean;ju:number;timePillar:string},timeOptions?:TimeOptions):Chart{
 const evidence=timeOptions&&!teaching?timeEvidence(ms,timeOptions):undefined;
 const original=calendarAt(ms,dayPolicy),c={...original};
 if(evidence?.solar){const effective=effectiveEpoch(ms,timeOptions!),adjusted=calendarAt(effective,dayPolicy);c.pillars=[...original.pillars.slice(0,2),...adjusted.pillars.slice(2)];c.fuTou=adjusted.fuTou;c.yuan=adjusted.yuan;c.ju=juTable[c.term]?.[c.yuan]??1;
 const wall=wallTime(effective),hour=new Date(wall);hour.setUTCMinutes(0,0,0);hour.setUTCHours(wall.getUTCHours()%2===0?wall.getUTCHours()+1:wall.getUTCHours()+2);const midnight=new Date(wall);midnight.setUTCHours(24,0,0,0);const nextTerm=solarEpoch(original.l.getNextJieQi(false).getSolar());c.nextRelevantBoundary=new Date(Math.min(solarBoundary(hour.getTime()-28800000,ms,timeOptions!),dayPolicy==='00'?solarBoundary(midnight.getTime()-28800000,ms,timeOptions!):Infinity,nextTerm)).toISOString();}
 if(teaching){if(!Number.isInteger(teaching.ju)||teaching.ju<1||teaching.ju>9||!jiazi.includes(teaching.timePillar))throw new Error('教学条件不正确');c.yang=teaching.yang;c.ju=teaching.ju;c.pillars=[...c.pillars.slice(0,3),teaching.timePillar];}const earth=earthPlate(c.ju,c.yang);const ti=jiazi.indexOf(c.pillars[3]);const xunN=Math.floor(ti/10);const xun=jiazi[xunN*10];const xunStem=sequence[xunN];const rawOrigin=Number(Object.keys(earth).find(k=>earth[+k]===xunStem));const origin=host(rawOrigin);const hourStem=c.pillars[3][0]==='甲'?xunStem:c.pillars[3][0];const target=host(Number(Object.keys(earth).find(k=>earth[+k]===hourStem)));
 const starShift=ring.indexOf(target)-ring.indexOf(origin);const doorTarget=host(mod(rawOrigin-1+(c.yang?1:-1)*(ti%10),9)+1);const doorShift=ring.indexOf(doorTarget)-ring.indexOf(origin);
 const voids=branches.slice(mod(branches.indexOf(xun[1])+10,12),mod(branches.indexOf(xun[1])+10,12)+2);const hb=branches.indexOf(c.pillars[3][1]);const horse=hb%4===0?'寅':hb%4===1?'亥':hb%4===2?'申':'巳';
 const ps=palaces.map(p=>{if(p.id===5)return {...p,earth:earth[5],heaven:'',currentStar:'天禽随芮',currentDoor:'',deity:'',origin:5,results:[],voidBranches:[],horse:false} as ChartPalace;const i=ring.indexOf(p.id);const so=ring[mod(i-starShift,8)];const d=palaces.find(x=>x.id===ring[mod(i-doorShift,8)])!;const sp=palaces.find(x=>x.id===so)!;
 const chartP:ChartPalace={...p,earth:earth[p.id],heaven:earth[so],residentStem:so===2?earth[5]:undefined,currentStar:sp.star,currentDoor:d.door,deity:gods[mod((i-ring.indexOf(target))*(c.yang?1:-1),8)],origin:so,results:[],voidBranches:p.branches.filter(b=>voids.includes(b)),horse:p.branches.includes(horse)};chartP.results=rules.filter(r=>r.status==='verified').map(r=>evaluateRule(r,chartP,c.pillars,{chiefDoor:palaces.find(p=>p.id===origin)!.door,chiefStar:palaces.find(p=>p.id===origin)!.star,earthDingPalaceId:Number(Object.keys(earth).find(k=>earth[+k]==='丁'))}));return chartP;});
 const referenceContext={chiefOriginalPalace:rawOrigin,chiefLandingPalace:Number(Object.keys(earth).find(k=>earth[+k]===hourStem))};
 for(const p of ps){
  p.results=mergeAtopxResults(p.results,atopxSupplementResults(p,referenceContext),p);
  p.results=mergeMDResults(p.results,mdSupplementResults(p,{xun,xunStem,pillars:c.pillars,earthXunPalace:rawOrigin}));
 }
 const basisKey=evidence?':time-v1:'+JSON.stringify([evidence.solar,evidence.scene,evidence.reference,evidence.place]):'';let basisHash=2166136261;for(const ch of basisKey)basisHash=Math.imul(basisHash^ch.charCodeAt(0),16777619);const basisId=evidence?'-t1-'+(basisHash>>>0).toString(16):'';
 const fingerprint=`${c.pillars.join('-')}:${c.term}:${c.yang}:${c.ju}:${dayPolicy}:0.4.0:${atopxPatternVersion}${teaching?':teaching':''}${basisKey}`;
 return freeze({...(evidence?{timeBasis:evidence}:{}),chartId:`qm-${ms}-${dayPolicy}${teaching?'-teach-'+(c.yang?'yang':'yin')+c.ju+'-'+teaching.timePillar:''}${basisId}`,fingerprint,inputTime:new Date(ms).toISOString(),calculatedAt:new Date(calculatedAt).toISOString(),nextRelevantBoundary:c.nextRelevantBoundary,calendarVersion:'lunar-javascript',rulesVersion:'0.4.0-experimental',timeZone:'Asia/Shanghai',dayPolicy,pillars:c.pillars,term:c.term,yuan:['上元','中元','下元'][c.yuan],fuTou:c.fuTou,yang:c.yang,ju:c.ju,xun,xunStem,chiefStar:palaces.find(p=>p.id===origin)!.star,chiefDoor:palaces.find(p=>p.id===origin)!.door,palaces:ps,results:[...ps.flatMap(p=>p.results),...rules.filter(r=>r.status==='pending').map(r=>evaluateRule(r,{}))],trace:[`${evidence?.solar?'真太阳时日时柱':'标准北京时间'}，${dayPolicy==='23'?'子初23:00':'子正00:00'}换日，四柱 ${c.pillars.join(' / ')}`,`实际交节：${c.term}；甲己符头 ${c.fuTou} → ${['上元','中元','下元'][c.yuan]} → ${c.yang?'阳遁':'阴遁'}${c.ju}局`,`三奇六仪按九宫数序${c.yang?'顺':'逆'}布；中五${earth[5]}以坤为起始寄宫，天盘随天芮，现寄${ps.find(p=>p.residentStem)?.name||'待核'}`,`时旬 ${xun} 遁${xunStem}；原宫${rawOrigin}，值符${origin}→${target}（随时干）`,`值使按旬内序${ti%10}${c.yang?'顺':'逆'}行九宫→${doorTarget}，八门沿环序转布`,`八神从值符落宫${target}起，${c.yang?'顺':'逆'}沿外八宫；空亡${voids.join('')}按支保留`,`扩展择方待核；不存在“无凶格”推断`],warnings:[...(evidence?.solar&&original.pillars[3]!==c.pillars[3]?[`校正后时柱变化：${original.pillars[3]} → ${c.pillars[3]}`]:[]),...(evidence?.solar&&original.pillars[2]!==c.pillars[2]?[`校正后日柱变化：${original.pillars[2]} → ${c.pillars[2]}`]:[]),...(evidence?.solar?['真太阳时采用NOAA近似均时差公式，临界时刻请对照核验。']:[]),...(teaching?['教学覆盖：阴阳遁、局数与时柱是手选条件，不是输入时间的自动排盘。']:[]),'新增atopx参考事件只表示固定版本源码条件，不是已核传统共识；既有判式和吉凶分类不变。','实验排盘：独立同预设校核盘例 0 / 12，尚未通过术数验收。','扩展圈由画布按所选口径独立演示，尚未通过独立盘例校核。',evidence?`时间口径已记录：${evidence.solar?'真太阳时':'北京时间'}；地点${evidence.place?.name||'未选'}；节气仍按实际时刻。`:'时区仅改变显示；排盘口径固定Asia/Shanghai。真太阳时未启用。']});
}
export interface Assessment {id:string;chart:Chart;question:string;createdAt:string;notes:string[];}
export function assess(chart:Chart,question:string):Assessment{const count=chart.results.filter(r=>r.status==='matched').length;const topic:Record<string,string>={概览:'先检查时间、用神与落宫，再阅读成立条件。',沟通协商:'协商前核实对方意愿和实际权限；六合仅作传统学习线索。',工作学习:'把计划分成可验证的小步骤；开门、生门不能保证结果。',出行:'出发前核实路线、天气与交通；驿马只记录传统符号。',低调准备:'先确认信息保密要求；太阴、杜门不代替现实保密措施。',一般筹划:'列出可执行的下一步；条件并见时保留备选方案。'};return freeze({id:`assessment-${chart.chartId}-${question}`,chart,question,createdAt:new Date().toISOString(),notes:[topic[question]||topic.概览,`本盘检出${count}项宫位条件；支持与限制分别列示，不合并为分数或成功概率。`,'扩展择方与个人年命尚待核实，暂不能作最优方向判断。']});}
export function chartDiff(a:Chart,b:Chart){return b.palaces.filter(p=>{const old=a.palaces.find(x=>x.id===p.id)!;return ['earth','heaven','currentStar','currentDoor','deity'].some(k=>old[k as keyof ChartPalace]!==p[k as keyof ChartPalace]);}).map(p=>p.id);}
