import {measureSvgBox} from './svgTextMetrics';
import {selectCanvasLayoutGraphics,type CanvasLayoutGraphics} from './canvasLayoutPerformance';
import {radialDistance, type CanvasDesign} from './canvasModel';
import {defaultTypeSettings,type CanvasTypeSettings} from './canvasTypeSettings';

export type LabelBox = {x:number;y:number;width:number;height:number};
export const labelBoxPoints=(b:LabelBox)=>[[b.x,b.y],[b.x+b.width,b.y],[b.x,b.y+b.height],[b.x+b.width,b.y+b.height],[b.x+b.width/2,b.y],[b.x+b.width/2,b.y+b.height],[b.x,b.y+b.height/2],[b.x+b.width,b.y+b.height/2]].map(([x,y])=>({x,y}));
const authoredMatrices=new Map<string,DOMMatrix>();
function authoredMatrix(el:SVGGraphicsElement){
 const value=el.getAttribute('transform');if(!value)return new DOMMatrix();
 const cached=authoredMatrices.get(value);if(cached)return cached;
 // Parse detached geometry. consolidate() on a live transform list mutates
 // the SVG attribute and invalidates the next element's layout read.
 const scratch=document.createElementNS('http://www.w3.org/2000/svg','g');scratch.setAttribute('transform',value);
 const list=scratch.transform.baseVal;let result=new DOMMatrix();
 for(let i=0;i<list.numberOfItems;i++){const m=list.getItem(i).matrix;result=result.multiply(new DOMMatrix([m.a,m.b,m.c,m.d,m.e,m.f]));}
 authoredMatrices.set(value,result);if(authoredMatrices.size>512)authoredMatrices.delete(authoredMatrices.keys().next().value!);
 return result;
}

// A sector is the intersection of two half-planes. Precompute its axes once
// instead of evaluating atan2/sin/cos for every candidate point and fit step.
function sectorContains(angle:number,half:number,inclusive=false){
 const s=Math.sin(angle),c=Math.cos(angle),t=Math.tan(half);
 return (x:number,y:number)=>{
  if(half>0&&half<Math.PI/2){const forward=x*s-y*c,side=Math.abs(x*c+y*s),edge=forward*t;return forward>=0&&(inclusive?side<=edge:side<edge);}
  const delta=Math.atan2(Math.sin(Math.atan2(x,-y)-angle),Math.cos(Math.atan2(x,-y)-angle));return inclusive?Math.abs(delta)<=half:Math.abs(delta)<half;
 };
}

/** Enlarge the whole label cluster, including badge spacing, inside its sector. */
export function labelClusterScale(boxes:LabelBox[], center:{x:number;y:number}, inner:number, outer:number, angle:number, parts:number, shape:CanvasDesign['shape'],maximum=1.8) {
 return labelPointsScale(boxes.flatMap(labelBoxPoints),center,inner,outer,angle,parts,shape,maximum);
}
export function labelPointsScale(points:{x:number;y:number}[],center:{x:number;y:number},inner:number,outer:number,angle:number,parts:number,shape:CanvasDesign['shape'],maximum=1.8){
 const sector=sectorContains(angle,Math.PI/parts-0.006);
 const fits=(scale:number)=>points.every(({x,y})=>{
  const px=center.x+(x-center.x)*scale,py=center.y+(y-center.y)*scale;
  const radius=radialDistance(px,py,shape);
  return radius>=inner+7&&radius<=outer-7&&sector(px,py);
 });
 let low=0,high=maximum;
 for(let i=0;i<18;i++){const mid=(low+high)/2;if(fits(mid))low=mid;else high=mid;}
 return low;
}

export function readableSectorRotation(angle:number){
 let degrees=angle*180/Math.PI;
 while(degrees>90)degrees-=180;while(degrees< -90)degrees+=180;
 return degrees;
}
export function packedLabelPositions(boxes:LabelBox[],columns:number,gap=12){
 if(!boxes.length)return [];
 const cols=Math.max(1,Math.min(columns,boxes.length)),rows=Math.ceil(boxes.length/cols);
 const widths=Array.from({length:cols},(_,c)=>Math.max(...boxes.filter((_,i)=>i%cols===c).map(b=>b.width)));
 const heights=Array.from({length:rows},(_,r)=>Math.max(...boxes.slice(r*cols,(r+1)*cols).map(b=>b.height)));
 const width=widths.reduce((a,b)=>a+b,0)+gap*(cols-1),height=heights.reduce((a,b)=>a+b,0)+gap*(rows-1);
 return boxes.map((b,i)=>{const c=i%cols,r=Math.floor(i/cols);return {x:-width/2+widths.slice(0,c).reduce((a,b)=>a+b,0)+gap*c+widths[c]/2,y:-height/2+heights.slice(0,r).reduce((a,b)=>a+b,0)+gap*r+heights[r]/2};});
}

