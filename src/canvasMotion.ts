/** Boundary-driven SVG motion. Layout and chart calculation run once; the
 * browser interpolates transform/opacity without a React or timer frame loop. */
import {cloneDisplayedCanvas,createCanvasMotionProxy,displayedCanvasNode,registerNativeCanvasActor} from './canvasMotionProxy';
import {canvasMotionTextFacing,restoreFacingCloneLetters,type CanvasMotionTextFacing,type MotionTextActor} from './canvasMotionTextFacing';
import {suspendCanvasBackdrops} from './canvasCompositing';
export type MotionPoint={x:number;y:number};
export type CanvasMotionStyle='rings'|'tokens';
export function validateMotionStyle(value:unknown):CanvasMotionStyle{return value==='tokens'?'tokens':'rings';}
export type MotionRecord={key:string;ring:string;x:number;y:number;visible:boolean;actor?:string;panel?:boolean};
export function motionDelta(before:MotionPoint,after:MotionPoint){return {x:before.x-after.x,y:before.y-after.y};}
/** Only rotate when EVERY member proves the same permutation. Earth stems,
 * center transfers, reversals and a changed member set must never fake a turn. */
export function cyclicTurn(before:string[],after:string[]){
 if(before.length!==after.length||!before.length||new Set(before).size!==before.length)return null;
 const shift=before.indexOf(after[0]);if(shift<0||!after.every((cell,i)=>cell===before[(i+shift)%before.length]))return null;
 return (shift>before.length/2?shift-before.length:shift)*360/before.length;
}
export function continuedTurn(shift:number,current=0){const total=shift+current,angle=((total+180)%360+360)%360-180;return angle===-180&&total>0?180:angle;}
/** Ignore attached resident labels, and allow empty branch slots only when
 * exactly one cyclic shift explains the complete primary-member sequence. */
export function trackTurn(before:string[],after:string[]){
 const a=before.map(c=>c.split('\n')[0]),b=after.map(c=>c.split('\n')[0]);
 if(a.length!==b.length||!a.length||!a.some(Boolean))return null;
 const shifts=a.flatMap((_,shift)=>b.every((c,i)=>c===a[(i+shift)%a.length])?[shift]:[]);
 if(shifts.length!==1)return null;
 const shift=shifts[0];return (shift>a.length/2?shift-a.length:shift)*360/a.length;
}
export type MotionTrack={shape:'circle'|'octagon'|'square';origin?:MotionPoint;inner?:number;outer?:number;pixelScale?:number};
/** Test the entire segment sweep, including the label footprint. Checking only
 * sampled vertices can miss a chord cutting the corner of the middle card. */
export function routeAvoidsBox(points:MotionPoint[],box:{left:number;right:number;top:number;bottom:number},half:MotionPoint,offset:MotionPoint={x:0,y:0}){
 const lo={x:box.left-half.x-offset.x,y:box.top-half.y-offset.y},hi={x:box.right+half.x-offset.x,y:box.bottom+half.y-offset.y};
 for(let i=1;i<points.length;i++){
  let enter=0,leave=1;
  for(const axis of ['x','y'] as const){const delta=points[i][axis]-points[i-1][axis],start=points[i-1][axis];
   if(Math.abs(delta)<1e-9){if(start<=lo[axis]||start>=hi[axis]){enter=2;break;}}
   else {const a=(lo[axis]-start)/delta,b=(hi[axis]-start)/delta;enter=Math.max(enter,Math.min(a,b));leave=Math.min(leave,Math.max(a,b));}
  }
  if(enter<leave)return false;
 }
 return true;
}
/** Sample a bounded orbit, never the chord between two palaces. The square
 * norm traces the outside eight cards, with the ring's own row as its origin.
 * Five-degree segments bound arc/chord error without a JS animation loop. */
