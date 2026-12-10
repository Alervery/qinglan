import {useLayoutEffect,useRef,useState,type ReactNode,type RefObject} from 'react';
import {createPortal} from 'react-dom';

/** Keep the reading panel outside the canvas clipping and pan/zoom surface. */
export function DayAnalysisDrawer({anchor,inline,children}:{anchor:RefObject<HTMLElement|null>;inline:boolean;children:ReactNode}){
 const panel=useRef<HTMLElement>(null),drag=useRef<{id:number;x:number;y:number;left:number;top:number}|null>(null);
 const moved=useRef(false);
 const [position,setPosition]=useState({left:8,top:8});
 useLayoutEffect(()=>{
  if(inline)return;
  const fit=()=>{
   const el=panel.current;if(!el)return;
   const rect=el.getBoundingClientRect(),a=anchor.current?.getBoundingClientRect();
   const width=document.documentElement.clientWidth,height=window.visualViewport?.height||window.innerHeight;
   setPosition(old=>{
    const left=moved.current?old.left:(a?a.left-rect.width-9:8),top=moved.current?old.top:(a?.top||8);
    return {left:Math.max(8,Math.min(left,width-rect.width-8)),top:Math.max(8,Math.min(top,height-rect.height-8))};
   });
  };
  fit();const observer=new ResizeObserver(fit);if(panel.current)observer.observe(panel.current);
  window.addEventListener('resize',fit);window.addEventListener('scroll',fit,true);window.visualViewport?.addEventListener('resize',fit);
  return()=>{observer.disconnect();window.removeEventListener('resize',fit);window.removeEventListener('scroll',fit,true);window.visualViewport?.removeEventListener('resize',fit);};
 },[inline,anchor]);
 const content=<section ref={panel} className={`day-analysis-drawer${inline?' day-analysis-inline':' day-analysis-floating'}`} aria-label="按日择时" data-canvas-control
  style={inline?undefined:{left:position.left,top:position.top}}
  onPointerDown={e=>{
   e.stopPropagation();
   if(inline||e.button!==0||!window.matchMedia('(min-width:781px) and (pointer:fine)').matches)return;
   const target=e.target as Element;
   if(!target.closest('header')||target.closest('button,input,select,textarea,a'))return;
   const r=e.currentTarget.getBoundingClientRect();moved.current=true;
   drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,left:r.left,top:r.top};e.currentTarget.setPointerCapture(e.pointerId);e.preventDefault();
  }}
  onPointerMove={e=>{
   const d=drag.current;if(!d||d.id!==e.pointerId)return;
   const r=e.currentTarget.getBoundingClientRect();
   setPosition({left:Math.max(8,Math.min(d.left+e.clientX-d.x,document.documentElement.clientWidth-r.width-8)),top:Math.max(8,Math.min(d.top+e.clientY-d.y,(window.visualViewport?.height||window.innerHeight)-r.height-8))});
  }}
  onPointerUp={e=>{if(drag.current?.id===e.pointerId){drag.current=null;if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);}}}
  onPointerCancel={()=>{drag.current=null;}} onLostPointerCapture={()=>{drag.current=null;}}
 >{children}</section>;
 return inline?content:createPortal(content,document.body);
}
