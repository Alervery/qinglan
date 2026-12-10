import type {CanvasView} from './canvasViewport';

export type CelestialMobileScene='reference01'|'reference02';
export const celestialMobileScenes={
 reference01:{label:'构图一 · 左下少女与白狐',src:'/assets/celestial-mobile-reference-01-v3.svg',ratio:1,centerY:.5},
 reference02:{label:'构图二 · 左上少女与白狐',src:'/assets/celestial-mobile-reference-02-v3.svg',ratio:1,centerY:.5},
} as const;
export function validateCelestialMobileScene(value:unknown):CelestialMobileScene{return value==='reference02'?'reference02':'reference01';}

/** Match the live SVG to the empty window of the square corner illustration.
 * A CSS contain background and this calculation share one scene rectangle;
 * the chart remains uniformly scaled and art never rides on chart gestures. */
export function fitCelestialMobileView(width:number,height:number,radius:number,scene:CelestialMobileScene,square=false):CanvasView{
 const spec=celestialMobileScenes[scene],artWidth=Math.min(width,height*spec.ratio),artHeight=artWidth/spec.ratio;
 const diameter=Math.min(artWidth,artHeight)*.94*(square?1:1/Math.cos(Math.PI/8));
 return {x:width/2,y:(height-artHeight)/2+artHeight*spec.centerY,scale:Math.max(.001,Math.min(1.35,diameter/(radius*2)))};
}
