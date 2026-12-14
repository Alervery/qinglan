import {useCallback,useLayoutEffect,useRef,type RefObject} from 'react';
import {createHeadingFollower} from './compassHeading';
import {suspendCanvasBackdrops} from './canvasCompositing';
import {createCompassTextureCache} from './compassTextureCache';
import {paintPhoneCompassLabels} from './phoneCompassLabelLayout';

export function useCompassBearing(frame:RefObject<HTMLDivElement|null>,gesture:RefObject<boolean>,phoneReading:boolean){
 const follower=useRef<ReturnType<typeof createHeadingFollower>|null>(null);
 const restoreBackdrop=useRef<(()=>void)|null>(null);
 const restoreTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const texture=useRef<ReturnType<typeof createCompassTextureCache>|null>(null),activeHeading=useRef(false),upright=useRef(false);
 const phoneFacing=()=>frame.current?.closest('.canvas-workspace')?.getAttribute('data-phone-reading')==='true';
 const syncTexture=()=>{const visible=document.visibilityState!=='hidden',phone=phoneFacing();texture.current?.enable(visible&&!upright.current&&phone,visible&&upright.current&&phone,activeHeading.current);};
 const stopBackdrop=()=>{if(restoreTimer.current!==null)clearTimeout(restoreTimer.current);restoreTimer.current=null;delete document.documentElement.dataset.compassMoving;restoreBackdrop.current?.();restoreBackdrop.current=null;texture.current?.moving(false);};
 if(!follower.current)follower.current=createHeadingFollower(bearing=>{
  const el=frame.current;if(!el)return;
  // Do not inherit a changing custom property through thousands of SVG nodes.
  // The chart is one compositor layer; only the eight outer labels counterturn.
  el.style.transform=`rotate(${bearing??0}deg)`;
  texture.current?.paint(bearing);
  for(const label of el.children)if(label instanceof HTMLElement){if(label.classList.contains('phone-compass-labels'))paintPhoneCompassLabels(label,bearing??0);else if(label.classList.contains('compass-north'))label.style.setProperty('--compass-bearing',`${bearing??0}deg`);}
  const active=String(bearing!==null);if(el.getAttribute('data-compass-active')!==active)el.setAttribute('data-compass-active',active);
 },tick=>requestAnimationFrame(tick),id=>cancelAnimationFrame(id),moving=>{
  const host=document.documentElement;
  if(moving){
   if(restoreTimer.current!==null)clearTimeout(restoreTimer.current);restoreTimer.current=null;
   if(host.dataset.compassMoving!=='true')host.dataset.compassMoving='true';
   texture.current?.moving(true);
   restoreBackdrop.current??=suspendCanvasBackdrops();
  }else if(restoreBackdrop.current&&restoreTimer.current===null){
   // Sensor noise can settle and restart following on every 20ms sample.
   // Keep one compositing mode across those gaps instead of flashing between
   // backdrop passes. Disabling/backgrounding still clears it immediately.
   restoreTimer.current=setTimeout(stopBackdrop,450);
  }
 });
 useLayoutEffect(()=>{
  if(frame.current)texture.current=createCompassTextureCache(frame.current);
  syncTexture();
  const control=follower.current!,reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const visibility=()=>{const hidden=document.visibilityState==='hidden';control.pause(hidden||gesture.current||upright.current);syncTexture();if(hidden||upright.current)stopBackdrop();};
  const uprightMode=(event:Event)=>{upright.current=(event as CustomEvent<{active:boolean}>).detail.active;visibility();};
  const preference=()=>control.reduce(reduced.matches);preference();visibility();
  document.addEventListener('visibilitychange',visibility);window.addEventListener('qinglan-upright-mode',uprightMode);reduced.addEventListener('change',preference);
  return()=>{control.dispose();stopBackdrop();texture.current?.dispose();texture.current=null;document.removeEventListener('visibilitychange',visibility);window.removeEventListener('qinglan-upright-mode',uprightMode);reduced.removeEventListener('change',preference);};
 },[frame,gesture]);
 useLayoutEffect(syncTexture,[phoneReading]);
 return useCallback((heading:number|null)=>{
  activeHeading.current=heading!==null;syncTexture();
  follower.current!.pause(document.visibilityState==='hidden'||gesture.current||upright.current);
  follower.current!.set(heading);
  if(heading===null)stopBackdrop();
 },[gesture]);
}
