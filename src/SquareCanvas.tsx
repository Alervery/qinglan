import {measureSvgBox} from './svgTextMetrics';
import {selectCanvasLayoutGraphics,type CanvasLayoutGraphics} from './canvasLayoutPerformance';
import {celestialFill,celestialColors} from './canvasCelestial';
import {FixedSquareFrame} from './FixedCanvasFrame';
import {cellPaletteElements,paletteMaterials,type CanvasPalette} from './canvasPalette';
import {defaultTypeSettings,type CanvasTypeSettings} from './canvasTypeSettings';
import type {CanvasDesign,CanvasRing} from './canvasModel';
import {ringThickness,directionPalaces} from './canvasModel';
import type {Chart} from './domain';
import {centerScene} from './canvasScene';
import {extensionDisplayCells} from './extensionLayout';
import {centerRingValue} from './CanvasCenter';
export const squarePalaces=[4,9,2,3,5,7,8,1,6];
export function squareMetrics(rings:CanvasRing[]){const heights=rings.map(r=>Math.max(110,ringThickness(r)*.3));const size=Math.max(1700,heights.reduce((a,b)=>a+b,0)+180);return {heights,size,extent:size*1.5};}
export function squareOrigin(palace:number,size:number){const i=squarePalaces.indexOf(palace);return {x:(i%3-1.5)*size,y:(Math.floor(i/3)-1.5)*size};}
export type SquareZone={x:number;y:number;width:number;height:number;core:boolean;caption:string};
export function squareZones(rings:CanvasRing[],size:number){
 const fixed:number[]=[],core:number[]=[],stems:number[]=[],calendar:number[]=[],extensions:number[]=[];
 rings.forEach((r,i)=>{if(['star','door','deity'].includes(r.binding||''))core.push(i);else if(['heaven','earth'].includes(r.binding||''))stems.push(i);else if(r.name.includes('节气'))calendar.push(i);else if(r.system||r.binding==='patterns')extensions.push(i);else if(r.fixedKind||['四季','八方位','宫名','后天八卦'].includes(r.name)||r.binding==='palace')fixed.push(i);else extensions.push(i);});
 const bands=[{items:fixed,weight:12,cols:4},{items:core,weight:29,cols:3},{items:stems,weight:22,cols:2},{items:calendar,weight:22,cols:1},{items:extensions,weight:24,cols:3}].filter(b=>b.items.length);
 const total=bands.reduce((n,b)=>n+b.weight*Math.ceil(b.items.length/b.cols),0),zones:SquareZone[]=Array(rings.length);let y=size*.10;
 for(const band of bands){const rows=Math.ceil(band.items.length/band.cols),height=size*.85*band.weight*rows/total,cols=Math.min(band.cols,band.items.length),width=size*.92/cols;
  band.items.forEach((index,j)=>{const r=rings[index],caption=r.binding==='star'?'九星':r.binding==='door'?'八门':r.binding==='deity'?'八神':r.binding==='earth'?'地盘干':r.binding==='heaven'?'天盘干':r.name.includes('节气')?'节气 · 三元局号':r.name.replace(/〔.*?〕/g,'').split(' · ')[0];zones[index]={x:size*.04+j%cols*width,y:y+Math.floor(j/cols)*height/rows,width,height:height/rows,core:band.items===core||band.items===stems,caption};});y+=height;
 }
 return zones;
}
export function squarePaletteOwners(r:CanvasRing,id:number,chart:Chart,elementOf:(name:string)=>string|null){
 let values:string[]=[];
 if(id===5){const c=chart.palaces.find(p=>p.id===5);values=r.binding==='star'?['天禽']:r.binding==='earth'?[c?.earth||'']:r.binding==='heaven'?[chart.palaces.find(p=>p.residentStem)?.residentStem||'']:r.binding==='palace'||r.name==='宫名'?['中五']:[];}
 else{const n=directionPalaces.indexOf(id),cells=extensionDisplayCells(r);values=r.system?[-1,0,1].map(d=>cells[(n*3+d+24)%24]||''):[cells[n]||''];}
 const owners=values.flatMap(value=>cellPaletteElements(r,value,elementOf));
 return owners.filter((v,i)=>owners.findIndex(o=>o.element===v.element)===i);
}
export function squarePanelValues(r:CanvasRing,id:number){
 const n=directionPalaces.indexOf(id),cells=extensionDisplayCells(r);
 return n<0?[]:(r.system?[-1,0,1].map(d=>cells[(n*3+d+24)%24]||''):[cells[n]||'']).filter(Boolean);
}
export function SquareCanvas({rings,chart,base,onFocus,palette,elementOf,fixedIds=new Set<string>(),scale=1}:{rings:CanvasRing[];chart:Chart;base:boolean;palette:CanvasPalette;elementOf:(name:string)=>string|null;fixedIds?:Set<string>;scale?:number;onFocus:(id:number)=>void}){const {size}=squareMetrics(rings),zones=squareZones(rings,size);return <g data-square-grid fontFamily="Microsoft YaHei, sans-serif">{squarePalaces.map(id=>{const p=chart.palaces.find(p=>p.id===id),o=squareOrigin(id,size);return <g key={id} data-square-palace={id} transform={`translate(${o.x} ${o.y})`}>
 <rect x={12} y={12} width={size-24} height={size-24} rx={22} fill={palette==='celestial'?celestialColors.paper:id===5?'#f4f7ed':'#fffef9'} stroke={palette==='celestial'?celestialColors.gold:'#bac8af'} strokeWidth={2}/>
 <text data-square-focus={id} onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();onFocus(id);}} style={{cursor:'zoom-in'}} x={size*.055} y={size*.065} fontSize={size*.030} fontWeight={600} fill="#344537">{p?.name||'中五'} <tspan fontSize={size*.020} fontWeight={400} fill="#748568">{p?.element||'土'}</tspan></text>
 <text x={size*.94} y={size*.065} textAnchor="end" fontSize={size*.019} fill="#8b9981">{p?.direction||'中央'} ↗</text>
 {rings.map((r,i)=>{const z=zones[i],slot=directionPalaces.indexOf(id),cells=extensionDisplayCells(r),empty=id!==5&&(r.system?![-1,0,1].some(d=>cells[(slot*3+d+24)%24]):!cells[slot]),owners=squarePaletteOwners(r,id,chart,elementOf);return <g key={r.id} data-square-row={r.id} data-square-fixed-ring={fixedIds.has(r.id)?r.id:undefined}>
 {id!==5&&squarePanelValues(r,id).map((value,k,values)=>{const width=z.width/values.length,x=z.x+k*width,materials=cellPaletteElements(r,value,elementOf).filter((v,j,a)=>a.findIndex(o=>o.element===v.element)===j);return <g key={k} data-square-motion-panel={r.id} data-panel-actor={value.split('\n')[0]} data-panel-palace={id} pointerEvents="none">
 <rect data-auspice-cell-shape data-auspice-ring={r.id} data-auspice-palace={id} data-auspice-binding={r.binding} x={x+8} y={z.y+8} width={width-16} height={z.height-16} rx={z.core?20:8} stroke="#e0e6d8" strokeWidth={1.5} fill={palette==='celestial'?'#EDE7D9':r.binding==='star'?'#f1f5e9':r.binding==='door'?'#f8f3e9':'#f5f7f1'} fillOpacity={z.core?1:.28}/>
 {palette!=='original'&&palette!=='solid'&&materials.map((owner,j)=><g key={owner.element} data-square-palette={owner.element} data-square-palette-owner={owner.owner}>
 <rect x={x+8+j*(width-16)/materials.length} y={z.y+8} width={(width-16)/materials.length} height={z.height-16} rx={8} fill={palette==='textures'?`url(#element-texture-${owner.element})`:celestialFill(palette,owner.element,paletteMaterials[owner.element].color)}/>
 {palette==='textures'&&<rect x={x+8+j*(width-16)/materials.length} y={z.y+8} width={(width-16)/materials.length} height={z.height-16} rx={8} fill="#fffef9" fillOpacity={paletteMaterials[owner.element].wash}/>}
 </g>)}
 </g>;})}
 {id===5&&z.core&&<rect x={z.x+8} y={z.y+8} width={z.width-16} height={z.height-16} rx={20} stroke="#e0e6d8" strokeWidth={1.5} fill="#f1f5e9"/>}
 {id===5&&palette!=='original'&&palette!=='solid'&&owners.map((owner,j)=><g key={owner.element} data-square-palette={owner.element} data-square-palette-owner={owner.owner} pointerEvents="none">
 <rect x={z.x+8+j*(z.width-16)/owners.length} y={z.y+8} width={(z.width-16)/owners.length} height={z.height-16} rx={8} fill={palette==='textures'?`url(#element-texture-${owner.element})`:celestialFill(palette,owner.element,paletteMaterials[owner.element].color)}/>
 {palette==='textures'&&<rect x={z.x+8+j*(z.width-16)/owners.length} y={z.y+8} width={(z.width-16)/owners.length} height={z.height-16} rx={8} fill="#fffef9" fillOpacity={paletteMaterials[owner.element].wash}/>}
 </g>)}
 <path d={`M ${z.x+12} ${z.y+z.height-2} H ${z.x+z.width-12}`} stroke="#e1e7da" strokeWidth={1.5}/>
 <text textAnchor="middle" x={z.x+z.width/2} y={z.y+size*.022} fontSize={size*.015} fill="#839276">{z.caption}</text>
 {id!==5&&(empty||r.name==='四季')&&<text textAnchor="middle" dominantBaseline="middle" x={z.x+z.width/2} y={z.y+z.height*.50} fontSize={size*.023} fill="#65745e">{empty?'—':r.cells[slot]||'四时参照'}</text>}
 {id===5&&<g data-ring-state="dynamic" data-motion-id={'center-'+r.id} data-hour-marker={!base&&r.binding==='earth'&&centerScene(chart).hourLocated?'earth':undefined} data-hour-palace={!base&&r.binding==='earth'&&centerScene(chart).hourLocated?5:undefined}><text textAnchor="middle" dominantBaseline="middle" x={z.x+z.width/2} y={z.y+z.height*.50} fontSize={Math.min(size*.023,z.width/12)} fill="#43583d">{r.binding==='earth'?<>地盘 <tspan data-center-earth-stem data-term-name={chart.palaces.find(p=>p.id===5)?.earth}>{chart.palaces.find(p=>p.id===5)?.earth}</tspan>{!base&&centerScene(chart).hourLocated?' · 时干定位':''}</>:r.binding==='star'?<><tspan data-center-star-role="reference" data-term-name="天禽">天禽</tspan> · 本位{!base?' · 寄'+(chart.palaces.find(p=>p.residentStem)?.name||'待取'):''}</>:centerRingValue(r,chart,base)}</text></g>}
 {fixedIds.has(r.id)&&<FixedSquareFrame divisions={id===5?1:r.name.includes('节气')?3:Math.max(1,squarePanelValues(r,id).length)} palette={palette} id={r.id} x={z.x+8} y={z.y+8} width={z.width-16} height={z.height-16} scale={scale}/>}
 </g>;})}
 </g>;})}</g>;}
