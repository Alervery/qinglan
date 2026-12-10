import type {Chart} from './domain';
import {fiveNotMeet} from './fiveNotMeet';
import {hourTomb} from './lifeStages';
import {doorPalaceRelation} from './doorPalaceRelation';
import {strikeTable} from './strikePunishment';
import {tombTable} from './threeWondersTomb';

export interface ChartTermExample {title:string;matched:boolean;facts:string;steps:string[];conclusion:string;scope?:string;}
/** Reader explanations use the same evaluators/tables as the board, never scores. */
export function chartTermExamples(chart:Chart,name:string,palaceId?:number):ChartTermExample[]{
 const [day,hour]=[chart.pillars[2],chart.pillars[3]];
 if(name==='五不遇时'&&day&&hour){
  const r=fiveNotMeet(day[0],hour[0]);
  return [{title:'为什么本盘'+(r.matched?'属于':'不属于')+'五不遇时',matched:r.matched,facts:`本盘日柱是${day}，时柱是${hour}。`,steps:[
   `先取这一天和这个时辰的天干：日干是${r.dayStem}，属${r.dayPolarity}${r.dayElement}；时干是${r.hourStem}，属${r.hourPolarity}${r.hourElement}。`,
   `再看生克方向：${r.hourStem}${r.hourElement}${r.hourControlsDay?'克':'不克'}${r.dayStem}${r.dayElement}，所以“时干克日干”这一项${r.hourControlsDay?'满足':'不满足'}。`,
   `最后看阴阳：${r.dayStem}是${r.dayPolarity}干，${r.hourStem}是${r.hourPolarity}干，${r.samePolarity?'二者阴阳相同，这一项也满足':'二者阴阳不同，这一项不满足'}。`
  ],conclusion:r.matched?`时干克日干、阴阳相同，两项都满足。因此，本盘按这个判法视为五不遇时。`:`五不遇时需要“时干克日干”和“阴阳相同”同时满足。本盘${!r.hourControlsDay&&!r.samePolarity?'两项都不满足':!r.hourControlsDay?'不满足前一项':'不满足后一项'}，因此不视为五不遇时。`,scope:'这里比较的是日柱和时柱，不是罗盘上某一宫的天干。'}];
 }
 if(name==='时干入墓'&&hour){const r=hourTomb(hour);return [{title:'本盘时柱怎样判断入墓',matched:r.matched,facts:`本盘时柱是${hour}，时干${r.stem}，时支${r.branch}。`,steps:[`按本盘采用的十二长生表，${r.stem}的墓支是${r.tombBranch}。`,`把实际时支${r.branch}与墓支${r.tombBranch}比较，${r.matched?'二者相同':'二者不同'}。`],conclusion:`因此，这个时柱${r.matched?'成立':'不成立'}时干入墓。`,scope:'这项比较时柱本身的干与支，和三奇落宫入墓是两种判断。'}];}
 const palaces=chart.palaces.filter(p=>p.id!==5&&(palaceId===undefined||p.id===palaceId));
 if(['门迫','宫制门'].includes(name))return palaces.flatMap(p=>{
  const r=doorPalaceRelation(p);if(r.status!=='known')return [];
  const matched=name==='门迫'?r.doorControls:r.palaceControls;if(palaceId===undefined&&!matched)return [];
  return [{title:`${p.direction}${p.name}的${name}实例`,matched,facts:`本宫实际落${p.currentDoor}。`,steps:[`${p.currentDoor}自身属${r.doorElement}，${p.name}宫固定属${r.palaceElement}。`,`比较这两种五行，本宫是${r.relation}。`,name==='门迫'?'本盘把门克宫称为门迫，检查的是门能否克所在宫。':'本盘把宫克门称为宫制门，检查的是宫能否克本局的门。'],conclusion:`本宫${r.relation}，因此${matched?'成立':'不成立'}${name}。`}];
 });
 if(['六仪击刑','三奇入墓'].includes(name))return palaces.flatMap(p=>[{stem:p.heaven,resident:false},{stem:p.residentStem||'',resident:true}].flatMap(item=>{
  const strike=name==='六仪击刑'?strikeTable[item.stem]:undefined,tomb=name==='三奇入墓'?tombTable[item.stem]:undefined,rule=strike||tomb;if(!rule)return [];
  const matched=p.id===rule.palace;if(palaceId===undefined&&!matched)return [];
  const destination=chart.palaces.find(q=>q.id===rule.palace)!;
  return [{title:`${p.direction}${p.name}的${item.resident?'寄干':'天盘主干'}实例`,matched,facts:`本盘${item.resident?'寄干':'天盘主干'}${item.stem}实际落在${p.name}。`,steps:[strike?`${item.stem}承载${strike.jia}。按本盘的六仪击刑表，${strike.relation}，对应的击刑落宫是${destination.name}。`:`按本盘采用的墓表，${item.stem}的墓支为${tomb!.branch}，对应${destination.name}。`,`实际落宫是${p.name}，与表中${destination.name}${matched?'一致':'不一致'}。`],conclusion:`因此，这个${item.resident?'寄干':'天盘主干'}${matched?'成立':'不成立'}${name}。`,scope:'主干与寄干分别判断，不把同宫所有天干一概算作成立。'}];
 }));
 // Other recognized events can explain their existing, fully readable proof.
 // Do not turn rule IDs, JSON, missing checks or developer notes into prose.
 const labels:Record<string,string>={true:'满足',matched:'满足'};
 return palaces.flatMap(p=>p.results.filter(r=>r.status==='matched'&&r.name.replace(/〔[^〕]*〕/g,'')===name).flatMap(r=>{
  if(!r.conditions.length)return [];
  const steps=r.conditions.map(c=>{
   const value=labels[c.value]||c.value,text=[c.input,value,c.reason].join('');
   if(!c.reason||/[A-Za-z{}\[\]]|待核|实体|程序|校验|哈希|评分|计分|版本|检测器|本位模式/.test(text)||['false','not_matched','unknown','缺输入'].includes(c.value))return null;
   return `${c.input}：实际为${value}。${c.reason.replace(/[。；]+$/,'')}。`;
  });
  if(steps.some(step=>!step))return [];
  return [{title:`${p.direction}${p.name}的${name}实例`,matched:true,facts:`本宫天盘主干${p.heaven}、地盘干${p.earth}，${p.currentStar}、${p.currentDoor}、${p.deity}同宫。`,steps:steps as string[],conclusion:`本盘具备以上识别条件，因此在${p.name}显示“${name}”标记。`}];
 }));
}
