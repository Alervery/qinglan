import type {ChartPalace} from './domain';
import {threeDeception} from './threeDeceptions';
export function trueDeception(p:Partial<ChartPalace>){
 const v=threeDeception(p,'真诈');return {...v,taiyin:v.deityMatches};
}
