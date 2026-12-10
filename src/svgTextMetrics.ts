/** getBBox excludes an element's own transform. Reuse text ink metrics while
 * still measuring groups/panels live. All typography and tspan geometry enter
 * the key; fitted transforms and diagnostic data attributes do not. */
type Box={x:number;y:number;width:number;height:number};
const cache=new Map<string,Box>();
let fonts:FontFaceSet|undefined;
export function measureSvgBox(el:SVGGraphicsElement):Box{
 if(el.tagName.toLowerCase()!=='text')return el.getBBox();
 if(typeof document!=='undefined'&&document.fonts&&fonts!==document.fonts){
  fonts=document.fonts;fonts.addEventListener('loadingdone',()=>cache.clear());
 }
 const style=getComputedStyle(el);
 const attrs=[...el.attributes].filter(a=>!a.name.startsWith('data-')&&a.name!=='style'&&a.name!=='transform').map(a=>[a.name,a.value]);
 const key=JSON.stringify([attrs,el.innerHTML,style.fontFamily,style.fontSize,style.fontWeight,style.fontStyle,style.fontStretch,style.letterSpacing,style.wordSpacing,style.fontKerning,style.fontVariant,style.textTransform,style.writingMode]);
 const known=cache.get(key);if(known)return known;
 const b=el.getBBox(),box={x:b.x,y:b.y,width:b.width,height:b.height};
 // Detached, hidden or not-yet-loaded text must never poison the cache.
 if(box.width&&box.height&&(!fonts||fonts.status==='loaded')){
  cache.set(key,box);if(cache.size>4096)cache.delete(cache.keys().next().value!);
 }
 return box;
}