export function normalizedCellSlot(angle:number,parts:number,offset=0){return (Math.round((angle-offset)*parts/(2*Math.PI))%parts+parts)%parts;}

/** A centered rectangle entirely inside the actual circular / octagonal cell. */
export function cellReadingFrame(inner:number,outer:number,angle:number,parts:number,shape:CanvasDesign['shape'],rotation:number,aspect?:number){
 const delta=angle-Math.round(angle/(Math.PI/4))*Math.PI/4;
 const radius=(inner+outer)/2*(shape==='octagon'?Math.cos(Math.PI/8)/Math.cos(delta):1);
 const center={x:radius*Math.sin(angle),y:-radius*Math.cos(angle)};
 const sector=sectorContains(angle,Math.PI/parts-.004);
 const contains=(x:number,y:number)=>{const r=radialDistance(x,y,shape);return r>inner+5&&r<outer-5&&sector(x,y);};
 const extent=(a:number)=>{let lo=0,hi=outer*2;const ca=Math.cos(a),sa=Math.sin(a);for(let i=0;i<22;i++){const m=(lo+hi)/2;if(contains(center.x+ca*m,center.y+sa*m))lo=m;else hi=m;}return lo;};
 const a=rotation*Math.PI/180;
 let width=2*Math.min(extent(a),extent(a+Math.PI))*.94,height=2*Math.min(extent(a+Math.PI/2),extent(a-Math.PI/2))*.94;
 if(aspect&&Number.isFinite(aspect)){width=Math.min(width,height*aspect);height=width/aspect;}
 const points=labelBoxPoints({x:-width/2,y:-height/2,width,height}).map(p=>({x:center.x+p.x*Math.cos(a)-p.y*Math.sin(a),y:center.y+p.x*Math.sin(a)+p.y*Math.cos(a)}));
 const fit=labelPointsScale(points,center,inner,outer,angle,parts,shape,1);
 width*=fit;height*=fit;
 return {center,width,height,rotation};
}
export function readingSlots(frame:{width:number;height:number},auxCount:number){
 const mainWidth=frame.width*(auxCount?.64:.96),rows=Math.max(1,Math.ceil(auxCount/2));
 return {main:{x:0,y:0,width:mainWidth,height:frame.height*.96},aux:Array.from({length:auxCount},(_,i)=>({x:(i%2===0?1:-1)*frame.width*.42,y:(Math.floor(i/2)-(rows-1)/2)*frame.height/rows,width:frame.width*.14,height:frame.height/rows*.84}))};
}

/** Allocate the full reading rectangle before choosing fonts. Side columns share
 * the same radial space as the name, rather than tiny curved edge slivers. */