/** Reuse all rendered ring labels, badges and event descriptions in square rows. */
export function layoutSquareLabels(world:SVGGElement,design:CanvasDesign,settings:CanvasTypeSettings=defaultTypeSettings,skip=new Set<string>(),preparedGraphics?:CanvasLayoutGraphics){
 const {size}=squareMetrics(design.rings),zones=squareZones(design.rings,squareMetrics(design.rings).size),raw=world.getCTM();if(!raw)return;
 const matrixOf=(m:DOMMatrix)=>new DOMMatrix([m.a,m.b,m.c,m.d,m.e,m.f]);const wm=matrixOf(raw);
 const inverse=wm.inverse(),screenInverse=world.getScreenCTM()?.inverse();
 const graphics=preparedGraphics?selectCanvasLayoutGraphics(world,'square',skip,preparedGraphics):[...world.querySelectorAll<SVGGraphicsElement>('text,g > rect')].filter(e=>e.closest('[data-ring-id]')&&!skip.has(e.closest('[data-ring-id]')!.getAttribute('data-ring-id')!)&&!e.closest('defs,mask')&&e.closest('[data-ring-id]')?.getAttribute('data-ring-name')!=='四季');
 graphics.forEach(e=>{e.style.transform='';delete e.dataset.labelHull;delete e.dataset.squareTarget;delete e.dataset.squareCorner;delete e.dataset.squareCornerOwner;});
 // The read phase below queues writes until all groups have been collected.
 // Reuse only within this fit call, never across CSS writes or another frame.
 const readMatrices=new Map<SVGGraphicsElement,DOMMatrix>();
 const readMatrix=(el:SVGGraphicsElement)=>{let value=readMatrices.get(el);if(value)return value;const raw=el.getCTM();if(!raw)return null;value=matrixOf(raw);readMatrices.set(el,value);return value;};
 const apply:(()=>void)[]=[];
 const cornerLinks:{entries:SVGGraphicsElement[];main:SVGGraphicsElement;right:boolean;order:number}[]=[];
 const groups=new Map<string,{ring:number;palace:number;units:Map<Element,SVGGraphicsElement[]>}>();
 for(const el of graphics){
  const ri=design.rings.findIndex(r=>r.id===el.closest('[data-ring-id]')?.getAttribute('data-ring-id'));if(ri<0)continue;
  const b=measureSvgBox(el),ctm=readMatrix(el);if(!b.width||!b.height||!ctm)continue;
  const p=new DOMPoint(b.x+b.width/2,b.y+b.height/2).matrixTransform(inverse.multiply(ctm));
  const cell=el.closest('[data-canvas-cell]');const angle=cell?Number(cell.getAttribute('data-cell-angle')):Math.atan2(p.x,-p.y);
  const slot=(Math.round(angle/(Math.PI/4))%8+8)%8,palace=directionPalaces[slot],key=ri+':'+palace;
  if(!groups.has(key))groups.set(key,{ring:ri,palace,units:new Map()});
  const parent=el.parentElement!,unit=[...parent.children].some(e=>e.tagName.toLowerCase()==='rect')?parent:el;
  const list=groups.get(key)!.units.get(unit)||[];list.push(el);groups.get(key)!.units.set(unit,list);
 }
 for(const {ring,palace,units} of groups.values()){
  const origin=squareOrigin(palace,size),zone=zones[ring];
  const items=[...units.values()].map(entries=>{
   const data=entries.map(el=>{const matrix=inverse.multiply(readMatrix(el)!),b=el.getBoundingClientRect(),ps=[[b.left,b.top],[b.right,b.top],[b.left,b.bottom],[b.right,b.bottom]].map(([x,y])=>new DOMPoint(x,y).matrixTransform(screenInverse));return {el,matrix,left:Math.min(...ps.map(p=>p.x)),right:Math.max(...ps.map(p=>p.x)),top:Math.min(...ps.map(p=>p.y)),bottom:Math.max(...ps.map(p=>p.y))};});
   const x=Math.min(...data.map(d=>d.left)),y=Math.min(...data.map(d=>d.top));const names=entries.flatMap(el=>[el.getAttribute('data-term-name'),el.getAttribute('data-canvas-plain-text'),...[...el.querySelectorAll('[data-term-name]')].map(t=>t.getAttribute('data-term-name'))]).filter(Boolean) as string[];
   const owner=entries.map(el=>el.closest('[data-element]')?.getAttribute('data-element-owner')||el.getAttribute('data-term-name')).find(Boolean)||'';
   return {names,owner,data,x,y,width:Math.max(...data.map(d=>d.right))-x,height:Math.max(...data.map(d=>d.bottom))-y,yuan:entries.some(e=>e.closest('[data-yuan]')),element:entries.some(e=>e.closest('[data-element]')),symbol:entries.some(e=>e.hasAttribute('data-canvas-decoration-label')),primary:entries.some(e=>e.hasAttribute('data-label-primary'))};
  }).sort((a,b)=>Number(b.primary)-Number(a.primary));
  const primary=items.filter(i=>i.primary);
  const match=(item:typeof items[number])=>primary.find(p=>p.names.some(name=>name.trim()===item.owner.trim()));
  const corners=items.filter(i=>!i.primary&&(i.symbol||i.element)&&match(i)),secondary=items.filter(i=>!i.primary&&!corners.includes(i));
  const placements:{item:typeof items[number];cx:number;cy:number;scale:number}[]=[];
  for(const [isMain,itemsToPlace] of [[true,primary],[false,secondary]] as const){
   const columns=isMain?Math.max(1,primary.length):Math.min(zone.core?3:6,Math.max(1,secondary.length));
   const rows=Math.max(1,Math.ceil(itemsToPlace.length/columns)),areaX=origin.x+zone.x+20,areaWidth=zone.width-40,areaY=origin.y+zone.y+zone.height*(isMain?.30:.70),areaHeight=zone.height*(isMain?.40:.28);
   itemsToPlace.forEach((item,i)=>{const width=areaWidth/columns,height=areaHeight/rows,scale=Math.min(width*.88/item.width,height*.85/(item.yuan?16:item.height),isMain?(zone.core?9:5)*settings.percent/85:item.symbol?3.8*(settings.emojiPercent??65)/65:3.8*(settings.auxPercent??50)/50);
    placements.push({item,cx:areaX+(i%columns+.5)*width,cy:areaY+(Math.floor(i/columns)+.5)*height,scale});
   });
  }
  for(const item of corners){
   const main=match(item)!,target=placements.find(p=>p.item===main)!;
   const scale=Math.min(zone.width/Math.max(1,primary.length)*.15/item.width,zone.height*.16/item.height,3.8*(item.symbol?(settings.emojiPercent??65)/65:(settings.auxPercent??50)/50));
   const mainEl=main.data.find(d=>d.el.tagName.toLowerCase()==='text')!.el;
   const order=cornerLinks.filter(link=>link.main===mainEl&&link.right===item.symbol).length;
   placements.push({item,cx:target.cx,cy:target.cy,scale});
   cornerLinks.push({entries:item.data.map(d=>d.el),main:mainEl,right:item.symbol,order});
  }
  for(const {item,cx,cy,scale} of placements){
   const place=new DOMMatrix().translate(cx,cy).scale(scale).translate(-item.x-item.width/2,-item.y-item.height/2);
   item.data.forEach(({el,matrix})=>{const parent=readMatrix(el.parentElement as unknown as SVGGraphicsElement)!;const local=parent.inverse().multiply(wm).multiply(place).multiply(matrix);apply.push(()=>{el.dataset.squareOwner=String(palace);if(item.primary||item.yuan)el.dataset.squareTarget=JSON.stringify([cx,cy]);el.style.transformOrigin='0 0';el.style.transform=`matrix(${local.a},${local.b},${local.c},${local.d},${local.e},${local.f})`;});});
  }
 }
 for(const write of apply)write();
 // Center the visible glyph bounds as well as the SVG ink box.
 const screen=world.getScreenCTM();if(screen){
  const corrections=graphics.filter(el=>el.hasAttribute('data-square-target')).map(el=>{
   const [x,y]=JSON.parse(el.dataset.squareTarget!),p=new DOMPoint(x,y).matrixTransform(screen),b=el.getBoundingClientRect(),parent=(el.parentElement as unknown as SVGGraphicsElement).getScreenCTM()?.inverse();
   if(!parent)return null;const dx=p.x-(b.left+b.right)/2,dy=p.y-(b.top+b.bottom)/2;
   return {el,m:new DOMMatrix().translate(parent.a*dx+parent.c*dy,parent.b*dx+parent.d*dy).multiply(new DOMMatrix(el.style.transform))};
  });
  for(const correction of corrections)if(correction){const {el,m}=correction;el.style.transform=`matrix(${m.a},${m.b},${m.c},${m.d},${m.e},${m.f})`;}
 }
 // Attach after visible-glyph centering, so one-character stems and two-character
 // names use the same gap measured from their own ink, never the card width.
 const attachments=cornerLinks.map(link=>{
  const main=link.main.getBoundingClientRect(),boxes=link.entries.map(e=>e.getBoundingClientRect());
  const left=Math.min(...boxes.map(b=>b.left)),top=Math.min(...boxes.map(b=>b.top)),right=Math.max(...boxes.map(b=>b.right)),bottom=Math.max(...boxes.map(b=>b.bottom));
  const gap=Math.max(1,main.height*.08),x=link.right?main.right+gap:main.left-gap-(right-left),y=main.top+link.order*((bottom-top)+gap);
  return {link,dx:x-left,dy:y-top};
 });
 for(const {link,dx,dy} of attachments)for(const el of link.entries){
  const parent=(el.parentElement as unknown as SVGGraphicsElement).getScreenCTM()?.inverse();if(!parent)continue;
  const m=new DOMMatrix().translate(parent.a*dx+parent.c*dy,parent.b*dx+parent.d*dy).multiply(new DOMMatrix(el.style.transform));
  el.style.transform=`matrix(${m.a},${m.b},${m.c},${m.d},${m.e},${m.f})`;el.dataset.squareCorner=link.right?'emoji':'element';el.dataset.squareCornerOwner=link.main.getAttribute('data-canvas-plain-text')||'';
 }

}
