import type {Chart} from './domain';
import {ring} from './knowledge';
export function deityRelativePosition(chart:Chart,palaceId:number){
 const anchor=chart.palaces.find(p=>p.deity==='值符');
 if(!anchor||!ring.includes(palaceId))return null;
 const offset=(((ring.indexOf(palaceId)-ring.indexOf(anchor.id))*(chart.yang?1:-1))%8+8)%8;
 return {offset,label:['基准0','前1','前2','前3','前／后4','后3','后2','后1'][offset],anchor:anchor.name};
}
