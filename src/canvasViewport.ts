import {useLayoutEffect,useRef,useState} from 'react';
import {suspendCanvasBackdrops} from './canvasCompositing';
import {canvasScreenKey,createCanvasScreenViews,isCanvasKeyboardResize,type CanvasScreenSize,type CanvasScreenFit} from './canvasScreenViews';

export type CanvasView={x:number;y:number;scale:number};
type Update=CanvasView|((current:CanvasView)=>CanvasView);

export function fitCanvasView(width:number,height:number,radius:number,padding={x:70,y:90}):CanvasView{
  return {x:width/2,y:height/2,scale:Math.max(.001,Math.min(1.35,(width-padding.x)/(radius*2),(height-padding.y)/(radius*2)))};
}

// Octagon radii reach the vertices; the upright edges are closer to the centre.
// A sensor-driven chart needs its full rotation envelope to avoid clipping.
export function fitMobileCanvasView(width:number,height:number,radius:number,shape:string,rotating=false):CanvasView{
  const extent=radius*(shape==='octagon'&&!rotating?Math.cos(Math.PI/8):shape==='square'&&rotating?Math.SQRT2:1);
  return fitCanvasView(width,height,extent,{x:0,y:0});
}

// Keep high-frequency input outside React. Multiple events share one paint,
// while calculations always use the latest input, including before that paint.
export function createViewport(initial:CanvasView,paint:(view:CanvasView)=>void,
  request:(callback:()=>void)=>number,cancel:(id:number)=>void){
  const current={current:initial};
  let frame:number|null=null;
  return {current,
    set(update:Update){
      current.current=typeof update==='function'?update(current.current):update;
      if(frame===null)frame=request(()=>{frame=null;paint(current.current);});
    },
    paint(){paint(current.current);},
    dispose(){if(frame!==null)cancel(frame);frame=null;},
  };
}

export function useCanvasViewport(){
  const stage=useRef<HTMLDivElement>(null);
  const svg=useRef<SVGSVGElement>(null);
  const sceneCommits=useRef(0);
  const [,refreshScale]=useState(0),lastScale=useRef(1.25),scaleTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const panBase=useRef<CanvasView|null>(null),inputMatrix=useRef<DOMMatrix|null>(null);
  const panStyle=useRef<{overflow:string;willChange:string;transformOrigin:string}|null>(null);
  const panBackdrop=useRef<(()=>void)|null>(null);
  const restorePan=()=>{const el=svg.current,host=el?.parentElement,style=panStyle.current;panBase.current=null;inputMatrix.current=null;panStyle.current=null;panBackdrop.current?.();panBackdrop.current=null;if(el&&host&&style){host.style.transform='';el.style.overflow=style.overflow;host.style.willChange=style.willChange;host.style.transformOrigin=style.transformOrigin;}};
  const controller=useRef<ReturnType<typeof createViewport>|null>(null);
  if(!controller.current)controller.current=createViewport({x:0,y:0,scale:1.25},view=>{
    const base=panBase.current;
    if(base&&view.scale===base.scale&&svg.current?.parentElement){svg.current.parentElement.style.transform=`translate(${view.x-base.x}px, ${view.y-base.y}px)`;return;}
    if(base)restorePan();
    const world=svg.current?.querySelector('[data-world]'),transform=`translate(${view.x} ${view.y}) scale(${view.scale})`;
    if(world&&world.getAttribute('transform')!==transform){world.dispatchEvent(new CustomEvent('qinglan-viewport-change',{bubbles:true}));world.setAttribute('transform',transform);}
    const cover=stage.current?.querySelector('[data-layout-cover]');if(cover&&cover.getAttribute('transform')!==transform)cover.setAttribute('transform',transform);
    const overview=String(view.scale<.65);if(svg.current&&svg.current.getAttribute('data-overview')!==overview)svg.current.setAttribute('data-overview',overview);
    const zoom=stage.current?.querySelector('[data-canvas-zoom]');
    const percent=`${Math.round(view.scale*100)}%`;if(zoom&&zoom.textContent!==percent)zoom.textContent=percent;
    const note=stage.current?.querySelector<HTMLElement>('.canvas-overview-note');
    if(note&&note.hidden!==(view.scale>=.65))note.hidden=view.scale>=.65;
    // Frame markers depend on zoom. Refresh them once after scaling settles,
    // without rebuilding the scene on each pan/pinch/wheel input.
    if(lastScale.current!==view.scale){lastScale.current=view.scale;if(scaleTimer.current!==null)clearTimeout(scaleTimer.current);scaleTimer.current=setTimeout(()=>{scaleTimer.current=null;refreshScale(n=>n+1);},120);}
  },callback=>requestAnimationFrame(callback),id=>cancelAnimationFrame(id));
  const viewport=controller.current;
  const endPan=()=>{if(!panBase.current)return;restorePan();viewport.paint();};
  const beginPan=()=>{
    const el=svg.current,world=el?.querySelector<SVGGElement>('[data-world]');
    if(!el||!world||panBase.current||stage.current?.querySelector('[data-layout-cover]'))return;
    const host=el.parentElement;if(!host||getComputedStyle(host).transform!=='none')return;
    const box=world.getBBox(),view=viewport.current.current,scale=view.scale,dpr=devicePixelRatio||1;
    // Keep extreme zoom on the live SVG path instead of allocating a giant
    // texture. Zoom itself also stays live, preserving vector stroke widths.
    const left=view.x+box.x*scale,top=view.y+box.y*scale,right=left+box.width*scale,bottom=top+box.height*scale;
    if((Math.max(el.clientWidth,right)-Math.min(0,left)+16)*dpr>4096||(Math.max(el.clientHeight,bottom)-Math.min(0,top)+16)*dpr>4096)return;
    world.dispatchEvent(new CustomEvent('qinglan-viewport-change',{bubbles:true}));
    viewport.paint();panBackdrop.current=suspendCanvasBackdrops();inputMatrix.current=el.getScreenCTM()?.inverse()||null;
    panBase.current={...viewport.current.current};panStyle.current={overflow:el.style.overflow,willChange:host.style.willChange,transformOrigin:host.style.transformOrigin};
    el.style.overflow='visible';host.style.willChange='transform';host.style.transformOrigin='0px 0px';
  };
  // Other controls may render the SVG; keep its transform in sync without
  // causing a second React render or rerunning the typography effects.
  useLayoutEffect(()=>{
    viewport.paint();
    stage.current?.setAttribute('data-scene-commits',String(++sceneCommits.current));
  });
  useLayoutEffect(()=>()=>{restorePan();viewport.dispose();if(scaleTimer.current!==null)clearTimeout(scaleTimer.current);},[viewport]);
  return {stage,svg,viewRef:viewport.current,setView:viewport.set,beginPan,endPan,inputMatrix};
}

