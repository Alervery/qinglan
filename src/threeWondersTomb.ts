import type {Chart} from './domain';
// Selected by the user: Dun Jia Yan Yi, Wang Zhang's quoted table.
export const tombTable:Record<string,{palace:number;branch:string}>={乙:{palace:2,branch:'未'},丙:{palace:6,branch:'戌'},丁:{palace:8,branch:'丑'}};
export function tombHits(chart:Chart){return chart.palaces.flatMap(p=>p.id===5?[]:
 [{stem:p.heaven,resident:false},{stem:p.residentStem||'',resident:true}].flatMap(item=>{
  const r=tombTable[item.stem];return r?.palace===p.id?[{...item,...r,name:p.name,direction:p.direction}]:[];
 }));}
