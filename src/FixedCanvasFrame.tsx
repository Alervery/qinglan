import type {CanvasPalette} from './canvasPalette';
import {polar,type CanvasRing} from './canvasModel';

// Neutral engraved rails identify the fixed map. Their screen weight stays
// legible when zooming out; they carry no element or auspiciousness meaning.
const defaultInk='#62716c',defaultPaper='#fffdf5';
const safeScale=(scale:number)=>Math.max(.04,scale);
function rimPoint(radius:number,angle:number,shape:'circle'|'octagon'){
 const delta=angle-Math.round(angle/(Math.PI/4))*Math.PI/4;
 return polar(radius*(shape==='octagon'?Math.cos(Math.PI/8)/Math.cos(delta):1),angle);
}
function Rim({radius,shape,...props}:{radius:number;shape:'circle'|'octagon';stroke:string;strokeWidth:number;strokeOpacity?:number}){
 return shape==='circle'?<circle r={radius} {...props} vectorEffect="non-scaling-stroke"/>:
  <polygon points={Array.from({length:8},(_,i)=>{const p=polar(radius,(i+.5)*Math.PI/4);return `${p.x},${p.y}`;}).join(' ')} {...props} vectorEffect="non-scaling-stroke"/>;
}
export function FixedRingFrame({id,ring,inner,outer,shape,scale,palette}:{ring?:CanvasRing;palette?:CanvasPalette;id:string;inner:number;outer:number;shape:'circle'|'octagon';scale:number}){
 const ink=palette==='celestial'?'#A88C56':defaultInk,paper=palette==='celestial'?'#F7F3E8':defaultPaper;
 const zoom=safeScale(scale),gap=Math.min(2.8/zoom,(outer-inner)*.16);
 const terms=ring?.name==='二十四节气 · 一气统三',parts=terms||ring?.system?24:ring?.cells.length||8;
 const dividers=Array.from({length:parts},(_,i)=>({angle:(i-.5-(terms?1:0))*Math.PI*2/parts,start:inner,end:outer,major:parts===8||(terms?i%3===0:i%3===2)})).filter((_,i)=>ring?.name!=='四季'||ring.cells[i]!==ring.cells[(i-1+parts)%parts]);
 if(terms)for(let i=0;i<72;i++)if(i%3)dividers.push({angle:(i-4.5)*Math.PI/36,start:inner+38,end:(inner+outer)/2,major:false});
 return <g data-fixed-frame="ring" data-fixed-ring={id} pointerEvents="none" fill="none" aria-hidden="true">
  <g data-fixed-cell-dividers>{dividers.map(({angle,start,end,major},i)=>{
   const p=rimPoint(start,angle,shape),q=rimPoint(end,angle,shape),dx=q.x-p.x,dy=q.y-p.y,length=Math.hypot(dx,dy),offset=Math.min(1.65/zoom,(outer-inner)*.08),ox=-dy/length*offset,oy=dx/length*offset;
   return <g key={i} data-fixed-divider={major?'palace':'cell'}>
    <path d={`M ${p.x} ${p.y} L ${q.x} ${q.y}`} stroke={paper} strokeWidth={major?2.6:1.5} vectorEffect="non-scaling-stroke"/>
    <path d={`M ${p.x} ${p.y} L ${q.x} ${q.y}`} stroke={ink} strokeWidth={major?.95:.55} strokeOpacity={major?1:.65} vectorEffect="non-scaling-stroke"/>
    {major&&<path d={`M ${p.x+ox} ${p.y+oy} L ${q.x+ox} ${q.y+oy}`} stroke={ink} strokeWidth={.45} strokeOpacity={.65} vectorEffect="non-scaling-stroke"/>}
   </g>;
  })}</g>
  {terms&&<Rim radius={(inner+outer)/2} shape={shape} stroke={ink} strokeWidth={.6} strokeOpacity={.7}/>}
  {[{r:inner,inset:inner+gap},{r:outer,inset:outer-gap}].map(({r,inset},i)=><g key={i}>
   <Rim radius={r} shape={shape} stroke={paper} strokeWidth={3.6}/>
   <Rim radius={r} shape={shape} stroke={ink} strokeWidth={1.35}/>
   <Rim radius={inset} shape={shape} stroke={ink} strokeWidth={.6} strokeOpacity={.7}/>
  </g>)}
  {Array.from({length:8},(_,i)=>{const p=rimPoint(outer,(i+.5)*Math.PI/4,shape);return <g key={i} transform={`translate(${p.x} ${p.y}) scale(${1/zoom})`}><rect data-fixed-pin x={-1.6} y={-1.6} width={3.2} height={3.2} rx={.35} fill={ink} stroke={paper} strokeWidth={.65}/></g>;})}
 </g>;
}
export function FixedSquareFrame({id,x,y,width,height,scale,palette,divisions=1}:{divisions?:number;palette?:CanvasPalette;id:string;x:number;y:number;width:number;height:number;scale:number}){
 const ink=palette==='celestial'?'#A88C56':defaultInk,paper=palette==='celestial'?'#F7F3E8':defaultPaper;
 const zoom=safeScale(scale),gap=Math.min(2.6/zoom,Math.min(width,height)*.15),cut=Math.min(5/zoom,Math.min(width,height)*.18);
 const right=x+width,bottom=y+height;
 const outline=`M ${x+cut} ${y} H ${right-cut} L ${right} ${y+cut} V ${bottom-cut} L ${right-cut} ${bottom} H ${x+cut} L ${x} ${bottom-cut} V ${y+cut} Z`;
 return <g data-fixed-frame="square" data-fixed-ring={id} pointerEvents="none" fill="none" aria-hidden="true">
  {Array.from({length:Math.max(0,divisions-1)},(_,i)=>{const px=x+width*(i+1)/divisions;return <g key={'divider-'+i} data-fixed-divider="cell">
   <path d={`M ${px} ${y+gap} V ${bottom-gap}`} stroke={paper} strokeWidth={2.6} vectorEffect="non-scaling-stroke"/>
   <path d={`M ${px} ${y+gap} V ${bottom-gap}`} stroke={ink} strokeWidth={.85} vectorEffect="non-scaling-stroke"/>
  </g>;})}
  <path d={outline} stroke={paper} strokeWidth={3.2} vectorEffect="non-scaling-stroke"/>
  <path d={outline} stroke={ink} strokeWidth={1.25} vectorEffect="non-scaling-stroke"/>
  <rect x={x+gap} y={y+gap} width={width-2*gap} height={height-2*gap} rx={Math.max(0,cut-gap)} stroke={ink} strokeWidth={.55} strokeOpacity={.65} vectorEffect="non-scaling-stroke"/>
  {[[x+cut,y],[right-cut,y],[x+cut,bottom],[right-cut,bottom]].map(([px,py],i)=><g key={i} transform={`translate(${px} ${py}) scale(${1/zoom})`}><rect data-fixed-pin x={-1.2} y={-1.2} width={2.4} height={2.4} rx={.25} fill={ink} stroke={paper} strokeWidth={.5}/></g>)}
 </g>;
}
