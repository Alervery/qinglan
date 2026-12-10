import {throwIfWorkAborted} from './abortWork';
/** A settled SVG viewport, frozen into one bounded transparent texture.
 * This helper never owns heading, observers, chart calculation or visibility. */
import {yieldCompassWork} from './compassWorkYield';
export interface CompassSnapshotOptions {
 pixelRatio?:number;
 maxSide?:number;
 signal?:AbortSignal;
 /** Prepare during idle time without holding the input thread for the whole SVG. */
 cooperative?:boolean;
 /** Text is drawn separately when every character must face the screen. */
 omitText?:boolean;
 /** The caller can reject a result after its chart/settings generation changes. */
 isCurrent?:()=>boolean;
}
export interface CompassSnapshotSurface {
 canvas:HTMLCanvasElement;
 width:number;height:number;
 pixelWidth:number;pixelHeight:number;pixelRatio:number;
 capturedAt:number;
 dispose:()=>void;
}
const presentation=['color','fill','fill-opacity','fill-rule','stroke','stroke-width','stroke-opacity','stroke-linecap','stroke-linejoin','stroke-miterlimit','stroke-dasharray','stroke-dashoffset','vector-effect','paint-order','opacity','display','visibility','overflow','clip-path','clip-rule','mask','mask-type','filter','color-interpolation','color-interpolation-filters','image-rendering','shape-rendering','transform','transform-origin','transform-box'];
const typography=['font-family','font-size','font-weight','font-style','font-stretch','font-variant','font-kerning','font-feature-settings','font-variation-settings','letter-spacing','word-spacing','text-anchor','dominant-baseline','alignment-baseline','baseline-shift','writing-mode','text-orientation','text-decoration','text-decoration-color','text-decoration-line','text-decoration-style','white-space','direction','unicode-bidi','text-rendering'];
const geometry:Record<string,string[]>={path:['d'],rect:['x','y','width','height','rx','ry'],circle:['cx','cy','r'],ellipse:['cx','cy','rx','ry'],image:['x','y','width','height'],stop:['stop-color','stop-opacity'],feflood:['flood-color','flood-opacity'],fediffuselighting:['lighting-color'],fespecularlighting:['lighting-color']};
const ignored='metadata,style,script,animate,animateTransform,animateMotion,set,[data-layout-cover],[data-motion-cover],[data-motion-proxy-copy],[data-ui="motion-ghosts"],[data-ui="layout-status"],[data-compass-snapshot-exclude]';
const standaloneDefaults:Record<string,string>={opacity:'1',filter:'none','clip-path':'none',mask:'none',transform:'none','vector-effect':'none',display:'inline'};
const abort=(options:CompassSnapshotOptions)=>{throwIfWorkAborted(options.signal);if(options.isCurrent&&!options.isCurrent())throw new Error('宫盘已更新，请重新准备显示纹理');};
function settled(svg:SVGSVGElement){
 const world=svg.querySelector<SVGGElement>('[data-world]'),host=svg.closest('.infinite-stage')||svg.parentElement;
 if(!world||world.dataset.layoutPreparing==='true'||world.dataset.motionPreparing==='true'||Number(world.dataset.motionActive||0)>0||host?.querySelector('[data-layout-cover],[data-ui="motion-proxy"],[data-ui="layout-cover-root"]'))throw new Error('宫盘尚未落位，暂不能捕获显示纹理');
 if(getComputedStyle(world).visibility==='hidden')throw new Error('宫盘当前不可见');
 return world;
}
function stamp(svg:SVGSVGElement){const w=settled(svg),css=getComputedStyle(svg);return [css.width,css.height,svg.clientWidth,svg.clientHeight,w.getAttribute('transform'),svg.closest('.infinite-stage')?.getAttribute('data-scene-commits'),w.dataset.motionStarts,w.dataset.auspiceFingerprint,w.dataset.layoutWorkMs,w.childElementCount].join('|');}
function fragmentUrls(value:string,base:string){
 return value.replace(/url\(\s*(['"]?)(.*?)\1\s*\)/g,(all,_quote:string,href:string)=>{
  if(href.startsWith('#'))return `url(${href})`;
  try{const u=new URL(href,base),b=new URL(base);if(u.hash&&u.origin===b.origin&&u.pathname===b.pathname&&u.search===b.search)return `url(${u.hash})`;}catch{}
  return all;
 });
}
async function resource(href:string,base:string,options:CompassSnapshotOptions){
 if(href.startsWith('data:'))return href;
 const url=new URL(href,base);
 if(url.origin!==location.origin||!['http:','https:','blob:'].includes(url.protocol))throw new Error('显示素材不是可读取的本地资源：'+url.pathname);
 abort(options);const response=await fetch(url,{signal:options.signal,credentials:'same-origin'});if(!response.ok)throw new Error('显示素材读取失败：'+url.pathname);
 const blob=await response.blob();abort(options);
 return await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('显示素材无法内嵌'));reader.readAsDataURL(blob);});
}
const fontName=(value:string)=>value.trim().replace(/^['"]|['"]$/g,'').toLowerCase();
const strokeScales=new Map<string,Promise<number>>();
/** Android WebView and desktop SVG-image paint can use different pixel units
 * for non-scaling strokes. Measure this actual raster path before copying them. */
export function compassSnapshotStrokeScale(ratio:number){
 const key=ratio.toFixed(6)+'|'+devicePixelRatio;let known=strokeScales.get(key);if(known)return known;
 known=(async()=>{
  const size=Math.max(16,Math.round(40*ratio)),canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const context=canvas.getContext('2d',{alpha:true});if(!context)return 1;
  const logical=size/ratio,url=URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="${logical}" height="${logical}" style="width:${logical}px;height:${logical}px"><path d="M${logical/2} ${logical/8}V${logical*7/8}" fill="none" stroke="red" stroke-width="4" vector-effect="non-scaling-stroke"/></svg>`],{type:'image/svg+xml;charset=utf-8'}));
  try{const image=new Image();image.src=url;await image.decode();context.drawImage(image,0,0,size,size);const row=context.getImageData(0,Math.floor(size/2),size,1).data;let coverage=0;for(let x=0;x<row.length;x+=4)coverage+=row[x+3]/255;const factor=coverage>0?4*ratio/coverage:1;return Math.abs(factor-1)<.02?1:factor;}
  finally{URL.revokeObjectURL(url);canvas.width=canvas.height=0;}
 })();strokeScales.set(key,known);return known;
}
async function embeddedFonts(used:Set<string>,options:CompassSnapshotOptions){
 const rules:{rule:CSSFontFaceRule;base:string}[]=[];
 const walk=(list:CSSRuleList,base:string)=>{for(const rule of Array.from(list)){if(rule.type===CSSRule.FONT_FACE_RULE){const face=rule as CSSFontFaceRule;if(used.has(fontName(face.style.fontFamily)))rules.push({rule:face,base});}else if('cssRules' in rule){try{walk((rule as CSSGroupingRule).cssRules,base);}catch{}}}};
 for(const sheet of Array.from(document.styleSheets)){try{walk(sheet.cssRules,sheet.href||document.baseURI);}catch{/* A cross-origin loaded webfont is checked below instead of silently substituted. */}}
 const available=new Set(rules.map(({rule})=>fontName(rule.style.fontFamily)));
 document.fonts?.forEach(face=>{if(used.has(fontName(face.family))&&!available.has(fontName(face.family)))throw new Error('当前网页字体无法内嵌，请使用本机字体后重试');});
 const output:string[]=[];
 for(const {rule,base} of rules){
  let src=rule.style.getPropertyValue('src');const urls=[...src.matchAll(/url\(\s*(['"]?)(.*?)\1\s*\)/g)];
  for(const match of urls)src=src.replace(match[0],`url("${await resource(match[2],base,options)}")`);
  const declarations=Array.from(rule.style).filter(name=>name!=='src').map(name=>`${name}:${rule.style.getPropertyValue(name)};`).join('');
  output.push(`@font-face{${declarations}src:${src};}`);
 }
 return output.join('\n');
}
export function compassSnapshotFontCss(families:Iterable<string>,options:CompassSnapshotOptions={}){return embeddedFonts(new Set([...families].flatMap(value=>value.split(',').map(fontName))),options);}
export function compassSnapshotResource(href:string,base:string,options:CompassSnapshotOptions={}){return resource(href,base,options);}

export async function captureCompassSnapshotSurface(svg:SVGSVGElement|null=document.querySelector<SVGSVGElement>('.canvas-viewport > svg'),options:CompassSnapshotOptions={}):Promise<CompassSnapshotSurface>{
 if(!svg)throw new Error('没有可捕获的当前宫盘');
 abort(options);settled(svg);await document.fonts?.ready;abort(options);
 const before=stamp(svg),rootStyle=getComputedStyle(svg),width=parseFloat(rootStyle.width)||svg.clientWidth,height=parseFloat(rootStyle.height)||svg.clientHeight;
 if(!width||!height)throw new Error('宫盘显示区域尺寸无效');
 const ratio=Math.min(3,Math.max(.25,options.pixelRatio??Math.min(devicePixelRatio||1,2))),maxSide=Math.min(4096,Math.max(256,options.maxSide??2048));
 const scale=Math.min(ratio,maxSide/width,maxSide/height),pixelWidth=Math.max(1,Math.round(width*scale)),pixelHeight=Math.max(1,Math.round(height*scale));
 const strokeScale=await compassSnapshotStrokeScale(scale);abort(options);
 const clone=svg.cloneNode(true) as SVGSVGElement,originals=[svg,...svg.querySelectorAll<SVGElement>('*')],copies=[clone,...clone.querySelectorAll<SVGElement>('*')],usedFonts=new Set<string>();
 const rootTransform=rootStyle.transform,rootOrigin=rootStyle.transformOrigin,rootBox=rootStyle.transformBox;
 // Discarded text/metadata consumes no scheduling budget. The image has no
 // page CSS/animation after baking, so non-inherited defaults need no copy.
 let batchStarted=performance.now();
 for(let index=0;index<originals.length;index++){
  const source=originals[index];
  const copy=copies[index],tag=source.tagName.toLowerCase();
  if(source.closest(ignored)){copy.remove();continue;}
  if(options.omitText&&(source.closest('text,[data-compass-facing-owned]')||source.matches('image[data-canvas-emoji-image]'))){copy.remove();continue;}
  if(options.cooperative&&index%8===0&&performance.now()-batchStarted>=4){await yieldCompassWork();abort(options);batchStarted=performance.now();}
  const css=getComputedStyle(source);
  copy.removeAttribute('style');copy.removeAttribute('transform');
  const properties=[...presentation,...(tag==='text'||tag==='tspan'||tag==='textpath'?typography:[]),...(geometry[tag]||[])];
  for(const property of properties){const value=css.getPropertyValue(property);if(value&&value===standaloneDefaults[property]){copy.removeAttribute(property);continue;}if(value)copy.style.setProperty(property,fragmentUrls(value,source.baseURI),'important');}
  if(strokeScale!==1&&css.vectorEffect==='non-scaling-stroke')for(const property of ['stroke-width','stroke-dasharray','stroke-dashoffset']){
   const value=css.getPropertyValue(property);if(value&&value!=='none')copy.style.setProperty(property,value.replace(/-?(?:\d*\.)?\d+(?:e[-+]?\d+)?(?:px)?/gi,part=>String(parseFloat(part)*strokeScale)+'px'),'important');
  }
  for(const attribute of [...copy.attributes])if(attribute.name.startsWith('data-'))copy.removeAttribute(attribute.name);
  if(tag==='text'||tag==='tspan')for(const name of css.fontFamily.split(','))usedFonts.add(fontName(name));
 }
 clone.querySelectorAll(ignored).forEach(node=>node.remove());
 clone.setAttribute('xmlns','http://www.w3.org/2000/svg');clone.setAttribute('width',String(width));clone.setAttribute('height',String(height));
 // Keep the existing viewBox (including its absence), world translate/scale,
 // and every nested viewport. Only the outer CSS box belongs on the texture.
 for(const [name,value] of Object.entries({width:`${width}px`,height:`${height}px`,transform:'none',overflow:'hidden',background:'transparent',margin:'0',padding:'0',border:'0'}))clone.style.setProperty(name,value,'important');
 const fontCss=await embeddedFonts(usedFonts,options);if(fontCss){const style=document.createElementNS('http://www.w3.org/2000/svg','style');style.textContent=fontCss;clone.prepend(style);}
 const resources=new Map<string,Promise<string>>();
 await Promise.all(Array.from(clone.querySelectorAll<SVGImageElement>('image')).map(async image=>{
  const href=image.getAttribute('href')||image.getAttributeNS('http://www.w3.org/1999/xlink','href');if(!href)return;
  const key=new URL(href,svg.baseURI).href;let pending=resources.get(key);if(!pending){pending=resource(href,svg.baseURI,options);resources.set(key,pending);}
  const data=await pending;image.setAttribute('href',data);if(image.hasAttributeNS('http://www.w3.org/1999/xlink','href'))image.setAttributeNS('http://www.w3.org/1999/xlink','href',data);
 }));
 abort(options);if(before!==stamp(svg))throw new Error('宫盘在捕获期间发生变化，请落位后重试');
 const canvas=document.createElement('canvas');canvas.width=pixelWidth;canvas.height=pixelHeight;
 Object.assign(canvas.style,{position:'absolute',inset:'0',width:`${width}px`,height:`${height}px`,boxSizing:'content-box',margin:'0',padding:'0',border:'0',pointerEvents:'none',transform:rootTransform,transformOrigin:rootOrigin,transformBox:rootBox});
 canvas.dataset.compassSnapshotSurface='true';canvas.setAttribute('aria-hidden','true');
 const context=canvas.getContext('2d',{alpha:true});if(!context)throw new Error('当前设备不能创建宫盘显示纹理');
 const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml;charset=utf-8'}));
 try{const image=new Image();image.src=url;await image.decode();abort(options);if(before!==stamp(svg))throw new Error('宫盘已更新，请重新捕获');context.drawImage(image,0,0,pixelWidth,pixelHeight);}catch(error){canvas.width=canvas.height=0;throw error;}finally{URL.revokeObjectURL(url);}
 let disposed=false;
 return {canvas,width,height,pixelWidth,pixelHeight,pixelRatio:scale,capturedAt:performance.now(),dispose:()=>{if(disposed)return;disposed=true;canvas.remove();canvas.width=canvas.height=0;}};
}
