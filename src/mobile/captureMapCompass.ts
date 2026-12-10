import {createCanvasTextFacingControllerAsync,withCanvasTextFacingSource} from '../canvasTextFacing';
import {createCompassGlyphAtlas,type CompassGlyphSprite} from '../compassGlyphAtlas';
import {cloneCompassForCapture,rasterizeCompassCapture} from './captureCompass';

export interface MapCompassCapture {
 overlayDataUrl:string;overlayGlyphAtlasDataUrl:string;
 overlayGlyphs:readonly CompassGlyphSprite[];overlaySize:number;
}
/** The plate rotates on the map. Semantic glyph sprites keep their screen angle. */
export async function captureMapCompass(svg:SVGSVGElement|null=document.querySelector<SVGSVGElement>('.canvas-viewport > svg:not([data-ui]),svg.canvas-viewport:not([data-ui])')):Promise<MapCompassCapture>{
 if(!svg)throw new Error('请先打开当前宫盘，再进入地图套盘');
 const clone=await withCanvasTextFacingSource(svg,()=>cloneCompassForCapture(svg));
 const host=document.createElement('div');host.setAttribute('aria-hidden','true');
 Object.assign(host.style,{position:'fixed',left:'-100000px',top:'0',width:'1600px',height:'1600px',pointerEvents:'none'});
 host.append(clone);document.body.append(host);
 let face:Awaited<ReturnType<typeof createCanvasTextFacingControllerAsync>>|undefined,atlas:Awaited<ReturnType<typeof createCompassGlyphAtlas>>|undefined;
 try{
  face=await createCanvasTextFacingControllerAsync(clone);
  atlas=await createCompassGlyphAtlas(face.targets,{pixelRatio:1});
  const overlayGlyphAtlasDataUrl=atlas.canvas.toDataURL('image/png'),overlayGlyphs=atlas.sprites.map(sprite=>({...sprite,center:{...sprite.center}}));
  face.dispose();face=undefined;
  clone.querySelectorAll('text,image[data-canvas-emoji-image]').forEach(element=>element.remove());
  return {overlayDataUrl:await rasterizeCompassCapture(clone),overlayGlyphAtlasDataUrl,overlayGlyphs,overlaySize:1600};
 }finally{face?.dispose();atlas?.dispose();host.remove();}
}
