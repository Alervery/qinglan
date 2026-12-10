import {useAiAnalysis,useCurrentAiReport} from './AiAnalysisContext';
import {eventGrade} from './eventCollectionPresentation';
import type {Chart} from './domain';
import type {CanvasRing,CanvasDesign} from './canvasModel';
import {directionPalaces,polar} from './canvasModel';
import {canvasEventBadges} from './canvasEventBadges';
import type {ActionRole} from './scoring/chartFacts';

/** Added as ordinary annotation groups so existing circle/octagon/square packing applies. */
function MechanicalCanvasEventBadges({chart,rings,bounds,shape,actor='client'}:{chart:Chart;rings:CanvasRing[];bounds:{inner:number;outer:number}[];shape:CanvasDesign['shape'];actor?:ActionRole}){
 const host=rings.findIndex(r=>r.binding==='star');
 const index=host>=0?host:rings.findIndex(r=>r.binding==='heaven'||r.binding==='door'||r.binding==='deity');
 if(index<0)return null;
 const r=rings[index],bound=bounds[index];
 const order=new Map<number,number>();
 return <g data-canvas-events-layer>{canvasEventBadges(chart,new Set(rings.map(r=>r.binding||'')),actor).map(badge=>{
  const slot=directionPalaces.indexOf(badge.palace),angle=slot*Math.PI/4;
  const pos=polar((bound.inner+bound.outer)/2*(shape==='octagon'?Math.cos(Math.PI/8):1),angle);
  const before=order.get(badge.palace)||0;order.set(badge.palace,before+1);
  const label=badge.roleLabel?badge.name+'·'+eventGrade(badge.kind||'condition',badge.roleLabel,badge.name):badge.name;
  const width=Math.max(46,label.length*12+12);
  return <g key={badge.palace+'-'+badge.name} data-canvas-event={badge.name} data-canvas-cell={slot} data-cell-angle={angle} data-cell-palace={badge.palace} data-event-result-names={JSON.stringify(badge.results.map(r=>r.name))} data-auspice-event={badge.lightName} data-event-palace={badge.palace} data-ring-id={r.id} data-ring-binding={r.binding} data-ring-name={r.name} data-ring-state="dynamic" data-motion-event transform={`translate(${pos.x} ${pos.y+140+before*24})`}>
   <rect x={-width/2} y={-8} width={width} height={16} rx={4} fill="#f5f1e7" stroke="#9b927d" strokeWidth={.6}/>
   <text data-term-name={badge.term} textAnchor="middle" dominantBaseline="middle" fontSize={12} fill="#716953">{label}</text>
   <title>{`${badge.name} · ${badge.palace}宫\n${badge.detail}`}</title>
  </g>;
 })}</g>;
}

export function CanvasEventBadges(props:Parameters<typeof MechanicalCanvasEventBadges>[0]){
 const {source}=useAiAnalysis(),report=useCurrentAiReport(props.chart);
 if(source==='local')return <MechanicalCanvasEventBadges {...props}/>;
 if(!report)return null;
 const index=props.rings.findIndex(r=>r.binding==='star'||r.binding==='heaven'||r.binding==='door');if(index<0)return null;
 const ring=props.rings[index],bound=props.bounds[index],order=new Map<number,number>();
 const items=[...report.patterns,...report.markers].filter(item=>item.palaceId!==null&&item.palaceId!==5);
 return <g data-canvas-events-layer data-analysis-source="ai">{items.map((item,i)=>{
  const palace=item.palaceId!,slot=directionPalaces.indexOf(palace),angle=slot*Math.PI/4,pos=polar((bound.inner+bound.outer)/2*(props.shape==='octagon'?Math.cos(Math.PI/8):1),angle),before=order.get(palace)||0;order.set(palace,before+1);
  const label=item.name+'（AI）',width=Math.max(54,label.length*12+12);
  return <g key={palace+'-'+item.name+'-'+i} data-canvas-event={item.name} data-auspice-event={item.name} data-event-name={item.name} data-cell-palace={palace} data-event-palace={palace} data-canvas-cell={slot} data-cell-angle={angle} data-ring-id={ring.id} data-ring-binding={ring.binding} data-ring-name={ring.name} data-ring-state="dynamic" data-analysis-source="ai" data-motion-event transform={`translate(${pos.x} ${pos.y+140+before*24})`}><rect x={-width/2} y={-8} width={width} height={16} rx={4} fill="#f7f1df" stroke="#ad9459" strokeWidth={.7}/><text data-term-name={item.name} textAnchor="middle" dominantBaseline="middle" fontSize={12} fill="#74623d">{label}</text><title>{item.interpretation+'\n'+item.conditions.join('\n')}</title></g>;
 })}</g>;
}
