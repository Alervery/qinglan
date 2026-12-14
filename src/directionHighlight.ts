import type {Chart} from './domain';
import type {ActionRole} from './scoring/chartFacts';
import type {PurposeId,PurposeVariant} from './scoring/purposes.mjs';
import type {QfdkPurpose,ScoringSystem} from './scoring/systemPreference';
import {chartAnalysis} from './scoring/chartAnalysis';
import {bestPalacesForRows} from './scoring/briefAnalysis';
import {directionPalaces,sectorPath,type CanvasDesign} from './canvasModel';
import {appendSvgPaintAnimation,svgPaintClock} from './svgPaintAnimation';

const directionCache=new WeakMap<Chart,Map<string,number[]>>();
/** Use the same current-chart best directions shown in the analysis tab. */
export function bestDirectionPalaces(chart:Chart,actor:ActionRole,purpose:PurposeId,variant:PurposeVariant,system:ScoringSystem,qPurpose:QfdkPurpose){
 if(chart.timeBasis?.scene==='birth')return [];
 let saved=directionCache.get(chart);if(!saved){saved=new Map();directionCache.set(chart,saved);}
 const key=[actor,purpose,variant,system,qPurpose].join('|');const prior=saved.get(key);if(prior)return prior;
 const {rows}=chartAnalysis(chart,actor,purpose,variant,system,qPurpose);
 const value=bestPalacesForRows(rows.map(({facts,score})=>({facts,calculation:score})));
 if(saved.size>=6)saved.delete(saved.keys().next().value!);
 saved.set(key,value);return value;
}

const ns='http://www.w3.org/2000/svg';
const make=(tag:string)=>document.createElementNS(ns,tag);
export function drawBestDirections(world:SVGGElement,ids:number[],shape:CanvasDesign['shape'],inner:number,outer:number,prefix:string,motion:boolean){
 const begin=svgPaintClock(world)+'s';
 const nodes:SVGElement[]=[],defs=make('defs');defs.setAttribute('data-ui','fortune-direction');world.appendChild(defs);nodes.push(defs);
 const overlay=(source:SVGElement,id:number,clip?:string)=>{
  const el=source.cloneNode(false) as SVGElement;
  for(const attr of [...el.attributes])if(attr.name==='id'||attr.name==='style'||attr.name.startsWith('data-')||attr.name==='transform')el.removeAttribute(attr.name);
  el.setAttribute('fill','#f6c963');el.setAttribute('stroke','none');el.setAttribute('pointer-events','none');
  el.setAttribute('data-ui','fortune-direction');el.setAttribute('data-fortune-palace',String(id));el.setAttribute('data-fortune-motion',motion?'on':'off');
  el.setAttribute('class','fortune-direction-glow');if(clip)el.setAttribute('clip-path',`url(#${clip})`);
  if(motion)appendSvgPaintAnimation(el,{attributeName:'opacity',values:'.13;.31;.13',keyTimes:'0;.5;1',calcMode:'spline',keySplines:'.42 0 .58 1;.42 0 .58 1',dur:'2.8s',begin});
  nodes.push(el);return el;
 };
 const outline=(el:SVGElement,id:number)=>{
  el.setAttribute('fill','none');el.setAttribute('stroke','#c69031');el.setAttribute('stroke-width','2');el.setAttribute('vector-effect','non-scaling-stroke');el.setAttribute('pointer-events','none');
  el.setAttribute('data-ui','fortune-direction');el.setAttribute('data-fortune-outline',String(id));el.setAttribute('data-fortune-motion',motion?'on':'off');el.setAttribute('class','fortune-direction-outline');
  if(motion)appendSvgPaintAnimation(el,{attributeName:'opacity',values:'.12;.65;.12',keyTimes:'0;.5;1',calcMode:'spline',keySplines:'.42 0 .58 1;.42 0 .58 1',dur:'2.8s',begin});
  nodes.push(el);return el;
 };
 if(shape==='square'){
  for(const id of ids){const palace=world.querySelector<SVGGElement>(`[data-square-palace="${id}"]`);if(!palace)continue;
   const background=palace.querySelector<SVGElement>(':scope > rect');if(background){background.after(overlay(background,id));const border=background.cloneNode(false) as SVGElement;for(const attr of [...border.attributes])if(attr.name==='id'||attr.name==='style'||attr.name.startsWith('data-'))border.removeAttribute(attr.name);palace.appendChild(outline(border,id));}
   for(const panel of palace.querySelectorAll<SVGGElement>('[data-square-motion-panel]')){const rect=panel.querySelector<SVGElement>(':scope > [data-auspice-cell-shape]');if(rect)panel.appendChild(overlay(rect,id));}
  }
 }else{
  for(const id of ids){const index=directionPalaces.indexOf(id);if(index<0)continue;
   const clip=make('clipPath'),path=make('path'),clipId=prefix+'-direction-'+id;
   clip.setAttribute('id',clipId);clip.setAttribute('clipPathUnits','userSpaceOnUse');path.setAttribute('d',sectorPath(shape,inner,outer,index));clip.appendChild(path);defs.appendChild(clip);
   for(const ring of world.querySelectorAll<SVGGElement>('[data-ring-index]')){
    const cells=[...ring.querySelectorAll<SVGGElement>(':scope > [data-canvas-cell]')],parts=cells.length;
    for(const cell of cells){
     const cellIndex=Number(cell.dataset.canvasCell)-(ring.dataset.ringName==='二十四节气 · 一气统三'?1:0);
     const angle=cellIndex*2*Math.PI/parts-index*Math.PI/4,difference=Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)));
     if(difference>=Math.PI/8+Math.PI/parts-1e-7)continue;
     const background=cell.querySelector<SVGElement>(':scope > [data-auspice-cell-shape]');if(!background)continue;
     const shade=overlay(background,id,clipId);let label:Element|null=cell.querySelector(':scope > [data-term-yuan]')||cell.querySelector('[data-label-primary]');
     while(label&&label.parentNode!==cell)label=label.parentElement;
     cell.insertBefore(shade,label);
     for(const yuan of cell.querySelectorAll<SVGGElement>('[data-term-yuan] [data-yuan]')){
      const small=yuan.querySelector<SVGElement>(':scope > path');if(small)small.after(overlay(small,id,clipId));
     }
    }
   }
   const border=make('path');border.setAttribute('d',sectorPath(shape,inner,outer,index));world.appendChild(outline(border,id));
  }
 }
 return nodes;
}

