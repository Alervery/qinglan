import type {Chart,ChartPalace} from '../domain';
import {yuFlyingStarsForChart} from '../yuThreeCombinations';
import {mdEventGroups,evaluateMDBranch} from '../mdEventRules';
import type {ComponentId} from './model';

const fields:Record<string,Exclude<ComponentId,'stems'>>={heaven:'sky',earth:'earth',door:'door',deity:'deity',star:'star'};
const formations=mdEventGroups.filter(group=>group.id.startsWith('yu-nine:')).flatMap(group=>
 group.branches.map(branch=>({branch,evidence:{id:branch.id,name:group.name,dependencies:Object.keys(fields).filter(k=>k in branch).map(k=>fields[k])}}))
);
function contextFor(chart:Chart){
 const stars=yuFlyingStarsForChart(chart).stars;
 const five=Number(Object.keys(stars).find(id=>stars[Number(id)]===5));
 const context={xun:chart.xun,xunStem:chart.xunStem,pillars:chart.pillars,earthXunPalace:chart.palaces.find(p=>p.earth===chart.xunStem)?.id};
 const get=(palace:ChartPalace)=>{
  const formationEvidence=formations.filter(({branch})=>evaluateMDBranch(branch,palace,context).status==='matched').map(item=>item.evidence);
  return {chart,fivePalace:Number.isFinite(five)?five:null,formationEvidence};
 };
 const saved=new Map<ChartPalace,ReturnType<typeof get>>();
 return (palace:ChartPalace)=>{
  const known=saved.get(palace);if(known)return known;
  const value=get(palace);saved.set(palace,value);return value;
 };
}
const contexts=new WeakMap<Chart,ReturnType<typeof contextFor>>();
export function chartScoringOptions(chart:Chart,palace:ChartPalace){
 let read=contexts.get(chart);
 if(!read){read=contextFor(chart);contexts.set(chart,read);}
 return read(palace);
}