export function trackRoute(start:MotionPoint,end:MotionPoint,track:MotionTrack,turn:number):MotionPoint[]{
 const origin=track.origin||{x:0,y:0},a={x:start.x-origin.x,y:start.y-origin.y},b={x:end.x-origin.x,y:end.y-origin.y};
 const angle=Math.atan2(a.x,-a.y),target=Math.atan2(b.x,-b.y);
 let sweep=((target-angle+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
 if(Math.abs(Math.abs(sweep)-Math.PI)<1e-6&&turn)sweep=turn>0?-Math.PI:Math.PI;
 const factor=(v:number)=>track.shape==='square'?1/Math.max(Math.abs(Math.sin(v)),Math.abs(Math.cos(v))):track.shape==='octagon'?Math.cos(Math.PI/8)/Math.cos(v-Math.round(v/(Math.PI/4))*Math.PI/4):1;
 const r0=Math.hypot(a.x,a.y)/factor(angle),r1=Math.hypot(b.x,b.y)/factor(target);
 // Bound chord sag in screen pixels, including the 125% reading view.
 const pixels=Math.max(r0,r1)*(track.pixelScale??0),maxAngle=track.shape==='circle'&&pixels>.15?Math.min(Math.PI/90,2*Math.acos(1-.15/pixels)):Math.PI/90;
 const steps=Math.max(2,Math.ceil(Math.abs(sweep)/maxAngle)),points:MotionPoint[]=[];
 const times=Array.from({length:steps+1},(_,i)=>i/steps);
 // Linear interpolation must stop at each polygon corner. Otherwise the
 // browser takes a chord across the turn and cuts into the neighbouring ring.
 if(sweep&&track.shape!=='circle'){
  const period=track.shape==='octagon'?Math.PI/4:Math.PI/2,corner=period/2;
  for(let k=-8;k<=8;k++){const t=(corner+k*period-angle)/sweep;if(t>0&&t<1)times.push(t);}
 }
 times.sort((a,b)=>a-b);
 for(const t of times){const v=angle+sweep*t,r=(r0+(r1-r0)*t)*factor(v);points.push({x:origin.x+Math.sin(v)*r,y:origin.y-Math.cos(v)*r});}
 points[0]=start;points[points.length-1]=end;return points;
}
/** Background throttling and one delayed frame cannot classify a device. */
export function motionFrameHealth(frames:number[]){
 const valid=frames.filter(ms=>Number.isFinite(ms)&&ms>=4&&ms<250).sort((a,b)=>a-b);
 const p75=valid[Math.floor(valid.length*.75)]||0,p95=valid[Math.floor(valid.length*.95)]||0;
 return {samples:valid.length,p95ms:+p95.toFixed(1),discarded:frames.length-valid.length,slow:valid.length>=12&&p75>35};
}
export function planCanvasMotion(before:MotionRecord[],after:MotionRecord[]){
 const old=new Map(before.map(item=>[item.key,item])),next=new Set(after.map(item=>item.key));
 return {
  updates:after.flatMap(item=>{const from=old.get(item.key);if(!item.visible&&!from?.visible)return [];const delta=from?motionDelta(from,item):null;return !delta||Math.hypot(delta.x,delta.y)>.5?[{item,delta}]:[];}),
  exits:before.filter(item=>item.visible&&!next.has(item.key)),
 };
}
const ns='http://www.w3.org/2000/svg';
function motionSignal(world:SVGGElement,type:'start'|'settled'|'ready'){if(typeof world.dispatchEvent==='function')world.dispatchEvent(new CustomEvent('qinglan-motion-'+type,{bubbles:true}));}
const duration=760,easing='cubic-bezier(.22,.72,.18,1)',budget=180;
const ignored=/^data-(?:square-|label-(?!kind)|cell-|canvas-(?:plain-text|decoration-label|emoji-image)|compass-facing-|motion-text-|reading-|emphasis|geng-)/;
export type MotionSnapshot=MotionRecord&{el:SVGGraphicsElement;matrix:DOMMatrix;parentMatrix:DOMMatrix;clone?:SVGGraphicsElement};
type Snapshot=MotionSnapshot;
const domMatrix=(m:DOMMatrix)=>new DOMMatrix([m.a,m.b,m.c,m.d,m.e,m.f]);
function displayedMatrix(el:SVGGraphicsElement,inverse:DOMMatrix,screenInverse:DOMMatrix){
 const visible=displayedCanvasNode(el),raw=visible===el?el.getCTM():visible.getScreenCTM();
 return raw?(visible===el?inverse:screenInverse).multiply(domMatrix(raw)):null;
}
function semantic(el:Element){return [...el.attributes].filter(a=>a.name.startsWith('data-')&&!ignored.test(a.name)).map(a=>a.name+'='+a.value).sort().join(';');}
function textIdentity(el:SVGGraphicsElement){
 if(el.tagName.toLowerCase()==='image')return el.getAttribute('data-term-name')||el.getAttribute('data-canvas-emoji-image')||'';
 const texts=el.tagName.toLowerCase()==='text'?[el]:[...el.querySelectorAll('text')];
 return texts.map(t=>t.getAttribute('data-canvas-plain-text')||[...t.childNodes].filter(n=>n.nodeName.toLowerCase()!=='title').map(n=>n.textContent).join('')).join('|');
}
function collect(world:SVGGElement,groupTokens=false,panels=false):Snapshot[]{
 const wm=world.getCTM(),screen=world.getScreenCTM(),svg=world.ownerSVGElement;if(!wm||!screen||!svg)return [];
 const inv=domMatrix(wm).inverse(),screenInv=domMatrix(screen).inverse(),viewport=svg.getBoundingClientRect(),seen=new Set<Element>(),counts=new Map<string,number>(),result:Snapshot[]=[];
 for(const ring of world.querySelectorAll<SVGGElement>('[data-ring-state="dynamic"]')){
  for(const leaf of ring.querySelectorAll<SVGGraphicsElement>('text,image[data-canvas-emoji-image]')){
   if(leaf.closest('defs,mask,[data-ui]'))continue;
   const parent=leaf.parentElement!;
   const token=groupTokens?leaf.closest<SVGGElement>('[data-motion-token]'):null;
   const event=groupTokens?leaf.closest<SVGGElement>('[data-motion-event]'):null;
   const el=(token||event||([...parent.children].some(c=>c.tagName.toLowerCase()==='rect')?parent:leaf)) as SVGGraphicsElement;
   if(seen.has(el))continue;seen.add(el);
   const matrix=displayedMatrix(el,inv,screenInv),parentMatrix=displayedMatrix(el.parentElement as unknown as SVGGraphicsElement,inv,screenInv);if(!matrix||!parentMatrix)continue;
   const box=displayedCanvasNode(el).getBoundingClientRect();if(!box.width||!box.height)continue;
   const primary=token?.querySelector('[data-label-primary]');const anchor=primary?displayedCanvasNode(primary).getBoundingClientRect():box;
   const cell=el.closest('[data-canvas-cell]');
   // A glyph's ink center moves when its font, resident stem or badge changes.
   // Route the semantic cell anchor instead, including an interrupted transform.
   const ax=Number(cell?.getAttribute('data-cell-center-x')),ay=Number(cell?.getAttribute('data-cell-center-y'));
   const center=token&&cell?.hasAttribute('data-cell-center-x')&&cell.hasAttribute('data-cell-center-y')&&!svg.hasAttribute('data-square-mode')&&Number.isFinite(ax+ay)
    ?new DOMPoint(ax,ay).matrixTransform(matrix)
    :new DOMPoint(anchor.x+anchor.width/2,anchor.y+anchor.height/2).matrixTransform(screenInv);
   const visible=box.right>viewport.left&&box.left<viewport.right&&box.bottom>viewport.top&&box.top<viewport.bottom;
   const role=token?'token':el.tagName.toLowerCase()+':'+semantic(el)+':'+(!cell?semantic(parent):'');
   const name=token?.getAttribute('data-motion-token');
   const base=JSON.stringify([ring.dataset.ringId||ring.dataset.motionId,name??(cell?.getAttribute('data-cell-name')||''),role,name??textIdentity(el)]),index=counts.get(base)||0;counts.set(base,index+1);
   result.push({key:base+':'+index,ring:(ring.dataset.ringId||ring.dataset.motionId)!,actor:name||undefined,x:center.x,y:center.y,visible,el,matrix,parentMatrix});
  }
 }
 if(panels){
  const dynamic=new Set([...world.querySelectorAll<SVGGElement>('[data-ring-index][data-ring-state="dynamic"]')].map(r=>r.dataset.ringId));
  for(const el of world.querySelectorAll<SVGGElement>('[data-square-motion-panel]')){
   const ring=el.dataset.squareMotionPanel!,actor=el.dataset.panelActor!;if(!dynamic.has(ring)||!actor)continue;
   const matrix=displayedMatrix(el,inv,screenInv),parentMatrix=displayedMatrix(el.parentElement as unknown as SVGGraphicsElement,inv,screenInv),box=displayedCanvasNode(el).getBoundingClientRect();if(!matrix||!parentMatrix||!box.width||!box.height)continue;
   const center=new DOMPoint(box.x+box.width/2,box.y+box.height/2).matrixTransform(screenInv);
   result.push({key:JSON.stringify([ring,actor,'panel']),ring,actor,panel:true,x:center.x,y:center.y,visible:box.right>viewport.left&&box.left<viewport.right&&box.bottom>viewport.top&&box.top<viewport.bottom,el,matrix,parentMatrix});
  }
 }
 return result;
}
export class CanvasMotion {
 private previous:Snapshot[]=[];
 private interrupted:Snapshot[]|null=null;
 private active=new Set<Animation>();
 private proxies=new Set<NonNullable<ReturnType<typeof createCanvasMotionProxy>>>();
 private nativeCleanups=new Set<()=>void>();
 private restoreBackdrop:(()=>void)|null=null;private pendingStore:(()=>void)|null=null;
 private ghosts:SVGGElement|null=null;
 private changeKey='';private geometryKey='';
 private cells=new Map<string,string[]>();
 private slowUntil=0;
 private turns=new Map<string,number>();
 private generation=0;
 private starts=0;
 private host:SVGGElement|null=null;
 private style:CanvasMotionStyle='rings';
 private grouped=false;
 private panels=false;
 private samples:number[]=[];private frame=0;
 private textFacing:CanvasMotionTextFacing|null=null;private textPreparation:AbortController|null=null;private screenFacing=false;
 constructor(private readonly snapshot:(world:SVGGElement,groupTokens?:boolean,panels?:boolean)=>Snapshot[]=collect){}
 captureFacing(world:SVGGElement){if(!this.screenFacing||!this.changeKey||!world.ownerSVGElement||typeof document==='undefined')return;this.textFacing=canvasMotionTextFacing(world);this.textFacing?.takeWarm();this.textFacing?.capturePrevious(world,cloneDisplayedCanvas(world));}
 /** Read the currently displayed positions before clearing an interrupted move.
  * Called BEFORE typography so animated matrices never enter layout fitting. */
 prepare(world:SVGGElement){
  this.textFacing?.takeWarm();
  motionSignal(world,'start');
  if(this.active.size){
   this.interrupted=this.snapshot(world,this.grouped,this.panels);this.turns.clear();
   for(const ring of world.querySelectorAll<SVGGElement>('[data-ring-index][data-ring-state="dynamic"]')){
    const copy=displayedCanvasNode(ring);
    if(copy!==ring){const w=world.getScreenCTM(),m=copy.getScreenCTM();if(w&&m){const relative=domMatrix(w).inverse().multiply(domMatrix(m));this.turns.set((ring.dataset.ringId||ring.dataset.motionId)!,Math.atan2(relative.b,relative.a)*180/Math.PI);}continue;}
    const transform=getComputedStyle(ring).transform;if(!transform||transform==='none')continue;
    const matrix=new DOMMatrix(transform);this.turns.set((ring.dataset.ringId||ring.dataset.motionId)!,Math.atan2(matrix.b,matrix.a)*180/Math.PI);
   }
  }
  this.cancel(false,true);
 }
 cancel(publish=true,preserveText=false){
  this.textPreparation?.abort();this.textPreparation=null;if(preserveText)this.textFacing?.pauseForPreparation();else{this.textFacing?.dispose();this.textFacing=null;}
  const pending=!!this.pendingStore||this.active.size>0||!!this.frame;if(publish)this.pendingStore?.();this.pendingStore=null;
  this.generation++;
  this.restoreBackdrop?.();this.restoreBackdrop=null;
  for(const cleanup of this.nativeCleanups)cleanup();this.nativeCleanups.clear();
  for(const proxy of this.proxies)proxy.dispose();this.proxies.clear();
  for(const animation of this.active)animation.cancel();this.active.clear();
  if(this.host){this.host.dataset.motionActive='0';delete this.host.dataset.motionPreparing;}
  this.ghosts?.remove();this.ghosts=null;
  if(this.frame)cancelAnimationFrame(this.frame);this.frame=0;
  if(publish&&pending&&this.host)motionSignal(this.host,'settled');
 }
 reset(){this.cancel(false);this.previous=[];this.interrupted=null;this.changeKey='';this.geometryKey='';this.cells.clear();this.turns.clear();this.slowUntil=0;}
 update(world:SVGGElement,options:{changeKey:string;geometryKey:string;enabled:boolean;round:boolean;rings:{id:string;cells:string[];track?:MotionTrack}[];style?:CanvasMotionStyle;screenFacing?:boolean}){
  this.screenFacing=options.screenFacing===true;if(!this.screenFacing&&this.textFacing){this.textPreparation?.abort();this.textPreparation=null;this.textFacing.dispose();this.textFacing=null;}
  this.host=world;
  this.style=options.style||'rings';
  this.grouped=true;this.panels=this.style==='rings'&&!options.round;
  const start=performance.now(),next=this.snapshot(world,this.grouped,this.panels),before=this.interrupted||this.previous,turns=this.turns;this.interrupted=null;this.turns=new Map();
  const eligible=options.enabled&&!!this.changeKey&&this.changeKey!==options.changeKey&&this.geometryKey===options.geometryKey&&document.visibilityState!=='hidden'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  this.changeKey=options.changeKey;this.geometryKey=options.geometryKey;
  const plan=planCanvasMotion(before,next),byKey=new Map(next.map(item=>[item.key,item]));
  const store=()=>{this.previous=next.map(item=>{const clone=options.enabled&&item.visible?item.el.cloneNode(true) as SVGGraphicsElement:undefined;if(clone)restoreFacingCloneLetters(clone);return {...item,clone};});this.cells=new Map(options.rings.map(r=>[r.id,[...r.cells]]));};let pending=false;
  if(eligible){
   // Dense views batch incidental badges; the main words and linked material
   // panels keep their routes. Frame sampling never drives chart calculation.
   const simple=performance.now()<this.slowUntil||plan.updates.length+plan.exits.length>budget;
   let animated=0,rotated=0;
   const generation=this.generation;
   const jobs:{el:SVGGraphicsElement;frames:Keyframe[];ms:number}[]=[],exceptions=new Map<string,string>(),handled=new Set<string>();
   const play=(el:SVGGraphicsElement,frames:Keyframe[],ms=duration)=>{
    jobs.push({el,frames,ms});animated++;
   };
   if(this.style==='rings'&&options.round){
    const rings=new Set([...plan.updates.map(p=>p.item.ring),...plan.exits.map(p=>p.ring)]);
    for(const el of world.querySelectorAll<SVGGElement>('[data-ring-state="dynamic"]'))if(rings.has((el.dataset.ringId||el.dataset.motionId)!)){
     const id=(el.dataset.ringId||el.dataset.motionId)!,cells=options.rings.find(r=>r.id===id)?.cells,old=this.cells.get(id);
     // An octagon's corners leave its annulus at intermediate angles. Its
     // members follow the polygon track; only circular rings rotate rigidly.
     const rigid=options.rings.find(r=>r.id===id)?.track?.shape!=='octagon';
     const shift=rigid&&!el.hasAttribute('data-motion-event')&&old&&cells?cyclicTurn(old,cells):null,angle=shift===null?null:continuedTurn(shift,turns.get(id));
     if(angle){play(el,[{transformOrigin:'0px 0px',transform:`rotate(${angle}deg)`},{transformOrigin:'0px 0px',transform:'rotate(0deg)'}]);rotated++;handled.add(id);}
     else if(el.hasAttribute('data-motion-event')&&handled.has(id))play(el,[{opacity:.28},{opacity:1}],420);
    }
   }
   {
    // Batch all matrix reads before starting any animations.
    const compact=simple&&this.grouped;
    const screenMatrix=world.getScreenCTM?.(),pixelScale=screenMatrix?Math.hypot(screenMatrix.a,screenMatrix.b):1;
    const tracks=new Map(options.rings.map(r=>[r.id,{track:r.track?{...r.track,pixelScale}:undefined,turn:trackTurn(this.cells.get(r.id)||[],r.cells)}]));
    const centerFrame=!options.round?world.querySelector<SVGRectElement>('[data-square-palace="5"] > rect'):null;
    const centerBox=centerFrame?(()=>{const m=world.getCTM()!.inverse().multiply(centerFrame.getCTM()!),b=centerFrame.getBBox();return {tl:new DOMPoint(b.x,b.y).matrixTransform(m),br:new DOMPoint(b.x+b.width,b.y+b.height).matrixTransform(m)};})():null;
    const moves=plan.updates.filter(({item})=>!handled.has(item.ring)&&(!compact||item.panel||byKey.get(item.key)!.el.hasAttribute('data-motion-token')||item.ring.startsWith('center'))).map(({item,delta})=>{
     const to=byKey.get(item.key)!,base=to.parentMatrix.inverse().multiply(to.matrix);
     const fade=()=>({el:to.el,frames:[{opacity:.15},{opacity:1}] as Keyframe[]});
     if(!delta||to.el.closest('[data-motion-event]')||item.ring.startsWith('center'))return fade();
     const start={x:item.x+delta.x,y:item.y+delta.y};
     const rule=tracks.get(item.ring);
     // Identity matching already proves each entity's actual old/new landing.
     // A reversal needs independent routes, not proof of one whole-ring turn.
     if(rule?.track&&!to.actor)return fade();
     const route=rule?.track?trackRoute(start,item,rule.track,rule.turn??0):[start,item];
     if(rule?.track?.shape==='square'){
      if(centerBox){const {tl,br}=centerBox;
       const primary=to.el.querySelector('[data-label-primary]')?.getBoundingClientRect(),box=to.el.getBoundingClientRect(),screen=world.getScreenCTM()!;
       const halfX=box.width/Math.abs(screen.a)/2,halfY=box.height/Math.abs(screen.d)/2;
       const offset=primary?{x:(box.x+box.width/2-primary.x-primary.width/2)/screen.a,y:(box.y+box.height/2-primary.y-primary.height/2)/screen.d}:{x:0,y:0};
       if(!routeAvoidsBox(route,{left:tl.x,right:br.x,top:tl.y,bottom:br.y},{x:halfX,y:halfY},offset)){exceptions.set(item.ring,'标签整体在移动途中会越过中宫边界');return fade();}
      }
     }
     const inverse=to.parentMatrix.inverse(),zero=new DOMPoint(0,0).matrixTransform(inverse);
     const lengths=route.map((point,i)=>i?Math.hypot(point.x-route[i-1].x,point.y-route[i-1].y):0);let total=0;const distances=lengths.map(length=>total+=length);
     const frames=route.map((point,i)=>{const p=new DOMPoint(point.x-item.x,point.y-item.y).matrixTransform(inverse);return {offset:total?distances[i]/total:i/(route.length-1),transformOrigin:'0px 0px',transform:new DOMMatrix().translate(p.x-zero.x,p.y-zero.y).multiply(base).toString()};});
     return {el:to.el,frames};
    });
    for(const {el,frames} of moves)play(el,frames);
    if(compact){
     const badges=new Set<SVGGraphicsElement>();
     for(const {item} of plan.updates){const el=byKey.get(item.key)!.el;if(handled.has(item.ring)||item.panel||el.hasAttribute('data-motion-token')||item.ring.startsWith('center'))continue;badges.add((el.closest('[data-motion-annotations],[data-motion-event]')||el) as SVGGraphicsElement);}
     for(const el of badges)play(el,[{opacity:.28},{opacity:1}],420);
    }
    const exits=plan.exits.filter(item=>!handled.has(item.ring)).map(item=>before.find(p=>p.key===item.key)!).filter(item=>item.clone&&(!compact||item.panel||item.el.hasAttribute('data-motion-token')||item.ring.startsWith('center')));
    if(exits.length){
     this.ghosts=document.createElementNS(ns,'g');this.ghosts.setAttribute('data-ui','motion-ghosts');this.ghosts.setAttribute('aria-hidden','true');this.ghosts.style.pointerEvents='none';world.appendChild(this.ghosts);
     for(const item of exits){const shell=document.createElementNS(ns,'g'),copy=item.clone!;copy.removeAttribute('transform');copy.style.transform=item.matrix.toString();copy.style.transformOrigin='0 0';shell.style.opacity='0';shell.appendChild(copy);this.ghosts.appendChild(shell);play(shell,[{opacity:.65},{opacity:0}],220);}
    }
   }
   world.dataset.motionTurns=String(rotated);
   world.dataset.motionLast=JSON.stringify({strategy:this.style==='tokens'?'tokens':!options.round?'square-linked':rotated?'ring-turn':simple?'layer-fade':'labels',animated,rotated,curvedActors:jobs.filter(j=>j.frames.length>2).length,tokenActors:jobs.filter(j=>j.el.hasAttribute('data-motion-token')).length,panelActors:jobs.filter(j=>j.el.hasAttribute('data-square-motion-panel')&&j.frames.length>2).length,independentRings:options.rings.filter(r=>trackTurn(this.cells.get(r.id)||[],r.cells)===null&&jobs.some(j=>j.el.hasAttribute('data-motion-token')&&j.frames.length>2&&j.el.closest('[data-ring-id]')?.getAttribute('data-ring-id')===r.id)).map(r=>r.id),ringActors:jobs.filter(j=>j.el.hasAttribute('data-ring-index')).length,exceptions:options.rings.filter(r=>exceptions.has(r.id)).map(r=>({id:r.id,reason:exceptions.get(r.id),before:this.cells.get(r.id),after:r.cells})),moved:plan.updates.filter(p=>p.delta).length,entered:plan.updates.filter(p=>!p.delta).length,exited:plan.exits.length,setupMs:+(performance.now()-start).toFixed(1)});
   // A short, bounded responsiveness sample only while a change is playing.
   // It never drives animation or chart data and stops when motion settles.
   this.samples=[];let last=0;
   const sample=(now:number)=>{if(generation!==this.generation)return;if(last)this.samples.push(now-last);last=now;if(this.active.size)this.frame=requestAnimationFrame(sample);else{this.frame=0;const health=motionFrameHealth(this.samples);if(health.slow)this.slowUntil=performance.now()+15000;else if(health.samples>=12)this.slowUntil=0;world.dataset.motionFrames=JSON.stringify({...health,degraded:performance.now()<this.slowUntil});world.dataset.motionActive='0';}};
   // Radial vector copies are prepared in bounded read-only batches. Keep
   // the last visible scene covered until every actor is ready. Geometry and
   // snapshots are committed only when playback actually begins.
   if(animated){pending=true;this.pendingStore=store;world.dataset.motionPreparing='true';queueMicrotask(()=>{
    if(generation!==this.generation)return;
    this.restoreBackdrop??=suspendCanvasBackdrops();
    const prepared:(typeof jobs[number]&{proxy:ReturnType<typeof createCanvasMotionProxy>})[]=[];
    let index=0,readWork=0;const proxyStart=performance.now();
    const begin=async()=>{
     if(generation!==this.generation)return;
     if(this.textFacing){const abort=new AbortController();this.textPreparation=abort;const actors:MotionTextActor[]=prepared.map(({el,frames,proxy})=>{const rest=el.getCTM(),inverse=rest?domMatrix(rest).inverse():new DOMMatrix(),opacity=frames.some(frame=>frame.opacity!==undefined);return {source:el,frames,sample:()=>{if(proxy)return proxy.textFrame();const current=el.getCTM();return {matrix:current?domMatrix(current).multiply(inverse):new DOMMatrix(),opacity:opacity?Number(getComputedStyle(el).opacity):1};},hideText:()=>proxy?.hideText()};});try{await this.textFacing.prepare(world,actors,abort.signal,()=>generation===this.generation);}catch(error){if(abort.signal.aborted||generation!==this.generation)return;world.dataset.motionTextError=error instanceof Error?error.message:String(error);this.textFacing.dispose();this.textFacing=null;}if(this.textPreparation===abort)this.textPreparation=null;if(generation!==this.generation)return;}
     store();this.pendingStore=null;delete world.dataset.motionPreparing;
     world.dataset.motionStarts=String(++this.starts);world.dataset.motionActive=String(jobs.length);
     const mount=performance.now();
     for(const {el,frames,ms,proxy} of prepared){
      const settings={duration:ms,easing},animation=proxy?proxy.play(settings):el.animate(frames,settings),forget=proxy?null:registerNativeCanvasActor(el);if(forget)this.nativeCleanups.add(forget);this.active.add(animation);let finished=false;
      const done=()=>{if(finished)return;finished=true;if(forget){forget();this.nativeCleanups.delete(forget);}if(proxy){proxy.dispose();this.proxies.delete(proxy);}if(generation!==this.generation)return;this.active.delete(animation);world.dataset.motionActive=String(this.active.size);if(!this.active.size){this.restoreBackdrop?.();this.restoreBackdrop=null;this.ghosts?.remove();this.ghosts=null;motionSignal(world,'settled');queueMicrotask(()=>{if(generation===this.generation)this.textFacing?.finish(()=>generation===this.generation);});}};
      animation.onfinish=done;animation.oncancel=done;
     }
     // Publish the new scene only after every actor has its first frame.
     this.textFacing?.start();motionSignal(world,'ready');motionSignal(world,'start');
     world.dataset.motionProxyPhases=JSON.stringify([+readWork.toFixed(1),+(performance.now()-mount).toFixed(1)]);
     world.dataset.motionProxyLatencyMs=(performance.now()-proxyStart).toFixed(1);
     this.frame=requestAnimationFrame(sample);
    };
    const radial=jobs.some(job=>job.el.ownerSVGElement&&!job.el.ownerSVGElement.hasAttribute('data-square-mode'));
    const prepare=()=>{
     this.frame=0;if(generation!==this.generation)return;
     const start=performance.now();let count=0;
     while(index<jobs.length){const job=jobs[index++],proxy=job.frames.some(f=>typeof f.transform==='string')?createCanvasMotionProxy(job.el,job.frames):null;if(proxy)this.proxies.add(proxy);prepared.push({...job,proxy});count++;if(radial&&(count>=8||performance.now()-start>=5))break;}
     readWork+=performance.now()-start;
     if(index<jobs.length)this.frame=requestAnimationFrame(prepare);else begin();
    };
    prepare();
   });}

  }
  if(!eligible||world.dataset.motionLast&&JSON.parse(world.dataset.motionLast).animated===0){
   if(this.textFacing?.hasPrevious()){
    pending=true;this.pendingStore=store;world.dataset.motionPreparing='true';const generation=this.generation,abort=new AbortController();this.textPreparation=abort;
    queueMicrotask(async()=>{try{await this.textFacing!.prepare(world,[],abort.signal,()=>generation===this.generation);}catch(error){if(abort.signal.aborted||generation!==this.generation)return;world.dataset.motionTextError=error instanceof Error?error.message:String(error);}if(generation!==this.generation)return;if(this.textPreparation===abort)this.textPreparation=null;store();this.pendingStore=null;delete world.dataset.motionPreparing;this.textFacing?.start();motionSignal(world,'ready');motionSignal(world,'settled');queueMicrotask(()=>{if(generation===this.generation)this.textFacing?.finish(()=>generation===this.generation);});});
   }else queueMicrotask(()=>{if(!this.active.size)motionSignal(world,'settled');});
  }
  if(!pending)store();
 }
}
