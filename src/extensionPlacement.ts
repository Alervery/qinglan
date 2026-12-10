import {branchCells,monthGeneralCells,extensionTemplates} from './extensionRings';
const mod=(n:number)=>(n%12+12)%12;
const index=(b:string)=>{const n=branchCells.indexOf(b);if(n<0)throw new Error('无效地支');return n;};
export const branchLocations=branchCells.map((branch,i)=>({branch,direction:['南','西南','西南','西','西北','西北','北','东北','东北','东','东南','东南'][i],palace:['离九宫','坤二宫','坤二宫','兑七宫','乾六宫','乾六宫','坎一宫','艮八宫','艮八宫','震三宫','巽四宫','巽四宫'][i]}));
// 《奇门法窍》卷六：月建加用时，建从加临处起，顺布十二建除。
export function placeJianchu(monthBranch:string,hourBranch:string){
 index(monthBranch);const start=index(hourBranch);
 return branchCells.map((_,i)=>extensionTemplates[2].cells[mod(i-start)]);
}
export const nobleTable:Record<string,readonly [string,string]>={甲:['丑','未'],戊:['丑','未'],庚:['丑','未'],乙:['子','申'],己:['子','申'],丙:['亥','酉'],丁:['亥','酉'],壬:['巳','卯'],癸:['巳','卯'],辛:['午','寅']};
export function placeHeavenGenerals(general:string,hourBranch:string,dayStem:string){
 const pair=nobleTable[dayStem];const origin=monthGeneralCells.indexOf(general);if(!pair||origin<0)throw new Error('无效日干或月将');
 const dawn='辰巳午未申酉'.includes(hourBranch);const noble=pair[dawn?0:1];
 const start=mod(index(hourBranch)+index(noble)-origin);
 const forward='亥子丑寅卯辰'.includes(branchCells[start]);
 const cells=branchCells.map((_,i)=>extensionTemplates[3].cells[mod((i-start)*(forward?1:-1))]);
 return {cells,noble,landing:branchCells[start],dawn,forward};
}