export function proportionalReadingSlots(frame:{width:number;height:number},aspects:number[],symbols:boolean[]){
 const w=frame.width,h=frame.height,gap=Math.min(w,h)*.035;
 if(!aspects.length)return {main:{x:0,y:0,width:w,height:h},aux:[] as LabelBox[]};
 const mainWidth=w*.4,sideWidth=(w-mainWidth)/2-gap;
 const columns:number[][]=[[],[]];
 // Pair symbols with the right side; balance the remaining labels by row count.
 aspects.forEach((_,i)=>{if(symbols[i])columns[1].push(i);});
 aspects.forEach((_,i)=>{if(!symbols[i])columns[columns[0].length<=columns[1].length?0:1].push(i);});
 const aux:LabelBox[]=Array(aspects.length);
 for(let side=0;side<2;side++){
  const indices=columns[side],rowHeight=h/Math.max(1,indices.length);
  indices.forEach((index,row)=>{aux[index]={x:(side?1:-1)*(mainWidth/2+gap+sideWidth/2),y:(row-(indices.length-1)/2)*rowHeight,width:sideWidth,height:rowHeight-gap};});
 }
 return {main:{x:0,y:0,width:mainWidth,height:h},aux};
}
/** Side labels occupy dedicated angular regions, including on diagonal cells. */
export function auxiliarySectorSlots(inner:number,outer:number,angle:number,parts:number,shape:CanvasDesign['shape'],rotation:number,count:number,symbols:number,aspects:number[]=[]){
 return Array.from({length:count},(_,i)=>{
  const side=symbols?(i<symbols?1:0):(i%2===0?1:0);
  const rows=symbols?(side===1?symbols:count-symbols):(side===1?Math.ceil(count/2):Math.floor(count/2));
  const row=symbols?(side===1?i:i-symbols):Math.floor(i/2);
  const order=Array.from({length:rows},(_,n)=>n).sort((a,b)=>Math.abs(a-(rows-1)/2)-Math.abs(b-(rows-1)/2));
  const band=(outer-inner)/rows,bandInner=inner+order[row]*band;
  const frame=cellReadingFrame(bandInner,bandInner+band,angle+(side===1?1:-1)*Math.PI/parts*.8,parts/.2,shape,rotation,aspects[i]);
  return {frame,slot:{x:0,y:0,width:frame.width*.96,height:frame.height*.96}};
 });
}

export type PalaceLabel={width:number;height:number;em:number;symbol:boolean;kind:string};
type PalaceGeometry={inner:number;outer:number;angle:number;parts:number;shape:CanvasDesign['shape'];rotation:number};
export function palaceLabelCenter(g:PalaceGeometry){
 const d=g.angle-Math.round(g.angle/(Math.PI/4))*Math.PI/4;
 const radius=(g.inner+g.outer)/2*(g.shape==='octagon'?Math.cos(Math.PI/8)/Math.cos(d):1);
 return {x:radius*Math.sin(g.angle),y:-radius*Math.cos(g.angle)};
}
/** Pack in the actual wedge, without first collapsing it to one rectangle.
 * All annotation text uses one font size, including padded badges and pairs. */