export interface ResponsiveCanvasViewportOptions {
 stage:{current:HTMLDivElement|null};viewRef:{current:CanvasView};setView:(view:CanvasView)=>void;endPan:()=>void;
 phone:boolean;geometryKey:string;fitForSize:CanvasScreenFit;
}

/** Keep the initial phone fit, then adapt once per settled screen transition.
 * This replaces the competing unconditional-fit and desktop-only observers. */
export function useResponsiveCanvasViewport(options:ResponsiveCanvasViewportOptions){
 const latest=useRef(options);latest.current=options;
 const reset=useRef<(()=>void)|null>(null);
 useLayoutEffect(()=>{
  const host=options.stage.current;if(!host)return;
  const measure=():CanvasScreenSize=>({width:host.clientWidth,height:host.clientHeight,pixelRatio:devicePixelRatio||1});
  const screens=createCanvasScreenViews(measure());let previous=measure(),lastPhone=latest.current.phone;
  let timer:ReturnType<typeof setTimeout>|null=null,changing=false,disposed=false;
  const emit=(name:string,detail:unknown)=>host.dispatchEvent(new CustomEvent(name,{bubbles:true,detail}));
  const settle=(reason:string)=>{if(changing){changing=false;emit('qinglan-viewport-resize-settled',{...measure(),reason});}};
  const cancel=()=>{if(timer!==null)clearTimeout(timer);timer=null;};
  const commit=()=>{
   timer=null;if(disposed)return;const next=measure(),state=latest.current;
   if(next.width<=0||next.height<=0){settle('unavailable');return;}
   const keyboard=isCanvasKeyboardResize(screens.size(),next,!!document.activeElement?.matches('input,textarea,[contenteditable="true"]'));
   if(state.phone&&!keyboard){const result=screens.resize(next,state.viewRef.current,state.fitForSize);if(result.changed){state.endPan();state.setView(result.view);}}
   else if(!state.phone&&!lastPhone)state.setView({...state.viewRef.current,x:state.viewRef.current.x+(next.width-previous.width)/2,y:state.viewRef.current.y+(next.height-previous.height)/2});
   lastPhone=state.phone;previous=next;settle(keyboard?'keyboard':'screen');
  };
  const queue=()=>{
   if(disposed)return;const next=measure();cancel();if(next.width<=0||next.height<=0)return;
   const state=latest.current,keyboard=state.phone&&isCanvasKeyboardResize(screens.size(),next,!!document.activeElement?.matches('input,textarea,[contenteditable="true"]'));
   if(keyboard){settle('keyboard');return;}
   const old=state.phone?screens.size():previous;
   if(old&&canvasScreenKey(old)===canvasScreenKey(next)){settle('unchanged');return;}
   if(!changing){changing=true;state.endPan();emit('qinglan-viewport-change',{reason:'screen-resize'});emit('qinglan-viewport-resize-start',{from:old,to:next});}
   timer=setTimeout(commit,120);
  };
  const observer=new ResizeObserver(queue);observer.observe(host);
  const visibility=()=>{if(document.visibilityState==='hidden'){cancel();settle('background');}else queue();};
  window.addEventListener('qinglan-native-configuration',queue);document.addEventListener('visibilitychange',visibility);
  reset.current=()=>{cancel();screens.reset(measure());previous=measure();lastPhone=latest.current.phone;settle('layout');};
  return()=>{disposed=true;cancel();observer.disconnect();window.removeEventListener('qinglan-native-configuration',queue);document.removeEventListener('visibilitychange',visibility);reset.current=null;settle('dispose');};
 },[options.stage,options.viewRef]);
 useLayoutEffect(()=>{reset.current?.();},[options.phone,options.geometryKey]);
}
