import type {Chart} from './domain';
export function threeWonderLocations(chart:Chart,plate:'heaven'|'earth'){
 return chart.palaces.flatMap(p=>{
  const entries=plate==='earth'?[{stem:p.earth,resident:false}]:p.id===5?[]:[{stem:p.heaven,resident:false},{stem:p.residentStem||'',resident:true}];
  return entries.filter(e=>['乙','丙','丁'].includes(e.stem)).map(e=>({...e,palace:p.name,direction:p.direction,id:p.id}));
 });
}