type PackedLabels={slots:LabelBox[];factor:number};
const packingCache=new Map<string,PackedLabels>();
export function packPalaceLabels(g:PalaceGeometry,main:LabelBox|null,labels:PalaceLabel[],font:number,iconFont:number,orderedLayout=false,pinCorners=false):PackedLabels{
 const key=JSON.stringify([g,main,labels,font,iconFont,orderedLayout,pinCorners],(_,v)=>typeof v==='number'?Math.round(v*1000)/1000:v);
 const cached=packingCache.get(key);if(cached){packingCache.delete(key);packingCache.set(key,cached);return cached;}
 const result=computePackedLabels(g,main,labels,font,iconFont,orderedLayout,pinCorners);
 packingCache.set(key,result);if(packingCache.size>2048)packingCache.delete(packingCache.keys().next().value!);
 return result;
}
// The candidate grid and kind ordering depend only on palace geometry, not
// on a chart's labels. Reuse them across all fitting attempts and time changes.
const packingGeometryCache=new Map<string,ReturnType<typeof buildPackingGeometry>>();
function buildPackingGeometry(g:PalaceGeometry){
 const center=palaceLabelCenter(g),a=g.rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a),thickness=g.outer-g.inner;
 const gap=Math.max(2,thickness*.018),half=Math.PI/g.parts;
 const candidates=Array.from({length:15},(_,r)=>Array.from({length:19},(_,t)=>{
  const radial=(r-7)/7*.88,tangent=(t-9)/9*.90,angle=g.angle+tangent*half;
  const d=angle-Math.round(angle/(Math.PI/4))*Math.PI/4;
  const radius=((g.inner+g.outer)/2+radial*thickness/2)*(g.shape==='octagon'?Math.cos(Math.PI/8)/Math.cos(d):1);
  const dx=radius*Math.sin(angle)-center.x,dy=-radius*Math.cos(angle)-center.y;
  return {x:dx*c+dy*s,y:-dx*s+dy*c,radial,tangent};
 })).flat();
 return {center,c,s,thickness,gap,half,candidates,ordered:new Map<string,typeof candidates>()};
}
function packingGeometry(g:PalaceGeometry){
 const key=JSON.stringify(g),cached=packingGeometryCache.get(key);
 if(cached)return cached;
 const result=buildPackingGeometry(g);packingGeometryCache.set(key,result);
 if(packingGeometryCache.size>256)packingGeometryCache.delete(packingGeometryCache.keys().next().value!);
 return result;
}
function computePackedLabels(g:PalaceGeometry,main:LabelBox|null,labels:PalaceLabel[],font:number,iconFont:number,orderedLayout:boolean,pinCorners:boolean):PackedLabels{
 const {center,c,s,thickness,gap,half,candidates,ordered}=packingGeometry(g);
 const sector=sectorContains(g.angle,half-.004,true);
 const contains=(box:LabelBox)=>labelBoxPoints({x:box.x-box.width/2-gap/2,y:box.y-box.height/2-gap/2,width:box.width+gap,height:box.height+gap}).every(p=>{
  const x=center.x+p.x*c-p.y*s,y=center.y+p.x*s+p.y*c,r=radialDistance(x,y,g.shape);
  return r>=g.inner+5&&r<=g.outer-5&&sector(x,y);
 });
 const preference=(kind:string):[number,number]=>kind==='fortune'?[-.70,.55]:kind==='season'?[-.70,-.55]:kind==='pair'?[0,-.75]:kind==='element'?[-.75,0]:kind==='symbol'?[.72,.6]:kind==='polarity'?[.75,0]:kind==='alias'?[.72,-.6]:[-.60,-.1];
 for(const {kind} of labels){if(ordered.has(kind))continue;const [tx,ry]=preference(kind);ordered.set(kind,[...candidates].sort((p,q)=>(p.tangent-tx)**2+(p.radial-ry)**2-((q.tangent-tx)**2+(q.radial-ry)**2)));}
 const pinned=new Map<number,LabelBox>();
 if(main&&pinCorners){let rightY=-main.height/2,leftY=-main.height/2;
  labels.forEach((label,index)=>{if(label.kind!=='symbol'&&label.kind!=='element')return;
   const scale=(label.symbol?iconFont:font)/label.em,width=label.width*scale,height=label.height*scale;
   const right=label.kind==='symbol',top=right?rightY:leftY;
   const ideal={x:(right?1:-1)*(main.width/2+gap+width/2),y:top+height/2,width,height};
   // Position is text-local in every mode. Fit the attachment by translating it,
   // never by changing the main font or the icon scale.
   const clear=(box:LabelBox)=>!([...pinned.values(),main].some(b=>Math.abs(b.x-box.x)<(b.width+box.width)/2+gap&&Math.abs(b.y-box.y)<(b.height+box.height)/2+gap));
   const fit=contains(ideal)&&clear(ideal)?ideal:candidates
    .filter(p=>(right?p.x>0:p.x<0)&&p.y<0)
    .map(p=>({x:p.x,y:p.y,width,height}))
    .filter(box=>contains(box)&&clear(box))
    .sort((p,q)=>(p.x-ideal.x)**2+(p.y-ideal.y)**2-((q.x-ideal.x)**2+(q.y-ideal.y)**2))[0];
   pinned.set(index,fit||ideal);
   if(right)rightY+=height+gap;else leftY+=height+gap;
  });
 }
 const attempt=(factor:number)=>{
  const placed:LabelBox[]=main?[main,...pinned.values()]:[],result:LabelBox[]=Array(labels.length);
  pinned.forEach((box,index)=>{result[index]=box;});
  const items=labels.map((label,index)=>({...label,index,scale:(label.symbol?iconFont:font)*factor/label.em})).sort((a,b)=>b.width*b.height*b.scale*b.scale-a.width*a.height*a.scale*a.scale);
  for(const item of items){
   if(pinned.has(item.index))continue;
   const width=item.width*item.scale,height=item.height*item.scale;
   const points=ordered.get(item.kind)!;
   const restricted=orderedLayout?points.filter(p=>{const [tx,ry]=preference(item.kind);return Math.abs(p.tangent-tx)<.22&&Math.abs(p.radial-ry)<.25;}):points;
   const at=restricted.find(p=>{
    const box={x:p.x,y:p.y,width,height};
    return !placed.some(b=>Math.abs(b.x-box.x)<(b.width+width)/2+gap&&Math.abs(b.y-box.y)<(b.height+height)/2+gap)&&contains(box);
   });
   if(!at)return null;
   const box={x:at.x,y:at.y,width,height};placed.push(box);result[item.index]=box;
  }
  return result;
 };
 const full=attempt(1);if(full)return {slots:full,factor:1};
 let low=0,high=1,best=attempt(.001);
 for(let i=0;i<9;i++){const mid=(low+high)/2,slots=attempt(mid);if(slots){low=mid;best=slots;}else high=mid;}
 if(!best&&orderedLayout)return packPalaceLabels(g,main,labels,font,iconFont,false,pinCorners);
 return {slots:best||labels.map(()=>({x:0,y:0,width:0,height:0})),factor:Math.max(.001,low)};
}

