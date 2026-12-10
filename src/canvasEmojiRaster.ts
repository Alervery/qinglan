// Color-font glyphs are expensive to repaint at hundreds of independently
// transformed SVG text positions. Bake each distinct decoration once, then
// reuse embedded PNGs. Chinese labels remain live, searchable SVG text.
const tiles=new Map<string,string>();
function emojiTile(value:string){
 const cached=tiles.get(value);if(cached)return cached;
 const canvas=document.createElement('canvas');
 const context=canvas.getContext('2d');if(!context)return null;
 const font='192px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
 context.font=font;
 canvas.width=Math.ceil(context.measureText(value).width)+16;canvas.height=256;
 context.font=font;context.textBaseline='alphabetic';context.fillStyle='#222';
 context.fillText(value,8,200);
 const url=canvas.toDataURL('image/png');tiles.set(value,url);return url;
}

export function rasterizeCanvasEmoji(world:SVGGElement,skip=new Set<string>()){
 // Read every glyph position before changing text runs, avoiding a read/write
 // layout flush for every one of the hundreds of decorations.
 const glyphs=[...world.querySelectorAll<SVGTSpanElement>('[data-canvas-emoji]')].flatMap(span=>{
  if(skip.has(span.closest('[data-ring-id]')?.getAttribute('data-ring-id')||''))return [];
  const text=span.closest('text'),parent=text?.parentElement as unknown as SVGGraphicsElement|null;
  const matrix=span.getCTM(),parentMatrix=parent?.getCTM();
  if(!parent||!matrix||!parentMatrix)return [];
  const box=span.getBBox(),value=span.textContent||'',url=emojiTile(value);
  return box.width&&box.height&&url?[{span,parent,box,url,matrix:parentMatrix.inverse().multiply(matrix)}]:[];
 });
 for(const {span,parent,box,url,matrix} of glyphs){
  const image=document.createElementNS('http://www.w3.org/2000/svg','image');
  image.setAttribute('data-canvas-emoji-image',span.getAttribute('data-canvas-emoji')!);
  image.setAttribute('data-term-name',span.getAttribute('data-term-name')||'');
  image.setAttribute('aria-hidden','true');image.setAttribute('href',url);
  image.setAttribute('x',String(box.x));image.setAttribute('y',String(box.y));
  image.setAttribute('width',String(box.width));image.setAttribute('height',String(box.height));
  image.setAttribute('preserveAspectRatio','none');
  image.setAttribute('transform',`matrix(${matrix.a} ${matrix.b} ${matrix.c} ${matrix.d} ${matrix.e} ${matrix.f})`);
  // A non-breaking space preserves the exact advance for following text.
  // Its visible decoration is the cached image at the measured glyph bounds.
  span.textContent='\u00a0';span.setAttribute('textLength',String(box.width));span.setAttribute('lengthAdjust','spacingAndGlyphs');
  parent.appendChild(image);
 }
}
