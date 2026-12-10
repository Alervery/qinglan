const ns='http://www.w3.org/2000/svg';
import {maskMotionFacingSnapshot} from './canvasMotionTextFacing';
const matrix=(m:DOMMatrix)=>new DOMMatrix([m.a,m.b,m.c,m.d,m.e,m.f]);
const displayedNodes=new WeakMap<Element,Element>();
const nativeActors=new Map<Element,symbol>();
export function registerNativeCanvasActor(el:Element){const token=Symbol();nativeActors.set(el,token);return ()=>{if(nativeActors.get(el)===token)nativeActors.delete(el);};}
export function displayedCanvasNode<T extends Element>(el:T):T{return (displayedNodes.get(el)||el) as T;}
/** Clone the actually displayed positions, including a partially completed
 * move. Cloning hidden live SVG actors alone would drop the moving names. */
export function cloneDisplayedCanvas(world:SVGGElement){
 const clone=world.cloneNode(true) as SVGGElement;
 const originals=[world,...world.querySelectorAll('*')],copies=[clone,...clone.querySelectorAll('*')];
 originals.forEach((source,i)=>{
  const copy=copies[i] as SVGGraphicsElement,visible=displayedCanvasNode(source);
  if(visible!==source&&visible.hasAttribute('data-motion-proxy-copy')){
   const parent=displayedCanvasNode(source.parentElement as unknown as SVGGraphicsElement),p=parent.getScreenCTM(),m=(visible as SVGGraphicsElement).getScreenCTM();
   if(p&&m){copy.removeAttribute('transform');copy.style.transformOrigin='0px 0px';copy.style.transform=matrix(p).inverse().multiply(matrix(m)).toString();copy.style.visibility='';
    const shell=visible.closest('[data-ui="motion-proxy"]');copy.style.opacity=String(Number(getComputedStyle(visible).opacity)*(shell?Number(getComputedStyle(shell).opacity):1));}
  }else if(nativeActors.has(source)){
   const style=getComputedStyle(source);copy.removeAttribute('transform');copy.style.transform=style.transform;copy.style.transformOrigin=style.transformOrigin;copy.style.opacity=style.opacity;
  }
 });
 maskMotionFacingSnapshot(world,clone);return clone;
}
/** Keep the live SVG actor (and its real animation matrix) for interruption and
 * hit semantics. Draw a vector copy in a small independent SVG viewport whose
 * outer HTML transform the compositor can cache. Snapshot readers use this
 * copy during interruption, so hidden SVG actors need no duplicate animation.
 * No bitmap, font replacement,
 * chart recalculation, or change to the actor's route is involved. Square
 * rows keep the existing live SVG path: its nested panel viewports require a
 * separate compositing contract, and must never reuse radial projection. */