/** Measure only on content/settings changes, never during viewport input. */
export function prepareCanvasLabelLayout(world:SVGGElement,design:CanvasDesign,bounds:{inner:number;outer:number}[],settings:CanvasTypeSettings=defaultTypeSettings,skip=new Set<string>(),preparedGraphics?:CanvasLayoutGraphics){
 const timings=[performance.now()];
 const radial=settings.orientation==='radial'||settings.orientation==='radial-horizontal';
 const graphics=preparedGraphics?selectCanvasLayoutGraphics(world,'round',skip,preparedGraphics):[...world.querySelectorAll<SVGGraphicsElement>('text, g > rect')].filter(el=>el.closest('[data-ring-id]')&&!skip.has(el.closest('[data-ring-id]')!.getAttribute('data-ring-id')!)&&!el.closest('defs,[data-search-highlights]'));
 // Read authored geometry without clearing the last fitted CSS matrices.
 // Clearing/reapplying every matrix forced two complete SVG layouts per chart.
 // Normalize badge backgrounds around their complete text before collecting units.
 const backgrounds=graphics.filter(el=>el.tagName.toLowerCase()==='rect').flatMap(rect=>{
  const texts=[...(rect.parentElement?.children||[])].filter(el=>el.tagName.toLowerCase()==='text') as SVGGraphicsElement[];
  if(!texts.length)return [];const b=rect.getBBox(),boxes=texts.map(t=>measureSvgBox(t));if(!b.width||!b.height)return [];
  const left=Math.min(b.x,...boxes.map(t=>t.x-5)),top=Math.min(b.y,...boxes.map(t=>t.y-3));
  const right=Math.max(b.x+b.width,...boxes.map(t=>t.x+t.width+5)),bottom=Math.max(b.y+b.height,...boxes.map(t=>t.y+t.height+3));
  return [{rect,transform:`matrix(${(right-left)/b.width},0,0,${(bottom-top)/b.height},${left-b.x*(right-left)/b.width},${top-b.y*(bottom-top)/b.height})`}];
 });
 const backgroundMatrices=new Map(backgrounds.map(({rect,transform})=>[rect,new DOMMatrix(transform)]));
 timings.push(performance.now());
 const matrix=(m:DOMMatrix)=>new DOMMatrix([m.a,m.b,m.c,m.d,m.e,m.f]);
 const rawWorld=world.getCTM();if(!rawWorld)return {fitRing:(_id:string)=>{},readCorrections:()=>()=>{},finish:()=>{}};const worldMatrix=matrix(rawWorld),inverse=worldMatrix.inverse();
 const empty:SVGGraphicsElement[]=[];
 type Entry={el:SVGGraphicsElement;matrix:DOMMatrix;parent:DOMMatrix;box:LabelBox;primary:boolean;em:number};
 const parents=new Map<Element,DOMMatrix>();
 const parentMatrices=new Map<Element,DOMMatrix>();
 const groups=new Map<string,{entries:Entry[];inner:number;outer:number;angle:number;parts:number;mini:boolean;ring:number}>();
 for(const el of graphics){
  const ringEl=el.closest('[data-ring-id]')!,index=design.rings.findIndex(r=>r.id===ringEl.getAttribute('data-ring-id'));if(index<0)continue;
  const r=design.rings[index],parentElement=el.parentElement as unknown as SVGGraphicsElement;
  let parent=parentMatrices.get(parentElement);
  if(!parent){const rawParent=parentElement.getCTM();if(!rawParent)continue;parent=matrix(rawParent);parentMatrices.set(parentElement,parent);}
  const b=measureSvgBox(el);if(!b.width||!b.height){empty.push(el);continue;}
  const own=parent.multiply(backgroundMatrices.get(el)||authoredMatrix(el));parents.set(el,parent);const transform=inverse.multiply(own),corners=labelBoxPoints(b).map(p=>new DOMPoint(p.x,p.y).matrixTransform(transform));
  const x=Math.min(...corners.map(p=>p.x)),y=Math.min(...corners.map(p=>p.y));
  const box={x,y,width:Math.max(...corners.map(p=>p.x))-x,height:Math.max(...corners.map(p=>p.y))-y};
  const cell=el.closest('[data-canvas-cell]'),yuan=el.closest('[data-yuan]'),dun=el.closest('[data-dun-arrows]');
  let {inner,outer}=bounds[index];let parts=r.system||r.name==='二十四节气 · 一气统三'?24:r.name==='四季'&&radial?4:r.cells.length;
  const offset=r.name==='四季'?-Math.PI/8:0;
  let angle=cell?Number(cell.getAttribute('data-cell-angle')):Math.round((Math.atan2(x+box.width/2,-y-box.height/2)-offset)*parts/(2*Math.PI))*2*Math.PI/parts+offset;
  let suffix=String(normalizedCellSlot(angle,parts,offset));
  if(yuan){parts=72;angle=Math.round(Math.atan2(x+box.width/2,-y-box.height/2)*36/Math.PI)*Math.PI/36;inner+=38;outer=(bounds[index].inner+bounds[index].outer)/2;suffix='yuan-'+Math.round(angle*36/Math.PI);}
  else if(dun){parts=8;angle=Math.atan2(x+box.width/2,-y-box.height/2);outer=inner+34;suffix='dun-'+el.parentElement?.textContent;}
  else if(r.name==='二十四节气 · 一气统三')inner=(inner+outer)/2+8;
  const key=index+':'+suffix;let group=groups.get(key);
  if(!group){group={entries:[],inner,outer,angle,parts,mini:!!yuan||!!dun,ring:index};groups.set(key,group);}
  group.entries.push({el,matrix:own,parent,box,primary:el.hasAttribute('data-label-primary')||!!yuan||!!dun,em:parseFloat(getComputedStyle(el).fontSize)*Math.hypot(transform.a,transform.b)});
 }
 timings.push(performance.now());
 const plans=[...groups.values()].map(group=>{
  const units=new Map<Element,Entry[]>();
  for(const entry of group.entries){const parent=entry.el.parentElement!;const badge=[...parent.children].some(el=>el.tagName.toLowerCase()==='rect');const key=badge?parent:entry.el;const values=units.get(key)||[];values.push(entry);units.set(key,values);}
  const items=[...units.values()].map(entries=>{const x=Math.min(...entries.map(e=>e.box.x)),y=Math.min(...entries.map(e=>e.box.y));return {entries,primary:entries.some(e=>e.primary),symbol:entries.some(e=>e.el.hasAttribute('data-canvas-decoration-label')),box:{x,y,width:Math.max(...entries.map(e=>e.box.x+e.box.width))-x,height:Math.max(...entries.map(e=>e.box.y+e.box.height))-y}};});
  const rotation=(settings.orientation==='radial'||settings.orientation==='radial-horizontal')?group.angle*180/Math.PI:settings.orientation==='horizontal'||settings.orientation==='vertical'||settings.orientation==='adaptive'?0:readableSectorRotation(group.angle);
  const main=items.filter(item=>item.primary),aux=items.filter(item=>!item.primary).sort((a,b)=>Number(b.symbol)-Number(a.symbol)||a.box.y-b.box.y||a.box.x-b.box.x);
  const geometry={inner:group.inner,outer:group.outer,angle:group.angle,parts:group.parts,shape:design.shape,rotation};
  const thickness=group.outer-group.inner;
  const frame=cellReadingFrame(group.inner+thickness*.025,group.outer-thickness*.025,group.angle,group.parts/(aux.length?.82:1),design.shape,rotation,main[0]?main[0].box.width/main[0].box.height:undefined);
  const em=main[0]?.entries.find(e=>e.el.tagName.toLowerCase()==='text')?.em||20;
  let capacity=main[0]?Math.min(frame.width/main[0].box.width,frame.height/main[0].box.height)*em*settings.percent/100:Infinity;
  if(main[0]&&radial){
   const b=main[0].box,cluster=[{x:-b.width/2,y:-b.height/2,width:b.width,height:b.height}];
   const gap=Math.max(2,thickness*.018),baseScale=capacity/em;
   let rightY=-b.height/2,leftY=-b.height/2;
   for(const item of aux){const text=item.entries.find(e=>e.el.tagName.toLowerCase()==='text');
    const element=!!text?.el.closest('[data-element]')||text?.el.getAttribute('data-label-kind')==='element';if(!item.symbol&&!element)continue;
    const relative=em*(item.symbol?(settings.emojiPercent??65):(settings.auxPercent??50)*.65)/100/(text?.em||12);
    const width=item.box.width*relative,height=item.box.height*relative,pad=gap/Math.max(.001,baseScale);
    cluster.push({x:item.symbol?b.width/2+pad:-b.width/2-pad-width,y:item.symbol?rightY:leftY,width,height});
    if(item.symbol)rightY+=height+pad;else leftY+=height+pad;
   }
   const center=palaceLabelCenter(geometry),a=rotation*Math.PI/180;
   const points=cluster.flatMap(labelBoxPoints).map(p=>({x:center.x+p.x*Math.cos(a)-p.y*Math.sin(a),y:center.y+p.x*Math.sin(a)+p.y*Math.cos(a)}));
   capacity=Math.min(capacity,labelPointsScale(points,center,group.inner,group.outer,group.angle,group.parts,design.shape,baseScale)*em*.96);
  }
  return {group,main,aux,geometry,frame,em,capacity};
 });
 timings.push(performance.now());
 // Pick one actual em size per ring, before placing any names. Orientation and
 // metadata count can no longer make one door name smaller than its neighbours.
 const ringFonts=new Map<string,number>();
 for(const p of plans){if(!p.main.length)continue;const key=p.group.ring+':'+(p.group.mini?p.group.parts:'main');ringFonts.set(key,Math.min(ringFonts.get(key)??Infinity,p.capacity));}
 const fitRing=(id:string)=>{
 for(const el of empty)if(el.closest('[data-ring-id]')?.getAttribute('data-ring-id')===id){el.style.transform='';delete el.dataset.labelHull;delete el.dataset.labelCenter;}
 for(const {group,main,aux,geometry,frame,em} of plans){
  if(design.rings[group.ring].id!==id)continue;
  for(const entry of group.entries){delete entry.el.dataset.labelHull;delete entry.el.dataset.labelCenter;}
  const nameFont=ringFonts.get(group.ring+':'+(group.mini?group.parts:'main'))??(group.outer-group.inner)*.3;
  const primaryScale=nameFont/em,center=palaceLabelCenter(geometry);
  const labelKind=(item:typeof aux[number])=>{
   const el=item.entries.find(e=>e.el.tagName.toLowerCase()==='text')?.el||item.entries[0].el;
   return item.symbol?'symbol':el.closest('[data-stem-addition]')?'pair':(el.closest('[data-element]')||el.getAttribute('data-label-kind')==='element')?'element':el.closest('[data-traditional-kind]')?'fortune':el.closest('[data-star-season]')?'season':el.hasAttribute('data-stem-title')?'alias':el.hasAttribute('data-stem-polarity')||el.hasAttribute('data-star-polarity')||el.hasAttribute('data-palace-polarity')?'polarity':'condition';
  };
  const metadata=aux.map(item=>({width:item.box.width,height:item.box.height,em:(item.entries.find(e=>e.el.tagName.toLowerCase()==='text')?.em||12)/(radial&&labelKind(item)==='element'?.65:1),symbol:item.symbol,kind:labelKind(item)}));
  // Preserve the icon's previously fitted size when applying the universal
  // anchor rule to the established non-radial layouts.
  if(!radial){
   const previous=packPalaceLabels(geometry,main[0]?{x:0,y:0,width:main[0].box.width*primaryScale,height:main[0].box.height*primaryScale}:null,metadata,nameFont*(settings.auxPercent??50)/100,nameFont*(settings.emojiPercent??65)/100,settings.annotationStyle==='ordered',false);
   metadata.forEach((label,i)=>{if(label.kind==='symbol'||label.kind==='element')label.em/=Math.max(.001,previous.factor);});
  }
  const packed=packPalaceLabels(geometry,main[0]?{x:0,y:0,width:main[0].box.width*primaryScale,height:main[0].box.height*primaryScale}:null,metadata,nameFont*(settings.auxPercent??50)/100,nameFont*(settings.emojiPercent??65)/100,settings.annotationStyle==='ordered',true);
  for(const [i,item] of [...main,...aux].entries()){
   const isMain=i<main.length,slot=isMain?{x:0,y:0,width:item.box.width*primaryScale,height:item.box.height*primaryScale}:packed.slots[i-main.length];
   const scale=isMain?primaryScale:slot.width/item.box.width;
   const placement=new DOMMatrix().translate(center.x,center.y).rotate(geometry.rotation).translate(slot.x,slot.y).scale(scale).translate(-item.box.x-item.box.width/2,-item.box.y-item.box.height/2);
   if(import.meta.env.DEV){const hull=labelBoxPoints(item.box).slice(0,4).map(p=>new DOMPoint(p.x,p.y).matrixTransform(placement));item.entries[0].el.dataset.labelHull=JSON.stringify(hull.map(p=>[p.x,p.y]));item.entries[0].el.dataset.labelBoundary=JSON.stringify([group.inner,group.outer,group.angle,group.parts]);}
   if(isMain){const c=new DOMPoint(item.box.x+item.box.width/2,item.box.y+item.box.height/2).matrixTransform(placement);item.entries[0].el.dataset.labelCenter=JSON.stringify([c.x,c.y]);}
   for(const entry of item.entries){const local=entry.parent.inverse().multiply(worldMatrix).multiply(placement).multiply(inverse).multiply(entry.matrix);const css=`matrix(${[local.a,local.b,local.c,local.d,local.e,local.f].map(v=>+v.toFixed(6)).join(', ')})`;if(entry.el.style.transformOrigin!=='0px 0px')entry.el.style.transformOrigin='0 0';if(entry.el.style.transform!==css)entry.el.style.transform=css;const values={labelScale:scale.toFixed(3),labelFont:(entry.em*scale).toFixed(3),labelLayout:settings.orientation||'tangent',labelRole:isMain?'primary':'auxiliary',labelCell:String(group.angle)};for(const [key,value] of Object.entries(values))if(entry.el.dataset[key]!==value)entry.el.dataset[key]=value;}
  }
 }
 };
 const readCorrections=()=>{
 timings.push(performance.now());
 // SVG font ink boxes and CSS client boxes can differ (notably bold stems).
 // Correct their visual centers in one batched read/write pass, after fitting.
 const screen=world.getScreenCTM();
 if(screen){
  const corrections=graphics.filter(el=>el.hasAttribute('data-label-primary')&&el.dataset.labelCenter).flatMap(el=>{
   const [x,y]=JSON.parse(el.dataset.labelCenter!),target=new DOMPoint(x,y).matrixTransform(screen),rect=el.getBoundingClientRect();
   const rawParent=parents.get(el);if(!rawParent)return [];const parent=matrix(screen).multiply(inverse).multiply(rawParent).inverse();
   const dx=target.x-(rect.left+rect.right)/2,dy=target.y-(rect.top+rect.bottom)/2;
   const local=new DOMMatrix(el.style.transform),corrected=new DOMMatrix().translate(parent.a*dx+parent.c*dy,parent.b*dx+parent.d*dy).multiply(local);
   return [{el,corrected}];
  });
  return ()=>{
   for(const {el,corrected:m} of corrections)el.style.transform=`matrix(${m.a},${m.b},${m.c},${m.d},${m.e},${m.f})`;
   timings.push(performance.now());world.dataset.layoutPhases=JSON.stringify(timings.slice(1).map((t,i)=>+(t-timings[i]).toFixed(1)));
  };
 }
 return ()=>{};
 };
 const finish=()=>readCorrections()();
 return {fitRing,readCorrections,finish};
}

export function enlargeCanvasLabels(world:SVGGElement,design:CanvasDesign,bounds:{inner:number;outer:number}[],settings:CanvasTypeSettings=defaultTypeSettings,skip=new Set<string>(),preparedGraphics?:CanvasLayoutGraphics){
 const batch=prepareCanvasLabelLayout(world,design,bounds,settings,skip,preparedGraphics);
 for(const ring of design.rings)if(!skip.has(ring.id))batch.fitRing(ring.id);
 batch.finish();
}

