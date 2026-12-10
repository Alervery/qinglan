import type {Chart} from '../domain';
import type {UprightTarget,UprightTargetKind} from './upright/model';

const headings:Record<number,number>={1:0,8:45,3:90,4:135,9:180,2:225,7:270,6:315};
/** The view consumes actual analysis targets; it does not select or score them. */
export interface UprightObservation {palaceId:number;name:string;branch?:string;}
export interface UprightGradeObservation {palaceId:number;grade?:string|null;}
/** These are existing displayed grades, not a new threshold over scores. */
export function isExtremeUprightGrade(grade?:string|null){return grade==='大凶'||grade==='极差';}
export function uprightTargets(chart:Chart,source:'ai'|'local',best:readonly number[],focus:readonly UprightObservation[],options:{favorable?:readonly UprightObservation[];danger?:readonly UprightGradeObservation[]}={}):UprightTarget[]{
 const items=new Map<string,{palaceId:number;heading:number;branch?:string;kinds:Set<UprightTargetKind>;focus:Set<string>;favorable:Set<string>;danger:Set<string>}>();
 const add=(palaceId:number,kind:UprightTargetKind,name?:string,branch?:string)=>{
  if(headings[palaceId]===undefined)return;
  const index=branch&&branch.length===1?'子丑寅卯辰巳午未申酉戌亥'.indexOf(branch):-1;
  if(branch&&(index<0||!chart.palaces.find(p=>p.id===palaceId)?.branches.includes(branch)))return;
  const heading=index>=0?index*30:headings[palaceId],key=palaceId+'-'+(branch?branch+'-':'')+heading;
  let item=items.get(key);if(!item){item={palaceId,heading,branch,kinds:new Set(),focus:new Set(),favorable:new Set(),danger:new Set()};items.set(key,item);}item.kinds.add(kind);if(name&&kind!=='best')item[kind].add(name);
 };
 for(const palaceId of best)add(palaceId,'best');
 for(const item of focus)add(item.palaceId,'focus',item.name,item.branch);
 // Ordinary favorable items remain blue reading/compass marks, not directions
 // to pursue. Both analysis sources use only best/focus and existing warnings.
 for(const item of options.danger||[])if(isExtremeUprightGrade(item.grade))add(item.palaceId,'danger',item.grade!);
 const order:UprightTargetKind[]=['danger','best','focus','favorable'];
 return [...items].map(([key,item])=>{const kinds=order.filter(kind=>item.kinds.has(kind)),kind=kinds[0],direction=chart.palaces.find(p=>p.id===item.palaceId)?.direction||'',label=kind==='danger'?direction:item.focus.size?[...item.focus].join('／'):direction;
  return {id:source+'-'+key,palaceId:item.palaceId,heading:item.heading,halfWidth:item.branch?15:22.5,kind,kinds,names:[...item.focus,...item.favorable,...item.danger],label:label+(source==='ai'?'（AI）':'')};});
}
