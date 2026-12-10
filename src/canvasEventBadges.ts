import type {Chart,RuleResult} from './domain';
import {mdEventGroups} from './mdEventRules';
import {displayEventAuspice,type AuspiceKind} from './auspiceEffects';
import {fiveNotMeet} from './fiveNotMeet';
import {hourTomb} from './lifeStages';
import type {ActionRole} from './scoring/chartFacts';
import {eventRoleJudgment} from './eventRoleReading';

export interface CanvasEventBadge {palace:number;name:string;term:string;results:RuleResult[];lightName:string;kind:AuspiceKind|null;detail:string;roleLabel?:string}
// These already have dedicated little labels on their owning layer.
const dedicated=new Set(['天遁','地遁','人遁','真诈','休诈','重诈','玉女守门','星伏吟','星反吟','门伏吟','门反吟','门迫','宫制门','天盘癸天网','三奇入墓']);
const familyById=new Map(mdEventGroups.map(g=>[g.id,g.family]));
const valueLabel=(value:string)=>({matched:'成立',not_matched:'未成立',unknown:'缺输入',not_applicable:'本宫不适用',unsupported:'未接入',true:'是',false:'否'} as Record<string,string>)[value]||value;
export function canvasEventBadges(chart:Chart,bindings=new Set(['star','door','heaven']),actor:ActionRole='client'):CanvasEventBadge[]{
 const output:CanvasEventBadge[]=[];
 for(const p of chart.palaces.filter(p=>p.id!==5)){
  const groups=new Map<string,RuleResult[]>();
  const rows=p.results.filter(r=>r.status==='matched');
  if(p.horse)rows.push({ruleId:'marker:horse',name:'驿马',status:'matched',palaceId:p.id,conditions:[{input:'本宫驿马',value:p.branches.join('、'),reason:'沿用本盘已经计算的驿马落支，不另造一套排法。'}]});
  for(const r of rows){
   const family=familyById.get(r.ruleId)||r.name.replace(/〔[^〕]*〕/g,'');
   const owner=['星伏吟','星反吟'].includes(family)?'star':['门伏吟','门反吟','门迫','宫制门','玉女守门'].includes(family)?'door':'heaven';
   if(dedicated.has(family)&&bindings.has(owner)&&p.results.some(v=>v.name===family&&v.status==='matched'))continue;
   const rows=groups.get(family)||[];rows.push(r);groups.set(family,rows);
  }
  for(const [name,results] of groups){
   const classified=results.map(r=>({r,kind:displayEventAuspice(r.name,chart,p.id,actor)}));
   const representative=classified.find(v=>v.kind==='good')||classified.find(v=>v.kind==='bad')||classified[0];
   const detail=results.map(r=>r.name+'：'+r.conditions.filter(c=>!['未成立','not_matched'].includes(c.value)).map(c=>`${c.input}：${valueLabel(c.value)}；${c.reason}`).join('。')).join('\n');
   const role=eventRoleJudgment(name,p.heaven+p.earth,p.currentDoor,actor);
   output.push({palace:p.id,name,term:results[0].name,results,lightName:representative.r.name,kind:representative.kind,detail:role?role.description+'\n'+detail:detail,roleLabel:role?.label});
  }
 }
 return output;
}
export function canvasTimeEvents(chart:Chart){
 const events:{name:string;detail:string}[]=[];
 if(chart.pillars[2]&&chart.pillars[3]){
  if(fiveNotMeet(chart.pillars[2][0],chart.pillars[3][0]).matched)events.push({name:'五不遇时',detail:'当前时干克日干，且同阴阳。此为时间条件，不指派到某一宫。'});
  if(hourTomb(chart.pillars[3]).matched)events.push({name:'时干入墓',detail:'当前时柱'+chart.pillars[3]+'符合所选墓支表。此为时柱条件，与三奇落宫入墓分开。'});
 }
 return events;
}
