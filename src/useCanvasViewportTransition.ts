import {useLayoutEffect,type RefObject} from 'react';

/** Fade a single composited host through a settled resize; SVG geometry jumps once. */
export function useCanvasViewportTransition(stage:RefObject<HTMLElement|null>,enabled:boolean){
 useLayoutEffect(()=>{
  const host=stage.current;if(!host||!enabled)return;
  let timer:ReturnType<typeof setTimeout>|null=null,frame=0;
  const clear=()=>{if(timer!==null)clearTimeout(timer);timer=null;if(frame)cancelAnimationFrame(frame);frame=0;};
  const finish=()=>{clear();frame=requestAnimationFrame(()=>{frame=0;delete host.dataset.viewportTransition;});};
  const start=()=>{clear();host.dataset.viewportTransition='changing';timer=setTimeout(finish,650);};
  host.addEventListener('qinglan-viewport-resize-start',start);host.addEventListener('qinglan-viewport-resize-settled',finish);
  return()=>{clear();delete host.dataset.viewportTransition;host.removeEventListener('qinglan-viewport-resize-start',start);host.removeEventListener('qinglan-viewport-resize-settled',finish);};
 },[stage,enabled]);
}
