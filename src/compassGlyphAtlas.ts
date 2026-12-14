import {throwIfWorkAborted} from './abortWork';
import type {CanvasFacingTarget,CanvasTextFacingController} from './canvasTextFacing';
import {yieldCompassWork} from './compassWorkYield';
import {compassSnapshotFontCss,compassSnapshotResource,type CompassSnapshotOptions} from './compassSnapshotSurface';

const atlasNs='http://www.w3.org/2000/svg';
export interface CompassGlyphSprite {id:string;center:{x:number;y:number};x:number;y:number;width:number;height:number;displayWidth:number;displayHeight:number;anchorX:number;anchorY:number;}
export interface CompassGlyphAtlas {canvas:HTMLCanvasElement;sprites:readonly CompassGlyphSprite[];pixelRatio:number;dispose:()=>void;}
export interface CompassGlyphLease {atlas:CompassGlyphAtlas;targets:readonly CanvasFacingTarget[];width:number;height:number;bearing:number;dispose:()=>void;}
export interface CompassMotionFacingHandoff {face:CanvasTextFacingController;atlas:CompassGlyphAtlas;targets:readonly CanvasFacingTarget[];canvas:HTMLCanvasElement;width:number;height:number;bearing:number;isCurrent:()=>boolean;accepted:boolean;}
const retiredGlyphs=new WeakMap<SVGSVGElement,{lease:CompassGlyphLease;timer:ReturnType<typeof setTimeout>}>();
const glyphHitResolvers=new WeakMap<SVGSVGElement,(clientX:number,clientY:number)=>SVGElement|null>();
export function registerCompassGlyphHitResolver(svg:SVGSVGElement,resolve:(clientX:number,clientY:number)=>SVGElement|null){glyphHitResolvers.set(svg,resolve);return()=>{if(glyphHitResolvers.get(svg)===resolve)glyphHitResolvers.delete(svg);};}
export function resolveCompassGlyphHit(svg:SVGSVGElement|null,clientX:number,clientY:number):SVGElement|null{return svg?glyphHitResolvers.get(svg)?.(clientX,clientY)||null:null;}
/** Synchronous chart capture can take the warm atlas before the old scene ends. */
export function retireCompassGlyphLease(svg:SVGSVGElement,value:Omit<CompassGlyphLease,'dispose'>){
 const old=retiredGlyphs.get(svg);if(old){clearTimeout(old.timer);old.lease.dispose();}
 let released=false;const lease:CompassGlyphLease={...value,dispose(){if(released)return;released=true;if(retiredGlyphs.get(svg)?.lease===lease)retiredGlyphs.delete(svg);value.atlas.dispose();}};
 const timer=setTimeout(()=>lease.dispose(),0);retiredGlyphs.set(svg,{lease,timer});
}
export function takeCompassGlyphLease(svg:SVGSVGElement){const entry=retiredGlyphs.get(svg);if(!entry)return null;clearTimeout(entry.timer);retiredGlyphs.delete(svg);return entry.lease;}
interface PackedGlyph {target:CanvasFacingTarget;x:number;y:number;width:number;height:number;}
const atlasAbort=(options:CompassSnapshotOptions)=>{throwIfWorkAborted(options.signal);if(options.isCurrent&&!options.isCurrent())throw new Error('文字已经更新');};
function packGlyphs(targets:readonly CanvasFacingTarget[],ratio:number,side:number){
 let x=0,y=0,row=0;const entries:PackedGlyph[]=[];
 for(const target of targets){
  const width=Math.ceil(target.localBounds.width*target.scale.x*ratio)+6,height=Math.ceil(target.localBounds.height*target.scale.y*ratio)+6;
  if(width>side||height>4096)throw new Error('当前放大比例不适合文字缓存');
  if(x+width>side){x=0;y+=row;row=0;}entries.push({target,x,y,width,height});x+=width;row=Math.max(row,height);
 }
 return {entries,width:side,height:Math.max(1,y+row)};
}
/** One atlas upload; heading frames only copy bounded glyph rectangles. */
export async function createCompassGlyphAtlas(targets:readonly CanvasFacingTarget[],options:CompassSnapshotOptions={}):Promise<CompassGlyphAtlas>{
 atlasAbort(options);const ratio=Math.min(3,Math.max(1,options.pixelRatio??devicePixelRatio??1));
 let packed=packGlyphs(targets,ratio,targets.some(t=>Math.ceil(t.localBounds.width*t.scale.x*ratio)+6>2048)?4096:2048);if(packed.height>4096)packed=packGlyphs(targets,ratio,4096);if(packed.height>4096)throw new Error('当前文字缓存尺寸超出范围');
 const root=document.createElementNS(atlasNs,'svg');root.setAttribute('xmlns',atlasNs);root.setAttribute('width',String(packed.width));root.setAttribute('height',String(packed.height));
 root.setAttribute('viewBox',`0 0 ${packed.width} ${packed.height}`);
 const families=new Set<string>(),sprites:CompassGlyphSprite[]=[];
 let batchStarted=performance.now();
 for(let index=0;index<packed.entries.length;index++){
  if(index&&index%8===0&&performance.now()-batchStarted>=4){await yieldCompassWork();atlasAbort(options);batchStarted=performance.now();}
  const {target,x,y,width,height}=packed.entries[index],glyph=target.element.cloneNode(true) as SVGElement,bounds=target.localBounds;
  glyph.removeAttribute('id');glyph.removeAttribute('transform');glyph.removeAttribute('data-compass-facing-glyph');
  for(const [name,value] of Object.entries(target.styles))if(value)glyph.style.setProperty(name,value,'important');
  glyph.style.setProperty('transform','none','important');glyph.style.setProperty('visibility','visible','important');glyph.style.setProperty('display','inline','important');
  if(target.styles['font-family'])families.add(target.styles['font-family']);
  if(glyph.tagName.toLowerCase()==='image'){
   const href=glyph.getAttribute('href');if(href)glyph.setAttribute('href',await compassSnapshotResource(href,target.element.baseURI,options));
  }
  const group=document.createElementNS(atlasNs,'g');group.setAttribute('transform',`translate(${x+3-bounds.x*target.scale.x*ratio} ${y+3-bounds.y*target.scale.y*ratio}) scale(${target.scale.x*ratio} ${target.scale.y*ratio})`);group.appendChild(glyph);root.appendChild(group);
  sprites.push({id:target.id,center:target.center,x,y,width,height,displayWidth:width/ratio,displayHeight:height/ratio,anchorX:3/ratio+bounds.width*target.scale.x/2,anchorY:3/ratio+bounds.height*target.scale.y/2});
 }
 const fonts=await compassSnapshotFontCss(families,options);if(fonts){const style=document.createElementNS(atlasNs,'style');style.textContent=fonts;root.prepend(style);}
 atlasAbort(options);const canvas=document.createElement('canvas');canvas.width=packed.width;canvas.height=packed.height;
 const context=canvas.getContext('2d',{alpha:true});if(!context)throw new Error('文字缓存不可用');
 const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(root)],{type:'image/svg+xml;charset=utf-8'}));
 try{const image=new Image();image.src=url;await image.decode();atlasAbort(options);context.drawImage(image,0,0);}catch(error){canvas.width=canvas.height=0;throw error;}finally{URL.revokeObjectURL(url);}
 let disposed=false;return {canvas,sprites,pixelRatio:ratio,dispose(){if(disposed)return;disposed=true;canvas.remove();canvas.width=canvas.height=0;}};
}
/** The viewport clip turns with the chart; each character stays screen upright. */
export function paintCompassGlyphAtlas(context:CanvasRenderingContext2D,atlas:CompassGlyphAtlas,bearing:number,width:number,height:number,limit=atlas.sprites.length){
 const ratioX=context.canvas.width/width,ratioY=context.canvas.height/height,angle=bearing*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle),cx=width/2,cy=height/2;
 context.setTransform(ratioX,0,0,ratioY,0,0);context.clearRect(0,0,width,height);context.save();context.beginPath();
 for(const [i,[x,y]] of [[0,0],[width,0],[width,height],[0,height]].entries()){const dx=x-cx,dy=y-cy,rx=cx+c*dx-s*dy,ry=cy+s*dx+c*dy;if(i)context.lineTo(rx,ry);else context.moveTo(rx,ry);}context.closePath();context.clip();
 for(let index=0;index<limit;index++){
  const sprite=atlas.sprites[index%atlas.sprites.length];if(!sprite)break;
  const dx=sprite.center.x-cx,dy=sprite.center.y-cy,x=cx+c*dx-s*dy-sprite.anchorX,y=cy+s*dx+c*dy-sprite.anchorY;
  if(x+sprite.displayWidth<0||y+sprite.displayHeight<0||x>width||y>height)continue;
  context.drawImage(atlas.canvas,sprite.x,sprite.y,sprite.width,sprite.height,x,y,sprite.displayWidth,sprite.displayHeight);
 }
 context.restore();
}
/** Prefer a real glyph box to the transparent atlas margin of another glyph. */
export function hitCompassGlyph(atlas:CompassGlyphAtlas,bearing:number,width:number,height:number,x:number,y:number){
 const angle=bearing*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle),cx=width/2,cy=height/2,dx=x-cx,dy=y-cy,sourceX=cx+c*dx+s*dy,sourceY=cy-s*dx+c*dy;
 if(sourceX<0||sourceY<0||sourceX>width||sourceY>height)return -1;
 let nearest=-1,distance=Infinity;
 const pad=3/atlas.pixelRatio;
 for(let i=atlas.sprites.length-1;i>=0;i--){
  const g=atlas.sprites[i],ox=g.center.x-cx,oy=g.center.y-cy;
  const dx=Math.abs(x-(cx+c*ox-s*oy)),dy=Math.abs(y-(cy+s*ox+c*oy));
  if(dx>g.anchorX||dy>g.anchorY)continue;
  const inside=dx<=g.anchorX-pad&&dy<=g.anchorY-pad;
  const score=(inside?0:1)+Math.min(1,(dx*dx+dy*dy)/(g.anchorX*g.anchorX+g.anchorY*g.anchorY));
  if(score<distance){nearest=i;distance=score;}
 }
 return nearest;
}