export function createCanvasMotionProxy(el:SVGGraphicsElement,frames:Keyframe[]){
 const svg=el.ownerSVGElement,host=svg?.parentElement;
 if(!svg||svg.hasAttribute('data-square-mode')||!(host?.classList.contains('compass-bearing')||host?.classList.contains('canvas-viewport'))||!el.getCTM)return null;
 const own=el.getCTM(),parent=(el.parentElement as unknown as SVGGraphicsElement)?.getCTM();
 if(!own||!parent)return null;
 const m=matrix(own),p=matrix(parent),base=p.inverse().multiply(m),b=el.getBBox();
 if(!b.width||!b.height)return null;
 const points=[[b.x,b.y],[b.x+b.width,b.y],[b.x+b.width,b.y+b.height],[b.x,b.y+b.height]].map(([x,y])=>new DOMPoint(x,y).matrixTransform(m));
 const left=Math.min(...points.map(p=>p.x))-5,top=Math.min(...points.map(p=>p.y))-5;
 const width=Math.max(...points.map(p=>p.x))-left+5,height=Math.max(...points.map(p=>p.y))-top+5;
 // Bound composited surface memory at extreme zoom. The normal live SVG
 // animation remains available when the viewport would be excessively large.
 const dpr=typeof devicePixelRatio==='number'?devicePixelRatio:1;
 if(!Number.isFinite(width+height)||width*dpr>4096||height*dpr>4096)return null;
 const origin=new DOMMatrix().translate(left,top),inverseOrigin=origin.inverse(),inverseParent=p.inverse(),inverseBase=base.inverse();
 const adapted=frames.map(frame=>{
  const f:Keyframe={...frame,transformOrigin:'0px 0px'};
  // Keep rotation as a rotation function. Flattening this conjugation into
  // one matrix makes CSS interpolate its translation separately from its
  // angle: both endpoints match, but the ring center wanders between them.
  if(typeof frame.transform==='string')f.transform=`${inverseOrigin.multiply(p).toString()} ${frame.transform} ${inverseBase.multiply(inverseParent).multiply(origin).toString()}`;
  return f;
 });
 const shell=document.createElement('div');shell.dataset.ui='motion-proxy';
 Object.defineProperty(shell,'__canvasMotionSource',{value:el});
 Object.assign(shell.style,{position:'absolute',left:`${left}px`,top:`${top}px`,width:`${width}px`,height:`${height}px`,transformOrigin:'0px 0px',willChange:'transform,opacity'});
 const canvas=document.createElementNS(ns,'svg');
 for(const name of ['data-canvas-palette','data-square-mode','data-overview'])if(svg.hasAttribute(name))canvas.setAttribute(name,svg.getAttribute(name)!);
 canvas.setAttribute('viewBox',`${left} ${top} ${width} ${height}`);canvas.setAttribute('width',String(width));canvas.setAttribute('height',String(height));
 Object.assign(canvas.style,{width:'100%',height:'100%',display:'block',overflow:'visible'});
 const transform=document.createElementNS(ns,'g');transform.setAttribute('transform',m.toString());canvas.appendChild(transform);
 const copy=el.cloneNode(true) as SVGGraphicsElement;copy.setAttribute('data-motion-proxy-copy','true');copy.removeAttribute('transform');copy.style.transform='';copy.style.visibility='';
 if(frames.some(f=>f.opacity!==undefined)){copy.style.opacity='';copy.removeAttribute('opacity');}
 // Preserve CSS scope and inherited fonts/materials, without applying ancestor
 // transforms a second time. The full original matrix is already above.
 const ancestors:Element[]=[];let ancestor:Element|null=el.parentElement;
 while(ancestor&&ancestor!==svg){ancestors.unshift(ancestor);ancestor=ancestor.parentElement;}
 let scope:Element=transform;
 for(const source of ancestors){const g=source.cloneNode(false) as SVGGraphicsElement;g.removeAttribute('id');g.removeAttribute('data-world');g.removeAttribute('transform');g.style.transform='';g.style.visibility='';scope.appendChild(g);scope=g;}
 scope.appendChild(copy);shell.appendChild(canvas);
 const originals=[el,...el.querySelectorAll('*')],copies=[copy,...copy.querySelectorAll('*')];
 const visibility=el.style.visibility;let animation:Animation|null=null,disposed=false;
 return {
  textFrame(){const css=getComputedStyle(shell),raw=css.transform,delta=origin.multiply(new DOMMatrix(!raw||raw==='none'?undefined:raw)).multiply(inverseOrigin);return {matrix:delta,opacity:frames.some(frame=>frame.opacity!==undefined)?Number(css.opacity)||0:1};},
  hideText(){copy.querySelectorAll<SVGElement>('text,image[data-canvas-emoji-image]').forEach(node=>node.style.setProperty('visibility','hidden','important'));if(copy.matches('text,image[data-canvas-emoji-image]'))copy.style.setProperty('visibility','hidden','important');},
  play(options:KeyframeAnimationOptions){host.appendChild(shell);el.style.visibility='hidden';originals.forEach((node,i)=>displayedNodes.set(node,copies[i]));animation=shell.animate(adapted,options);return animation;},
  dispose(){if(disposed)return;disposed=true;originals.forEach((node,i)=>{if(displayedNodes.get(node)===copies[i])displayedNodes.delete(node);});animation?.cancel();shell.remove();if(el.hasAttribute('data-compass-facing-source'))el.style.setProperty('visibility','hidden','important');else el.style.visibility=visibility;},
 };
}
