import type {Chart,ChartPalace} from '../domain';
import {yuFlyingStarsForChart} from '../yuThreeCombinations';
import {mdEventGroups,evaluateMDBranch} from '../mdEventRules';
import type {BalancedOptions} from './balanced';
import type {ComponentId} from './model';
export function chartScoringOptions(chart:Chart,palace:ChartPalace){
 const stars=yuFlyingStarsForChart(chart).stars,five=Number(Object.keys(stars).find(id=>stars[Number(id)]===5));
 const context={xun:chart.xun,xunStem:chart.xunStem,pillars:chart.pillars,earthXunPalace:chart.palaces.find(p=>p.earth===chart.xunStem)?.id};
 const fields:Record<string,Exclude<ComponentId,'stems'>>={heaven:'sky',earth:'earth',door:'door',deity:'deity',star:'star'};
 const formationEvidence=mdEventGroups.filter(g=>g.id.startsWith('yu-nine:')).flatMap(g=>g.branches.filter(b=>evaluateMDBranch(b,palace,context).status==='matched').map(b=>({id:b.id,name:g.name,dependencies:Object.keys(fields).filter(k=>k in b).map(k=>fields[k])})));
 return {chart,fivePalace:Number.isFinite(five)?five:null,formationEvidence};
}
