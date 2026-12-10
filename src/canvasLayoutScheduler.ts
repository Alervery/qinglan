/** Prepare a new chart in bounded frame tasks while its last visible chart
 * remains in place. Publish once, then let the existing motion system move the
 * real names along their tracks. A newer chart always cancels pending work. */
import {cloneDisplayedCanvas} from './canvasMotionProxy';
export class CanvasLayoutScheduler {
 readyKey='';
 private frame:number|null=null;
 private generation=0;
 private snapshot:SVGGElement|null=null;
 private cover:Element|null=null;
 private world:SVGGElement|null=null;
 private visibility='';
 private status:HTMLElement|null=null;
 private stage:Element|null=null;
 private clearStatus(){this.status?.remove();this.status=null;this.stage?.removeAttribute('aria-busy');this.stage=null;}
 private waiting=false;
 private release=(event:Event)=>{
  if(!this.waiting||!this.world)return;this.waiting=false;
  this.world.style.visibility=this.visibility;delete this.world.dataset.motionPreparing;
  this.clearStatus();
  // capture() takes a fresh visible snapshot before the next React change.
  // Copying the entire board here adds work at the first animation frame.
  this.cover?.remove();this.cover=null;
  if(event.type==='qinglan-motion-settled'){
   const world=this.world,generation=this.generation;
   queueMicrotask(()=>{if(generation===this.generation)world.dispatchEvent(new CustomEvent('qinglan-motion-settled',{bubbles:true}));});
  }
 };
 constructor(private request:(tick:()=>void)=>number=callback=>requestAnimationFrame(callback),private cancel:(id:number)=>void=id=>cancelAnimationFrame(id)){}
 capture(world:SVGGElement){
  // A fitted scene can still be waiting behind its cover for motion proxies.
  // If A→B→C→B interrupts that wait, B's old readyKey must not skip the new
  // DOM fit and leave the cover waiting for an animation that was cancelled.
  if(this.cover||this.waiting||this.frame!==null)this.readyKey='';
  if(!this.cover)this.snapshot=this.copy(world);
 }
 private copy(world:SVGGElement){
  const copy=typeof world.querySelectorAll==='function'?cloneDisplayedCanvas(world):world.cloneNode(true) as SVGGElement;copy.removeAttribute('data-world');copy.setAttribute('data-ui','layout-cover');copy.setAttribute('data-layout-cover','true');
  copy.style.visibility='visible';copy.style.pointerEvents='none';
  copy.querySelectorAll('[data-ui="auspice-effects"],[data-ui="auspice-cell-inlay"],[data-ui="fortune-direction"],[data-ui="motion-ghosts"]').forEach(el=>el.remove());
  copy.querySelectorAll('[data-auspice-ink]').forEach(el=>el.removeAttribute('data-auspice-ink'));
  return copy;
 }
 run(key:string,world:SVGGElement,tasks:(()=>void)[],immediate:()=>void,finish:()=>void,publish:()=>void,defer=true){
  if(key===this.readyKey)return;
  if(this.frame!==null)this.cancel(this.frame);this.frame=null;
  const generation=++this.generation;
  this.waiting=false;
  const started=performance.now();let work=0,maxTask=0;
  const measure=(task:()=>void)=>{const start=performance.now();task();const elapsed=performance.now()-start;work+=elapsed;maxTask=Math.max(maxTask,elapsed);};
  if(this.world!==world){this.disposeCover();this.world?.removeEventListener('qinglan-motion-ready',this.release);this.world?.removeEventListener('qinglan-motion-settled',this.release);this.world=world;this.visibility=world.style.visibility;if(world.ownerSVGElement){world.addEventListener('qinglan-motion-ready',this.release);world.addEventListener('qinglan-motion-settled',this.release);}}
  const complete=()=>{
   if(generation!==this.generation)return;
   measure(()=>{finish();delete world.dataset.layoutPreparing;this.readyKey=key;
    if(this.cover&&world.ownerSVGElement){this.waiting=true;world.dataset.motionPreparing='true';}
    else{world.style.visibility=this.visibility;this.cover?.remove();this.cover=null;this.snapshot=this.copy(world);}});
   world.dataset.layoutWorkMs=work.toFixed(1);world.dataset.layoutMaxTaskMs=maxTask.toFixed(1);world.dataset.layoutLatencyMs=(performance.now()-started).toFixed(1);
  };
  // No previous chart exists on first mount, so fit it synchronously once.
  if(!defer||!this.snapshot||!tasks.length){measure(immediate);complete();return;}
  if(!this.cover){
   const svg=world.ownerSVGElement;
   if(svg?.parentElement&&typeof document!=='undefined'){
    // A sibling viewport gets its own cached compositing surface. Keeping the
    // old chart inside the same SVG made every hidden fitting pass repaint it.
    const shell=document.createElement('div');shell.setAttribute('data-ui','layout-cover-root');
    Object.assign(shell.style,{position:'absolute',inset:'0',pointerEvents:'none',willChange:'transform'});
    const copy=svg.cloneNode(false) as SVGSVGElement;copy.removeAttribute('id');
    Object.assign(copy.style,{width:'100%',height:'100%',display:'block',transform:''});
    copy.appendChild(this.snapshot);shell.appendChild(copy);svg.parentElement.appendChild(shell);this.cover=shell;
   }else {this.cover=this.snapshot;world.parentNode!.appendChild(this.cover);}
  }
  world.style.visibility='hidden';world.dataset.layoutPreparing='true';
  if(!this.status&&world.ownerSVGElement){
   this.stage=world.ownerSVGElement.closest('.infinite-stage');
   if(this.stage){this.stage.setAttribute('aria-busy','true');this.status=document.createElement('span');this.status.className='canvas-preparing-status';this.status.setAttribute('role','status');this.status.setAttribute('data-ui','layout-status');this.status.textContent='正在换盘…';this.stage.appendChild(this.status);}
  }
  let index=0;
  const step=()=>{
   this.frame=null;if(generation!==this.generation)return;
   // Fast rings share a frame. Previously even a sub-millisecond task waited
   // an entire refresh interval, accumulating visible startup latency.
   const frameStart=performance.now();
   do{measure(tasks[index++]);}while(index<tasks.length&&performance.now()-frameStart<6);
   if(index<tasks.length)this.frame=this.request(step);
   else {delete world.dataset.layoutPreparing;complete();publish();}
  };
  this.frame=this.request(step);
 }
 private disposeCover(){this.waiting=false;this.clearStatus();this.cover?.remove();this.cover=null;if(this.world){this.world.style.visibility=this.visibility;delete this.world.dataset.layoutPreparing;delete this.world.dataset.motionPreparing;}}
 dispose(){this.generation++;if(this.frame!==null)this.cancel(this.frame);this.frame=null;this.disposeCover();this.world?.removeEventListener('qinglan-motion-ready',this.release);this.world?.removeEventListener('qinglan-motion-settled',this.release);this.snapshot=null;this.readyKey='';this.world=null;}
}
