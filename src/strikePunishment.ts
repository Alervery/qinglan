import type {Chart} from './domain';
export const strikeTable:Record<string,{jia:string;palace:number;relation:string}>={
 戊:{jia:'甲子',palace:3,relation:'子刑卯'},己:{jia:'甲戌',palace:2,relation:'戌刑未'},
 庚:{jia:'甲申',palace:8,relation:'申刑寅'},辛:{jia:'甲午',palace:9,relation:'午刑午'},
 壬:{jia:'甲辰',palace:4,relation:'辰刑辰'},癸:{jia:'甲寅',palace:4,relation:'寅刑巳'},
};
export function strikeHits(chart:Chart){return chart.palaces.flatMap(p=>p.id===5?[]:
 ([{stem:p.heaven,resident:false},{stem:p.residentStem||'',resident:true}]).flatMap(item=>{
  const rule=strikeTable[item.stem];return rule?.palace===p.id?[{...item,...rule,name:p.name,direction:p.direction}]:[];
 }));}
