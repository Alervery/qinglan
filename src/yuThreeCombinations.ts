import tables from '../data/yu-three-combinations.json';
import type {Chart,ChartPalace} from './domain';
import {palaces} from './knowledge';
import {doorPalaceRelation} from './doorPalaceRelation';
import {deityBookIdentity} from './deityBridge';
export type YuGrade='大吉'|'中吉'|'吉'|'小吉'|'半吉'|'凶'|'小凶'|'大凶';
export interface YuResult {grade:YuGrade|null;description:string;source:string;missing?:string;baseline?:YuGrade;}
const td=tables.earthHeaven as Record<string,string>,sm=tables.starDoor as Record<string,{symbol:string;hexagram:string}>;
const opposite:Record<number,number>={1:9,9:1,2:8,8:2,3:7,7:3,4:6,6:4};
export function yuEarthHeaven(sky:string,earth:string):YuResult{
 const grade=({'○':'吉','△':'半吉','×':'凶'} as Record<string,YuGrade>)[td[sky+earth]];
 return {grade:grade||null,description:'天'+sky+'加地'+earth+'：'+(grade||'缺少此干对')+'。',source:tables.sources.earthHeaven,...(!grade?{missing:'缺少完整天地干'}:{})};
}
export function yuStarDoor(star:string,door:string,limits:{repeated?:boolean;doorControlsPalace?:boolean}={}):YuResult{
 const cell=sm[star+':'+door];if(!cell)return {grade:null,description:'缺少星门组合。',missing:'缺少本局九星或八门',source:tables.sources.starDoor};
 const baseline=({'○':'大吉','△':'吉','×':'凶','●':'大凶'} as Record<string,YuGrade>)[cell.symbol];
 let grade=baseline;const notes=['星外卦、门内卦为'+cell.hexagram+'，表列'+baseline+'。'];
 const goodDoor=['休门','生门','开门','景门'].includes(door);
 if(limits.repeated){grade=goodDoor?(baseline==='大凶'?'大凶':'凶'):'大凶';notes.push('本宫有星门伏反吟，按第88页限制取用。');}
 if(limits.doorControlsPalace){grade=goodDoor?(grade==='大凶'?'大凶':'凶'):'大凶';notes.push('门克宫：'+(goodDoor?'吉门受迫，吉事难成。':'凶门迫宫，按大凶看。'));}
 return {grade,baseline,description:notes.join(''),source:tables.sources.starDoor};
}
export function yuPalaceDeity(deity:string,star:number|null,darkArrow:boolean|null):YuResult{
 const identity=deityBookIdentity(deity),name=identity.reference;
 const good=['直符','太阴','六合','九地','九天'].includes(name),bad=['螣蛇','勾陈','朱雀'].includes(name);
 if(!good&&!bad)return {grade:null,description:name+'尚无对应余书八神的确认排法。',missing:'需确认'+name+'与余书神盘的对应',source:tables.sources.palaceDeity};
 if(star===null||darkArrow===null)return {grade:null,description:'需先排本局紫白飞星，才能检查五黄与暗箭。',missing:'缺本局紫白飞星落点',source:tables.sources.palaceDeity};
 if(!Number.isInteger(star)||star<1||star>9)throw Error('九宫飞星须为1至9');
 const grade:YuGrade=star===5||darkArrow?(good?'小凶':'大凶'):name==='直符'?'吉':good?'小吉':'小凶';
 return {grade,description:deity+(deity!==name?'〔参'+name+'同位〕':'')+'逢'+star+'号飞星'+(star===5?'，坐五黄':darkArrow?'，向五黄（暗箭）':'')+'，宫神表列'+grade+'。',source:tables.sources.palaceDeity+(deity!==name?'；'+identity.source+'。'+identity.note:'')};
}
const polarity=(g:YuGrade|null)=>g===null||g==='半吉'?null:['大吉','吉','小吉'].includes(g);
export function yuCombined(earth:YuResult,star:YuResult,god:YuResult):YuResult{
 const t=polarity(earth.grade),s=polarity(star.grade),g=polarity(god.grade);
 const source=tables.sources.combined;
 if(t===true&&s===true)return {grade:'大吉',description:'天地与星门俱吉，按第88页此方大吉。',source};
 if([t,s,g].some(v=>v===null))return {grade:null,description:earth.grade==='半吉'?'天地表为半吉，需结合具体用途；不直接套“天地俱吉”。':god.missing||'三项尚未齐备。',missing:god.missing||'缺少可用于合断的完整吉凶条件',source};
 const n=Number(t)+Number(s)+Number(g);
 if(n===2)return {grade:'中吉',description:'两项吉、一项凶；按原图对应分支为中吉。',source};
 if(n===1)return {grade:'小凶',description:'一项吉、两项凶；按第89页为小凶。',source};
 return {grade:null,description:'三项皆凶；第88—89页未列该组合的总等级，各项制约须分别看。',missing:'原页未列三项皆凶的总等级',source};
}
export interface YuFlyingEvidence {fingerprint:string;source:string;stars:Record<number,number>;deities?:Record<number,string>;}
/** Derived from all 18 ju's readable outer numbers in Yu's 1,080 hour charts. */
export function yuFlyingStarsForChart(chart:Chart):YuFlyingEvidence{
 const path=[5,6,7,8,9,1,2,3,4];
 const stars=Object.fromEntries(path.map((palace,step)=>[palace,(chart.ju+step-1)%9+1])) as Record<number,number>;
 return {fingerprint:chart.fingerprint,stars,source:'余胜唐时盘1080盘外围数字归纳；局数作虚拟入中数，沿洛书宫序递增。见knowledge/qimen-core-v1/review/20261024/flying-stars.md；原印个别异数单列。'};
}
export function readYuCombinations(chart:Chart,p:ChartPalace,evidence?:YuFlyingEvidence){
 evidence??=yuFlyingStarsForChart(chart);
 if(evidence&&(evidence.fingerprint!==chart.fingerprint||!evidence.source.trim()||Object.keys(evidence.stars).length!==9||new Set(Object.values(evidence.stars)).size!==9||Array.from({length:9},(_,i)=>evidence.stars[i+1]).some(x=>!Number.isInteger(x)||x<1||x>9)))throw Error('紫白飞星记录须完整且属于当前盘');
 const doorHome=palaces.find(v=>v.door===p.currentDoor)?.id;
 const repeated=p.origin===p.id||opposite[p.origin]===p.id||doorHome===p.id||opposite[doorHome||0]===p.id;
 const earth=yuEarthHeaven(p.heaven,p.earth);
 const star=yuStarDoor(p.currentStar,p.currentDoor,{repeated,doorControlsPalace:doorPalaceRelation(p).doorControls});
 const five=evidence?Number(Object.keys(evidence.stars).find(id=>evidence.stars[Number(id)]===5)):null;
 const god=yuPalaceDeity(evidence?.deities?.[p.id]||p.deity,evidence?.stars[p.id]??null,five===null?null:opposite[five]===p.id);
 return {earth,star,god,combined:yuCombined(earth,star,god),flying:{number:evidence.stars[p.id],fivePalace:five,source:evidence.source},resident:p.residentStem?yuEarthHeaven(p.residentStem,p.earth):null,tianqin:p.residentStem?yuStarDoor('天禽',p.currentDoor,{repeated,doorControlsPalace:doorPalaceRelation(p).doorControls}):null};
}
export const yuAuthorWeights=tables.weights;
export const yuAuthorAdjustments=tables.adjustments;
