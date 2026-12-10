/** Old Android WebViews report SVG ink bounds in ResizeObserver.contentRect.
 * Upright text can change those bounds without resizing the actual viewport. */
export function observeCanvasViewportResize(svg:SVGSVGElement,onResize:()=>void){
 const size=()=>{if(!svg.getClientRects().length)return {width:0,height:0};const css=getComputedStyle(svg);return {width:parseFloat(css.width)||svg.clientWidth,height:parseFloat(css.height)||svg.clientHeight};};
 let previous=size();
 const observer=new ResizeObserver(()=>{const next=size();if(next.width===previous.width&&next.height===previous.height)return;previous=next;onResize();});
 observer.observe(svg);return observer;
}
