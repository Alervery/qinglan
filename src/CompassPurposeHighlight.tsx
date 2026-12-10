import {sectorPath,directionPalaces,type CanvasDesign,type CanvasRing} from './canvasModel';
import type {IntentField,IntentReading} from './intent';
import {squareMetrics,squareOrigin,squareZones} from './SquareCanvas';
const fields:Record<string,IntentField>={star:'currentStar',door:'currentDoor',deity:'deity',heaven:'heaven',earth:'earth'};
export function CompassPurposeHighlight({reading,rings,bounds,shape}:{reading:IntentReading|null;rings:CanvasRing[];bounds:{inner:number;outer:number}[];shape:CanvasDesign['shape']}){
 if(!reading)return null;
 const square=shape==='square'?squareMetrics(rings):null,zones=square?squareZones(rings,square.size):null;
 return <g data-purpose-highlights pointerEvents="none" aria-hidden="true">{rings.flatMap((r,i)=>{const field=fields[r.binding||''];if(!field)return [];return directionPalaces.flatMap((id,n)=>{
  const p=reading.palaces.find(p=>p.palaceId===id),hit=p?.highlights.find(h=>h.field===field&&r.cells[n]?.split('\n').some(v=>v.replace(/^寄/,'')===h.name));if(!hit)return [];
  const {inner,outer}=bounds[i],color=hit.role==='caution'?'#b45b4b':hit.role==='key'?'#ad873b':'#4c827b';
  if(square&&zones){const o=squareOrigin(id,square.size),z=zones[i];return <rect key={r.id+id} data-purpose-palace={id} data-purpose-term={hit.name} data-purpose-role={hit.role} x={o.x+z.x+8} y={o.y+z.y+8} width={z.width-16} height={z.height-16} rx={8} fill={color} fillOpacity={.13} stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke"/>;}
  return <path key={r.id+id} data-purpose-palace={id} data-purpose-term={hit.name} data-purpose-role={hit.role} d={sectorPath(shape,inner+2,outer-2,n)} fill={color} fillOpacity={.13} stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke"/>;
 });})}</g>;
}
