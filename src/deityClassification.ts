import type {ActionRole} from './scoring/chartFacts';
export interface DeityClass {kind:'good'|'bad'|'neutral';label:string;note:string;}
export const deityClassSources={
 yu:'余胜唐《奇门遁甲开运实务》MD跨页045—046，印88—91页',
 fei:'费秉勋《奇门遁甲新述》MD PDF026、038，印17、29页',
 yanbo:'余书MD所收《烟波钓叟歌》全文，跨页009，印17页',
};
const records:Record<string,{kind:'good'|'bad';quote:string;source:string;usage:string}>={
 值符:{kind:'good',quote:'直符、太陰、六合、九地、九天為五吉神；直符為至吉之神',source:deityClassSources.yu+'；'+deityClassSources.fei,usage:'这里是八神直符，界面称值符，不是值符星。'},
 螣蛇:{kind:'bad',quote:'騰蛇、勾陳、朱雀為三凶神；为虚诈之神',source:deityClassSources.yu+'；'+deityClassSources.fei,usage:'螣蛇与书中腾蛇为该名的字形写法，不能据神名断现实灾祸。'},
 太阴:{kind:'good',quote:'五吉神；伏兵但向太陰位',source:deityClassSources.yu+'；'+deityClassSources.yanbo,usage:'用于庇佑、潜藏、避难等用途，不推成所有行动都顺利。'},
 六合:{kind:'good',quote:'五吉神；若逢六合利逃形',source:deityClassSources.yu+'；'+deityClassSources.yanbo,usage:'书中列婚姻、交易、调解、避害等用途。'},
 九地:{kind:'good',quote:'五吉神；利守不利攻；半凶半吉之神；春夏則生，秋冬則凶',source:deityClassSources.yu+'；'+deityClassSources.yanbo,usage:'余书印88页列入五吉神，印90页又说明半凶半吉、畏冲制忌入墓及季节条件；本次行动按利守不利攻读，不能只凭吉神名目判断。'},
 九天:{kind:'good',quote:'五吉神；利攻不利守；九天之上好揚兵',source:deityClassSources.yu+'；'+deityClassSources.yanbo,usage:'余书印91页明列利攻不利守，本次主动或守待分开读。'},
 白虎:{kind:'bad',quote:'勾陈（下有白虎）……为凶恶刚猛之神',source:deityClassSources.fei,usage:'按费书明确列出的八神同位成员说明白虎；不把勾陈的全部词义替换成白虎，也不与十二天将白虎混用。'},
 玄武:{kind:'bad',quote:'朱雀（下有玄武）……为奸谗小盗之神',source:deityClassSources.fei,usage:'按费书明确列出的八神同位成员说明玄武；不把朱雀的全部词义替换成玄武，也不与十二天将玄武混用。'},
};
export function deityClassification(name:string,actor?:ActionRole,monthBranch?:string,protectedByWonderDoor=false):DeityClass|null{
 const record=records[name];if(!record)return null;
 const source=`${record.source}。原文：${record.quote}。${record.usage}`;
 if(protectedByWonderDoor&&['螣蛇','白虎','玄武'].includes(name))return {kind:'neutral',label:'制化无妨',note:`本宫天盘主干见乙丙丁之一，且逢开休生之一，按费书印29页凶神得奇得门的制化条件，此项不直接判凶；其他同宫刑、墓、门迫仍保留。${source}。制化句已对照知识库原图PDF038：螣蛇得奇得门则无妨；勾陈（下有白虎）得奇门则无忌；朱雀（下有玄武）得奇门则无妨。`};
 if(name==='九地'&&monthBranch&&'申酉戌亥子丑'.includes(monthBranch))return {kind:'bad',label:'秋冬不宜',note:`当前${monthBranch}月，依余书九地段“秋冬则凶”列为限制。九地基础名目仍列五吉神，利守不利攻的用途与当前季节限制分别保留。${source}`};
 if(actor&&actor!=='unknown'&&(name==='九地'||name==='九天')){
  const supported=name==='九地'?actor==='master':actor==='client';
  return {kind:supported?'good':'bad',label:supported?(actor==='master'?'利守待':'利主动'):(actor==='master'?'守待不宜':'主动不宜'),note:`${name}的基础名目列为吉神；本次按${actor==='master'?'守待主方':'主动客方'}读取其具体用途。${source}`};
 }
 return {kind:record.kind,label:record.kind==='good'?'吉神':'凶神',note:source};
}

export function deityHasWonderDoor(p?:{heaven?:string;currentDoor?:string}){return !!p&&['乙','丙','丁'].includes(p.heaven||'')&&['开门','休门','生门'].includes(p.currentDoor||'');}
