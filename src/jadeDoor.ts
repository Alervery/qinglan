import type {ChartPalace,Chart} from './domain';
export function jadeDoor(p:Partial<ChartPalace>,chiefDoor?:string,earthDingPalaceId?:number){
 const conditions=[{input:'本旬值使门',value:chiefDoor||'缺输入',reason:'领头八门身份，不是任意吉门、值符星或八神值符'},
 {input:'本宫实际门',value:p.currentDoor||'缺输入',reason:'只看值使门实际落宫'},
 {input:'同宫地盘丁',value:p.earth||'缺输入',reason:'地盘丁称玉女；不以天盘丁、丁时或寄干替代'}];
 const status=p.id===5?'not_applicable':!chiefDoor||!p.currentDoor||!p.earth?'unknown':p.currentDoor===chiefDoor&&earthDingPalaceId===5?'unknown':p.currentDoor===chiefDoor&&p.earth==='丁'?'matched':'not_matched';
 if(earthDingPalaceId===5)conditions.push({input:'地丁原中五',value:'寄宫取法尚不明确',reason:'地盘丁在中五宫，寄宫之丁能否按地盘丁取用，尚无明确依据'});
 return {status:status as 'matched'|'not_matched'|'unknown'|'not_applicable',conditions};
}
export function jadeDoorForChart(c:Chart){const id=c.palaces.find(p=>p.earth==='丁')?.id;return c.palaces.map(p=>({palace:p,...jadeDoor(p,c.chiefDoor,id)}));}
