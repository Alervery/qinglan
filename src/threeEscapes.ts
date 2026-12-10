import type {ChartPalace} from './domain';
export const escapeSpecs = [
 {name:'天遁',kind:'sky-escape',heaven:'丙',door:'生门',earth:'丁',deity:''},
 {name:'地遁',kind:'earth-escape',heaven:'乙',door:'开门',earth:'己',deity:''},
 {name:'人遁',kind:'human-escape',heaven:'丁',door:'休门',earth:'',deity:'太阴'},
] as const;
export function threeEscape(p:Partial<ChartPalace>,name:string){
 const spec=escapeSpecs.find(s=>s.name===name);if(!spec)throw new Error('未知三遁名称');
 const conditions=[
  {input:`天盘主干${spec.heaven}`,value:String(p.heaven===spec.heaven),reason:`当前${p.heaven||'缺输入'}；寄干不替代主干`},
  {input:`同宫${spec.door}`,value:String(p.currentDoor===spec.door),reason:`当前${p.currentDoor||'缺输入'}`},
  {input:spec.earth?`同宫地盘${spec.earth}`:`同宫八神${spec.deity}`,value:String(spec.earth?p.earth===spec.earth:p.deity===spec.deity),reason:`当前${(spec.earth?p.earth:p.deity)||'缺输入'}；上下盘与神系不得替换`},
 ];
 const complete=!!(p.heaven&&p.currentDoor&&(spec.earth?p.earth:p.deity));
 return {name,spec,conditions,complete,matched:p.id!==5&&complete&&conditions.every(c=>c.value==='true')};
}
