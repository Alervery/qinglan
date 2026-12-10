import type {LightTarget} from './auspiceArtwork';
import {appendSvgPaintAnimation,svgPaintClock} from './svgPaintAnimation';
const ns='http://www.w3.org/2000/svg';
function svg(tag:string,attrs:Record<string,string|number>={}){const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el;}
/** A real, effective primary door with an effective main three-wonder stem in the same palace. */
export function solarPalaces(targets:Pick<LightTarget,'palace'|'binding'|'goldPrimary'|'name'|'gold'>[]){
 const doors=new Set(targets.filter(t=>t.binding==='door'&&t.goldPrimary&&t.gold.some(s=>!s.limited)).map(t=>t.palace));
 return new Set(targets.filter(t=>doors.has(t.palace)&&['heaven','earth'].includes(t.binding)&&['乙','丙','丁'].includes(t.name)&&t.gold.some(s=>!s.limited)).map(t=>t.palace));
}
/** All moving paint is clipped to the cell and inserted below the original labels. */
export function addAuspiceFill(parent:SVGElement,shape:SVGGraphicsElement,id:string,solar:boolean,animate:boolean){
 const clock=svgPaintClock(parent)||svgPaintClock(shape);
 const b=shape.tagName==='rect'?{x:Number(shape.getAttribute('x')),y:Number(shape.getAttribute('y')),width:Number(shape.getAttribute('width')),height:Number(shape.getAttribute('height'))}:shape.getBBox();if(!b.width||!b.height)return;
 const defs=svg('defs'),clip=svg('clipPath',{id:id+'-clip',clipPathUnits:'userSpaceOnUse'}),outline=shape.cloneNode(false) as SVGElement;
 for(const attr of [...outline.attributes])if(attr.name==='id'||attr.name==='style'||attr.name.startsWith('data-'))outline.removeAttribute(attr.name);
 outline.removeAttribute('transform');outline.setAttribute('fill','white');outline.setAttribute('stroke','none');clip.append(outline);defs.append(clip);
 parent.append(defs);
 const clipped=svg('g',{'clip-path':`url(#${id}-clip)`,'data-auspice-fill':solar?'solar':'stripe','data-fill-motion':animate?'on':'off','data-fill-tone':'gold'});
 const space=svg('g',{transform:`translate(${b.x} ${b.y}) scale(${b.width} ${b.height})`});clipped.append(space);
 // Repeat parallel diagonal bands beyond the clip, so their movement loops seamlessly.
 if(!solar){
  const bands=svg('g',{class:'auspice-gold-stripes'});
  if(animate)appendSvgPaintAnimation(bands,{attributeName:'transform',type:'translate',values:'-.24 0;0 0',calcMode:'linear',dur:'2.4s',begin:clock+'s'},true);
  for(let i=-8;i<=8;i++){
   const x=i*.24;
   bands.append(svg('path',{d:`M ${x} -0.6 L ${x+.10} -0.6 L ${x+1.20} 1.6 L ${x+1.10} 1.6 Z`,fill:'#ce9b30',opacity:.42}));
   bands.append(svg('path',{d:`M ${x+.10} -0.6 L ${x+.13} -0.6 L ${x+1.23} 1.6 L ${x+1.20} 1.6 Z`,fill:'#fff4c9',opacity:.48}));
  }
  space.append(bands);
 }
 if(solar){
  const radial=svg('radialGradient',{id:id+'-sun',gradientUnits:'userSpaceOnUse',cx:.5,cy:.5,r:.85});
  for(const [offset,opacity] of [[0,0],[.25,.08],[.6,.7],[1,0]])radial.append(svg('stop',{offset, 'stop-color':'#f5d47b','stop-opacity':opacity}));
  defs.append(radial);
  for(let phase=0;phase<2;phase++){
   const rays=svg('g',{class:'auspice-solar-rays',opacity:'.18',style:`--auspice-delay:-${phase*5}s`});
   if(animate){
    const begin=(clock-phase*5)+'s',timing={calcMode:'spline',keyTimes:'0;1',keySplines:'0 0 .58 1',dur:'10s',begin};
    appendSvgPaintAnimation(rays,{...timing,attributeName:'transform',type:'translate',values:'.18 .18;-.14 -.14'},true);
    appendSvgPaintAnimation(rays,{...timing,attributeName:'transform',type:'scale',values:'.64;1.28',additive:'sum'},true);
    appendSvgPaintAnimation(rays,{attributeName:'opacity',values:'.12;.4;.06',keyTimes:'0;.45;1',calcMode:'spline',keySplines:'0 0 .58 1;0 0 .58 1',dur:'10s',begin});
   }
   for(let i=0;i<16;i++){
    const a=i*Math.PI/8,u=Math.cos(a),v=Math.sin(a),w=.025;
    rays.append(svg('path',{d:`M ${.5+u*.12-v*w} ${.5+v*.12+u*w} L ${.5+u*.9-v*w*2} ${.5+v*.9+u*w*2} L ${.5+u*.9+v*w*2} ${.5+v*.9-u*w*2} L ${.5+u*.12+v*w} ${.5+v*.12-u*w} Z`,fill:`url(#${id}-sun)`}));
   }
   space.append(rays);
  }
 }
 parent.append(clipped);
}
