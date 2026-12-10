import {deityHasWonderDoor} from '../deityClassification';
import {traditionalClass} from '../traditionalClasses';
import type {ScoreFacts} from './core.mjs';

/** 费书MD印38—40页；只组织具体证据，不另造总分或胜负结论。 */
export function hostGuestEvidence(f:ScoreFacts){
 const role=f.actor,label=role==='master'?'守待主方':role==='client'?'主动客方':'尚未确定';
 const yang='甲乙丙丁戊'.includes(f.hour[0]),plate=yang?'天盘':'地盘',wonder='乙丙丁'.includes(yang?f.sky:f.earth);
 const starPalace=f.role.starPalace.startsWith('星克宫')?'星克宫，克向偏客方':f.role.starPalace.startsWith('宫克星')?'宫克星，克向偏主方':'本宫没有这两种相克方向';
 const notes:string[]=[];
 if(f.starFu||f.doorFu)notes.push(role==='master'?'本宫有伏吟，费书有守待后动的用法；仍须一起看刑墓迫制。':role==='client'?'本宫有伏吟，主动推进需考虑停滞、反复。':'本宫有伏吟，是否适合守待须先明确行动角色。');
 for(const entry of f.patterns){
  const pair=entry.stem+entry.earth,prefix=entry.role+' '+pair+'：';
  if(['乙辛','丁癸'].includes(pair))notes.push(prefix+(role==='master'?'费书称为主者不害，不能直接套主动出击的限制，也不因此把全宫判吉。':role==='client'?'费书在此主客用法中不宜主动出击。':'费书对主动和守待分开使用，本次角色未定。'));
  if(pair==='辛乙')notes.push(prefix+(f.door==='休门'?'休门有水生乙、泄辛的制化说明，不能照单一格名判断一方必胜。':role==='master'?'费书主客段对守方不利，开门、惊门同宫时另有加重条件。':'费书主客段偏利客方；仍须核同宫门和制化条件。'));
  if(pair==='癸丁')notes.push(prefix+(role==='master'?'费书主客段列为不利主、利客，不能当作守待支持。':'费书主客段有利客用法，传统凶格身份和具体事项仍须分别看。'));
  if(pair==='庚丙')notes.push(prefix+(role==='master'?'费书十干表为主破财，不能沿用客方进利解释。':'费书十干表有为客进利的用法，不可改成主客一律同断。'));
 }
 return {actor:role,label,starPalace,deity:{name:f.deity,...traditionalClass(f.deity,'deity',role,f.monthBranch,deityHasWonderDoor({heaven:f.sky,currentDoor:f.door}))},hour:{group:yang?'五阳时':'五阴时',readingPlate:plate,hasWonder:wonder,reference:wonder?(yang?'天盘见奇，参考主动客方取用':'地盘见奇，参考守待主方取用'):'对应盘层本宫未见三奇，不单凭时干给本宫主客支持'},notes,starState:f.starState,limits:f.limits,
  source:{book:'费秉勋《奇门遁甲新述》',printedPages:'38—40；庚丙兼见十干表'},scope:'角色、克向、旺衰、干格和本宫制约须合读，不把一条参考等同全部结论'};
}
