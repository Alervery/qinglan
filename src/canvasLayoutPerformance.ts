/** Candidate membership is collected once after emoji decoration. Only DOM
 * membership is reused: ink boxes, matrices and visible centers remain live. */
interface Candidate {el:SVGGraphicsElement;ringId:string;}
interface CandidateList {all:Candidate[];byRing:Map<string,SVGGraphicsElement[]>;}
export interface CanvasLayoutGraphics {world:SVGGElement;round:CandidateList;square:CandidateList;}
function list():CandidateList{return {all:[],byRing:new Map()};}
function add(target:CandidateList,el:SVGGraphicsElement,ringId:string){
 target.all.push({el,ringId});const group=target.byRing.get(ringId);if(group)group.push(el);else target.byRing.set(ringId,[el]);
}
export function collectCanvasLayoutGraphics(world:SVGGElement):CanvasLayoutGraphics{
 const round=list(),square=list();
 for(const el of world.querySelectorAll<SVGGraphicsElement>('text,g > rect')){
  const ring=el.closest('[data-ring-id]');if(!ring)continue;
  const ringId=ring.getAttribute('data-ring-id')!;
  if(!el.closest('defs,[data-search-highlights]'))add(round,el,ringId);
  if(ring.getAttribute('data-ring-name')!=='四季'&&!el.closest('defs,mask'))add(square,el,ringId);
 }
 return {world,round,square};
}
export function selectCanvasLayoutGraphics(world:SVGGElement,shape:'round'|'square',skip:ReadonlySet<string>,prepared?:CanvasLayoutGraphics){
 const data=prepared?.world===world?prepared:collectCanvasLayoutGraphics(world),source=data[shape];
 const remaining=[...source.byRing.keys()].filter(id=>!skip.has(id));
 if(remaining.length===1)return source.byRing.get(remaining[0])!;
 if(!remaining.length)return [];
 // Preserve original document order for immediate whole-board fitting.
 return source.all.filter(item=>!skip.has(item.ringId)).map(item=>item.el);
}
