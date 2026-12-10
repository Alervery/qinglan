import type {ScoreSupport} from './scoring/model';
import {addAuspiceFill,solarPalaces} from './auspiceFillMotion';
const ns='http://www.w3.org/2000/svg';
export type LightSupport=Omit<Pick<ScoreSupport,'id'|'name'|'palace'|'limited'|'reason'|'source'>,'binding'>&{binding:string};
export interface LightTarget {el:SVGGraphicsElement;name:string;names:string[];palace:number;binding:string;blue:boolean;red:boolean;redReasons?:string[];gold:LightSupport[];goldPrimary?:boolean;source?:'ai'|'local';reason?:string;actor?:string;branch?:string;}
type Tone='good'|'bad'|'gold'|'gold-primary';
const colors={good:['#137daf','#e6f8ff'],bad:['#bd364b','#fff0e9'],gold:['#ad7100','#fff5ce'],'gold-primary':['#ce9b30','#fff7df']};
function node(tag:string,attrs:Record<string,string|number>={}){const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el;}
function shapeFor(world:SVGGElement,t:LightTarget){
 if(t.binding!=='door'&&!(['heaven','earth'].includes(t.binding)&&['乙','丙','丁'].includes(t.name)))return null;
 const ring=t.el.closest('[data-ring-id]')?.getAttribute('data-ring-id');
 if(world.querySelector('[data-square-grid]'))return [...world.querySelectorAll<SVGGraphicsElement>('[data-auspice-cell-shape][data-auspice-ring]')].find(el=>el.getAttribute('data-auspice-ring')===ring&&Number(el.getAttribute('data-auspice-palace'))===t.palace)||null;
 return t.el.closest('[data-cell-palace]')?.querySelector<SVGGraphicsElement>(':scope > [data-auspice-cell-shape]')||null;
}
/** High-contrast term frames plus real-cell outlines; steady, without a RAF loop. */
export function buildAuspiceArtwork(world:SVGGElement,targets:LightTarget[],prefix:string,options={animate:true}){
 const layer=node('g',{'data-ui':'auspice-effects','data-auspice-mode':'steady','aria-hidden':'true','pointer-events':'none'}) as SVGGElement;
 const defs=node('defs');layer.appendChild(defs);
 for(const tone of ['good','bad','gold','gold-primary'] as const){
  const grad=node('radialGradient',{id:prefix+'-'+tone,cx:'.48',cy:'.42',r:'.72'});
  for(const [offset,color,opacity] of [[0,colors[tone][1],.16],[.62,colors[tone][0],.18],[1,colors[tone][0],.38]])grad.appendChild(node('stop',{offset:String(offset),'stop-color':String(color),'stop-opacity':Number(opacity)}));
  defs.appendChild(grad);
 }
 const counts={good:0,bad:0,gold:0},inks:Element[]=[],underlays:SVGElement[]=[],cellTargets=new Map<SVGGraphicsElement,LightTarget>(),glyphTargets:LightTarget[]=[];
 for(const t of targets){
  const shape=shapeFor(world,t);
  if(shape){const previous=cellTargets.get(shape);if(previous){previous.blue||=t.blue;previous.red||=t.red;previous.redReasons=[...new Set([...(previous.redReasons||[]),...(t.redReasons||[])])];previous.gold.push(...t.gold);previous.goldPrimary ||= t.goldPrimary;previous.names=[...new Set([...previous.names,...t.names])];}else cellTargets.set(shape,{...t,gold:[...t.gold],names:[...t.names]});}
  glyphTargets.push(t);
 }
 const screen=world.getScreenCTM(),worldMatrix=world.getCTM();if(!screen||!worldMatrix)return {layer,counts,inks,underlays};
 const inverse=screen.inverse();
 const solar=solarPalaces(targets);let fillIndex=0;
 const decorate=(t:LightTarget,g:SVGElement,scope:string,count=true)=>{
  const tone:Tone=t.gold.length?(t.goldPrimary?'gold-primary':'gold'):t.blue?'good':'bad';
  const kind=tone==='gold-primary'?'gold':tone;
  g.setAttribute('data-analysis-source',t.source||'local');g.setAttribute('data-auspice-binding',t.binding);if(t.branch)g.setAttribute('data-auspice-branch',t.branch);g.setAttribute('data-auspice-kind',kind);g.setAttribute('data-gold-emphasis',t.gold.length?(t.goldPrimary?'primary':'support'):'none');g.setAttribute('data-auspice-term',t.name);g.setAttribute('data-auspice-terms',JSON.stringify(t.names));g.setAttribute('data-auspice-palace',String(t.palace));g.setAttribute('data-auspice-scope',scope);
  const limited=t.gold.some(x=>x.limited);g.setAttribute('data-auspice-limited',String(limited));g.setAttribute('data-auspice-red',String(t.red));g.setAttribute('data-red-emphasis',t.red?'restriction':'none');g.setAttribute('data-auspice-blue',String(t.blue));
  if(t.gold.length){g.setAttribute('data-gold-score-ids',JSON.stringify([...new Set(t.gold.map(x=>x.id))]));g.setAttribute('data-gold-actor',t.actor||'client');}
  const title=node('title');title.textContent=[t.gold.map(x=>x.reason+' '+x.source).join('\n')||t.reason||t.name+' · '+(tone==='good'?'传统吉项':'传统凶项或实际限制'),...(t.redReasons||[])].filter(Boolean).join('\n');g.appendChild(title);
  if(count){counts[kind]++;if(t.red&&tone!=='bad')counts.bad++;}
  t.el.dataset.auspiceInk=kind;inks.push(t.el);
  return {tone,color:colors[tone][0],limited};
 };
 for(const [shape,t] of cellTargets){
  const container=shape.parentElement;if(!container)continue;
  const g=node('g',{'data-ui':'auspice-cell-inlay','data-auspice-shape':'cell-inlay','aria-hidden':'true','pointer-events':'none'});
  if(shape.hasAttribute('transform'))g.setAttribute('transform',shape.getAttribute('transform')!);
  const {tone,color}=decorate(t,g,'ring-cell',false);
  if(solar.has(t.palace)&&t.binding==='door'&&t.gold.length)addAuspiceFill(g,shape,prefix+'-fill-'+fillIndex++,true,options.animate);
  const copy=(attrs:Record<string,string|number>)=>{const el=shape.cloneNode(false) as SVGElement;for(const attr of [...el.attributes])if(attr.name==='id'||attr.name==='style'||attr.name.startsWith('data-'))el.removeAttribute(attr.name);el.removeAttribute('transform');for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));el.setAttribute('vector-effect','non-scaling-stroke');return el;};
  g.appendChild(copy({fill:`url(#${prefix}-${tone})`,'fill-opacity':tone==='bad' ? .33275 : .275,stroke:'none'}));
  // Keep each stroke inside its own cell. Adjacent cells can then share a boundary
  // without painting over one another. A thinner line at the boundary separates them.
  const clipId=prefix+'-cell-edge-'+fillIndex++;
  const clip=node('clipPath',{id:clipId,clipPathUnits:'userSpaceOnUse'});
  clip.appendChild(copy({fill:'#fff',stroke:'none'}));defs.appendChild(clip);
  const border=node('g',{'clip-path':`url(#${clipId})`});
  const secondaryRed=t.red&&tone!=='bad';
  const edge=(stroke:string,width:number,opacity=1,extra:Record<string,string>={})=>copy({fill:'none',stroke,'stroke-width':width,'stroke-opacity':opacity,...extra});
  border.appendChild(edge('#263b37',secondaryRed?11.5:8.5,.28));
  border.appendChild(edge('#fffef6',secondaryRed?10:7,.96));
  // A blue cell with an actual red restriction keeps both lines in distinct lanes.
  if(secondaryRed)border.appendChild(edge(colors.bad[0],8.5,1,tone==='good'?{}:{'stroke-dasharray':'3 9'}));
  border.appendChild(edge(color,5));
  border.appendChild(edge('#fffef6',1.5,.96));
  g.appendChild(border);
  // Tint the real cell above its material, below its text. Do not wash over glyphs.
  let anchor:Element|null=container.querySelector('[data-label-primary]');
  while(anchor&&anchor.parentElement!==container)anchor=anchor.parentElement;
  container.insertBefore(g,anchor);underlays.push(g);
 }
 for(const t of glyphTargets){
  // Moving stripes stay in the term frame; only the combined solar effect fills a cell.
  if(t.goldPrimary&&t.gold.length){
   const fill=node('g',{'data-ui':'auspice-cell-inlay','pointer-events':'none','aria-hidden':'true'});
   const b=t.el.getBBox(),rect=node('rect',{x:b.x-3,y:b.y-2,width:b.width+6,height:b.height+4});
   const anchor=t.el.closest('text')||t.el,parent=anchor.parentElement as unknown as SVGGraphicsElement|null;
   const matrix=parent?.getCTM()?.inverse().multiply(t.el.getCTM()!);
   if(matrix)fill.setAttribute('transform',`matrix(${matrix.a} ${matrix.b} ${matrix.c} ${matrix.d} ${matrix.e} ${matrix.f})`);
   fill.setAttribute('data-auspice-fill-scope','term');
   parent?.insertBefore(fill,anchor);addAuspiceFill(fill,rect as SVGGraphicsElement,prefix+'-fill-'+fillIndex++,false,options.animate);underlays.push(fill);
  }
  const b=t.el.getBoundingClientRect();if(!b.width||!b.height)continue;
  const sx=Math.hypot(inverse.a,inverse.b),sy=Math.hypot(inverse.c,inverse.d),p=new DOMPoint(b.x+b.width/2,b.y+b.height/2).matrixTransform(inverse),rx=(b.width/2+4)*sx,ry=(b.height/2+3)*sy;
  const g=node('g',{transform:`translate(${p.x} ${p.y})`,'data-auspice-shape':'frame'}),{color}=decorate(t,g,'term');
  const frame=(stroke:string,width:number,opacity:number)=>node('rect',{x:-rx,y:-ry,width:rx*2,height:ry*2,rx:3*sx,ry:3*sy,fill:'none',stroke,'stroke-width':width,'stroke-opacity':opacity,'vector-effect':'non-scaling-stroke'});
  // A wonder can be both a traditional blue item and a scored gold support.
  // Keep the blue edge visible outside the gold frame instead of hiding either.
  if(t.blue&&t.gold.length&&['heaven','earth'].includes(t.binding)&&['乙','丙','丁'].includes(t.name.replace(/^寄/,'')))g.appendChild(node('rect',{x:-rx-3*sx,y:-ry-3*sy,width:rx*2+6*sx,height:ry*2+6*sy,rx:4*sx,ry:4*sy,fill:'none',stroke:colors.good[0],'stroke-width':1.8,'vector-effect':'non-scaling-stroke','data-wonder-blue-outline':'true'}));
  g.appendChild(frame('#263b37',6,.24));g.appendChild(frame('#fffef8',4.5,.96));g.appendChild(frame(color,1.8,1));
  if(t.red&&color!==colors.bad[0])g.appendChild(node('circle',{cx:rx,cy:-ry,r:3*sx,fill:colors.bad[0],stroke:'#fffef8','stroke-width':1.5,'vector-effect':'non-scaling-stroke'}));
  layer.appendChild(g);
 }
 return {layer,counts,inks,underlays};
}
