export type CanvasDisplayMode='desktop'|'mobile';
export function mobileCanvasShape(value:unknown):'circle'|'octagon'|'square'{return value==='circle'||value==='square'?value:'octagon';}

/** A compact desktop window is still a desktop. An explicit per-tab link wins
 * over device defaults, so previewing the phone UI cannot replace the PC UI. */
export function resolveCanvasDisplay(search:string,narrow:boolean,coarsePointer:boolean):CanvasDisplayMode{
 const view=new URLSearchParams(search).get('view');
 return view==='desktop'||view==='mobile'?view:narrow&&coarsePointer?'mobile':'desktop';
}
export function canvasDisplayUrl(href:string,mode:CanvasDisplayMode){
 const url=new URL(href);url.searchParams.set('view',mode);
 return url.pathname+url.search+url.hash;
}
