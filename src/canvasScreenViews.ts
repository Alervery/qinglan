import type {CanvasView} from './canvasViewport';

export interface CanvasScreenSize {width:number;height:number;pixelRatio:number;}
export type CanvasScreenFit=(width:number,height:number)=>CanvasView;
const valid=(size:CanvasScreenSize)=>Number.isFinite(size.width)&&Number.isFinite(size.height)&&size.width>0&&size.height>0;
export const canvasScreenKey=(size:CanvasScreenSize)=>[size.width,size.height,Math.round(size.pixelRatio*1000)/1000].join('x');

/** Preserve the viewed world point and zoom relative to that screen's full fit. */
export function projectCanvasScreenView(view:CanvasView,from:CanvasScreenSize,to:CanvasScreenSize,fit:CanvasScreenFit):CanvasView{
 const previous=fit(from.width,from.height),next=fit(to.width,to.height);
 const zoom=view.scale/previous.scale,scale=next.scale*zoom;
 const focusX=(from.width/2-view.x)/view.scale,focusY=(from.height/2-view.y)/view.scale;
 return {x:to.width/2-focusX*scale,y:to.height/2-focusY*scale,scale};
}

/** Inner/cover screens each keep the exact last view. Intermediate resize frames
 * are coalesced by the hook before they reach this cache. */
export function createCanvasScreenViews(initial:CanvasScreenSize){
 let current=valid(initial)?initial:null;
 const views=new Map<string,CanvasView>();
 return {
  size:()=>current,
  reset(size:CanvasScreenSize){current=valid(size)?size:null;views.clear();},
  resize(next:CanvasScreenSize,view:CanvasView,fit:CanvasScreenFit){
   if(!valid(next))return {view,changed:false,restored:false};
   if(current&&canvasScreenKey(current)===canvasScreenKey(next))return {view,changed:false,restored:false};
   if(current){const key=canvasScreenKey(current);views.delete(key);views.set(key,{...view});if(views.size>8)views.delete(views.keys().next().value!);}
   const saved=views.get(canvasScreenKey(next));
   const result=saved?{...saved}:current?projectCanvasScreenView(view,current,next,fit):fit(next.width,next.height);
   current={...next};return {view:result,changed:true,restored:!!saved};
  },
 };
}

/** A keyboard does not represent a new physical screen or change the saved view. */
export function isCanvasKeyboardResize(previous:CanvasScreenSize|null,next:CanvasScreenSize,focusedInput:boolean){
 return !!previous&&focusedInput&&Math.abs(next.width-previous.width)<=2&&next.height<previous.height*.78;
}
