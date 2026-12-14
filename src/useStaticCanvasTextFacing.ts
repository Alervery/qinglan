import {useLayoutEffect,type RefObject} from 'react';
import {createCanvasTextFacingControllerAsync,isCanvasTextFacingMutation,type CanvasTextFacingController} from './canvasTextFacing';
import {retireCompassGlyphLease,type CompassMotionFacingHandoff,type CompassGlyphLease} from './compassGlyphAtlas';

/** Shared by the stationary widget and the phone, including while tracking.
 * A real layout change resets the retry budget. Our own diagnostics must not. */
export function createFacingPreparation(svg:SVGSVGElement,ready:()=>boolean,commit:(face:CanvasTextFacingController)=>void){
 let timer:ReturnType<typeof setTimeout>|null=null,pending:AbortController|null=null,failures=0;
 const reset=()=>{
  if(timer!==null)clearTimeout(timer);
  timer=null;pending?.abort();pending=null;failures=0;
  delete svg.dataset.staticTextFacingError;
 };
 const schedule=()=>{
  if(timer!==null||pending||failures>3||!ready())return;
  timer=setTimeout(async()=>{
   timer=null;if(!ready())return;
   const request=new AbortController();pending=request;
   const isCurrent=()=>pending===request&&ready();
   try{
    const face=await createCanvasTextFacingControllerAsync(svg,{signal:request.signal,isCurrent});
    if(!isCurrent()){face.dispose();return;}
    commit(face);failures=0;delete svg.dataset.staticTextFacingError;
   }catch(error){
    if(!isCurrent())return;
    failures++;svg.dataset.staticTextFacingError=error instanceof Error?error.message:String(error);
   }finally{
    if(pending===request){pending=null;schedule();}
   }
  },60*2**failures);
 };
 return {schedule,reset};
}

/** A static zero-bearing view shares the same glyph contract without a bitmap cache. */
export function useStaticCanvasTextFacing(svgRef:RefObject<SVGSVGElement|null>,enabled:boolean,releaseRef:RefObject<()=>void>,bearing=0){
 useLayoutEffect(()=>{
  const svg=svgRef.current;if(!enabled||!svg){releaseRef.current=()=>{};return;}
  let disposed=false,handedOver=false,motionActive=false,depth=0,controller:CanvasTextFacingController|null=null,warm:Omit<CompassGlyphLease,'dispose'>|null=null;
  const clear=()=>{preparation.reset();controller?.dispose();controller=null;warm?.atlas.dispose();warm=null;};
  const ready=(handoff=false)=>{const world=svg.querySelector<SVGGElement>('[data-world]');return !disposed&&!handedOver&&(handoff||!motionActive&&svg.dataset.motionTextActive!=='true')&&!depth&&document.visibilityState!=='hidden'&&!!world&&world.dataset.layoutPreparing!=='true'&&world.dataset.motionPreparing!=='true'&&!(Number(world.dataset.motionActive)>0)&&!svg.querySelector('[data-layout-cover],[data-motion-cover]');};
  const preparation=createFacingPreparation(svg,()=>!controller&&ready(),face=>{controller=face;face.paint(bearing);});
  const {schedule}=preparation;
  const invalidate=()=>{clear();schedule();};
  const metrics=new Set(['data-static-text-facing-error','data-motion-text-active','data-motion-text-prepared','data-motion-id','data-motion-frames','data-motion-last','data-motion-proxy-latency-ms','data-motion-proxy-phases','data-motion-starts','data-motion-turns','data-motion-text-error','data-layout-latency-ms','data-layout-max-task-ms','data-layout-work-ms']);
  const backgroundOnly=(record:MutationRecord)=>{const target=record.target instanceof Element?record.target:record.target.parentElement,selector='[data-ui="auspice-effects"],[data-ui="auspice-cell-inlay"],[data-ui="fortune-direction"]';if(target?.closest(selector))return true;if(record.type==='attributes'&&(record.attributeName==='data-auspice-ink'||target?.hasAttribute('data-world')&&/^data-(auspice-|fortune-|danger-|gold-)/.test(record.attributeName||'')))return true;return record.type==='childList'&&[...record.addedNodes,...record.removedNodes].length>0&&[...record.addedNodes,...record.removedNodes].every(node=>node instanceof Element&&node.matches(selector));};
  const ignored=(record:MutationRecord)=>{
   if(isCanvasTextFacingMutation(record)||backgroundOnly(record)||(record.target instanceof Element?record.target:record.target.parentElement)?.closest('metadata,title,desc'))return true;
   if(record.type!=='attributes')return false;
   const name=record.attributeName||'';if(metrics.has(name))return true;
   if(controller&&record.target instanceof Element){const value=record.target.getAttribute(name);if(name==='data-motion-active'&&!(Number(value)>0)||['data-motion-preparing','data-layout-preparing'].includes(name)&&value!=='true')return true;}
   return false;
  };
  const observer=new MutationObserver(records=>{
   if(records.every(ignored))return;
   invalidate();
  });
  observer.observe(svg,{subtree:true,childList:true,characterData:true,attributes:true,attributeOldValue:true});
  const needed=()=>{if(warm){retireCompassGlyphLease(svg,warm);warm=null;}invalidate();},capture=(event:Event)=>{if((event as CustomEvent<{active:boolean}>).detail.active){depth++;if(!controller)clear();}else{depth=Math.max(0,depth-1);schedule();}},visibility=()=>{if(document.visibilityState==='hidden')clear();else schedule();};
  const handOver=()=>{handedOver=true;clear();};releaseRef.current=handOver;
  const phase=(event:Event)=>{motionActive=(event as CustomEvent<{active:boolean}>).detail.active;if(motionActive)clear();else schedule();};
  const receive=(event:Event)=>{const value=(event as CustomEvent<CompassMotionFacingHandoff>).detail;if(value.accepted||!value.isCurrent()||!ready(true))return;clear();controller=value.face;warm={atlas:value.atlas,targets:value.targets,width:value.width,height:value.height,bearing:value.bearing};svg.appendChild(value.face.overlay);value.face.setBitmapMode(false);value.face.paint(bearing);value.canvas.remove();value.accepted=true;};
  svg.addEventListener('qinglan-canvas-source-needed',needed);svg.addEventListener('qinglan-facing-source-capture',capture);svg.addEventListener('qinglan-motion-facing-phase',phase);svg.addEventListener('qinglan-motion-facing-handoff',receive);document.addEventListener('visibilitychange',visibility);document.fonts?.addEventListener('loadingdone',invalidate);schedule();
  return()=>{disposed=true;observer.disconnect();clear();if(releaseRef.current===handOver)releaseRef.current=()=>{};svg.removeEventListener('qinglan-canvas-source-needed',needed);svg.removeEventListener('qinglan-facing-source-capture',capture);svg.removeEventListener('qinglan-motion-facing-phase',phase);svg.removeEventListener('qinglan-motion-facing-handoff',receive);document.removeEventListener('visibilitychange',visibility);document.fonts?.removeEventListener('loadingdone',invalidate);};
 },[svgRef,enabled,releaseRef,bearing]);
}
