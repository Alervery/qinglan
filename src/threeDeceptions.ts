import type {ChartPalace} from './domain';
export const deceptionGods:Record<string,string>={真诈:'太阴',休诈:'六合',重诈:'九地'};
export function threeDeception(p:Partial<ChartPalace>,name:string){
 const god=deceptionGods[name];if(!god)throw new Error('未知三诈名称');
 const mainWonder=!!p.heaven&&['乙','丙','丁'].includes(p.heaven);
 const residentWonder=!!p.residentStem&&['乙','丙','丁'].includes(p.residentStem);
 const goodDoor=!!p.currentDoor&&['开门','休门','生门'].includes(p.currentDoor);
 const deityMatches=p.deity===god;
 return {name,god,mainWonder,residentWonder,goodDoor,deityMatches,matched:p.id!==5&&mainWonder&&goodDoor&&deityMatches,residentReference:p.id!==5&&residentWonder&&goodDoor&&deityMatches};
}
