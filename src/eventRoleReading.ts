import type {ActionRole} from './scoring/chartFacts';
export interface EventRoleJudgment {kind:'good'|'bad'|'neutral';label:string;description:string;source:string;}
const source='费秉勋《奇门遁甲新述》MD PDF041、042、047—049，印32—33、38—40页；具体主客段优先于不分角色的格名说明。';
export function eventRoleJudgment(name:string,pair:string,door:string,actor:ActionRole):EventRoleJudgment|undefined{
 const known=['星伏吟','门伏吟'].includes(name)||(['乙辛','丁癸'].includes(pair)&&['青龙逃走','朱雀投江'].includes(name))||pair==='庚丙'&&name==='白入荧'||pair==='丙庚'&&name==='荧入白'||pair==='辛乙'&&name==='白虎猖狂'||pair==='癸丁'&&name==='螣蛇夭矫';
 if(!known)return;
 const result=(kind:EventRoleJudgment['kind'],label:string,description:string)=>({kind,label,description,source});
 if(actor==='unknown')return result('neutral','缺行动方式','尚未说明本次主动推进还是等待回应，不能替你选主客。');
 const host=actor==='master';
 if(name==='星伏吟'||name==='门伏吟')return host?result('good','利守待','宜静守蓄势，待机而动；逢刑、墓、门迫时仍受制。'):result('bad','主动受阻','事情停滞、反复；宜静守待机，后动可用。');
 if(['乙辛','丁癸'].includes(pair)&&['青龙逃走','朱雀投江'].includes(name))return host?result('neutral','守待无害','守待无害，宜后动；强行出击则不利。'):result('bad','不利主动','进取易受阻，宜退守后应；静待时可免此害。');
 if(pair==='庚丙')return host?result('bad','不利主方','守成易有耗损，财务宜谨慎。'):result('good','利客方','利进取、谋利；逢刑墓、门迫时助力受限。');
 if(pair==='丙庚')return host?result('good','利主方','利退守，宜等待局势转变；逢刑墓、门迫时受制。'):result('bad','不利主动','宜退避，不宜强行推进。');
 if(pair==='辛乙'&&door==='休门')return result('neutral','休门制化','休门水生乙、泄辛，可缓和冲突，主客有和局之象。');
 if(pair==='辛乙')return host?result('bad','不利主方',`守方不利${['开门','惊门'].includes(door)?'，本宫逢'+door+'另有加重条件':''}。`):result('good','利客方','利进取；逢开、惊冲突更烈，遇刑墓、门迫时受制。');
 return host?result('bad','不利主方','守方不利，宜审势调整。'):result('good','利客方','利进取；同宫刑墓、门迫会削弱助力。');
}
export function eventRoleReading(name:string,pair:string,door:string,actor:ActionRole){return eventRoleJudgment(name,pair,door,actor)?.description;}
