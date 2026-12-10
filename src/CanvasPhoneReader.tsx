import {useAiAnalysis} from './AiAnalysisContext';
import {useRef} from 'react';
import {useMeasuredContainerUnits} from './useMeasuredContainerUnits';
import {measurePhoneCompassLabels} from './phoneCompassLabelLayout';
import {AiPalaceReading} from './AiReportView';
import type {CanvasRing} from './canvasModel';
import {directionPalaces} from './canvasModel';
import {extensionDisplayCells} from './extensionLayout';
import {centerRingValue} from './CanvasCenter';
import {plainCanvasText} from './canvasEmoji';
import type {Chart} from './domain';
import type {CanvasTypeSettings} from './canvasTypeSettings';
import type {ReactNode} from 'react';
import './canvasPhoneReader.css';

export const phoneTypeSettings:CanvasTypeSettings={version:2,percent:80,auxPercent:75,emojiPercent:45,orientation:'tangent',font:'sans',autoSpread:true,annotationStyle:'classic'};
/** View-only widths. Never write these into the user's saved design. */
export function phoneReadingRings(rings:CanvasRing[]):CanvasRing[]{
 return rings.map(r=>({...r,width:r.name.includes('节气')?720:r.binding==='patterns'?720:r.binding==='star'?560:r.binding==='heaven'||r.binding==='earth'?520:r.system?440:360}));
}
export function phonePalaceValues(r:CanvasRing,id:number):string[]{
 const slot=directionPalaces.indexOf(id);if(slot<0)return [];
 const cells=extensionDisplayCells(r);
 return [...new Set((r.system?[-1,0,1].map(d=>cells[(slot*3+d+24)%24]):[cells[slot]]).filter(Boolean).flatMap(v=>v.split('\n')))];
}
export type PhoneAnnotation={text:string;term:string;detail:string;palace:number;ring:string};
/** Read the already rendered labels and event evidence. No second rules engine. */
export function collectPhoneAnnotations(world:SVGGElement):PhoneAnnotation[]{
 const entries:PhoneAnnotation[]=[];
 for(const el of world.querySelectorAll<SVGTextElement>('[data-ring-id] text')){
  if(el.hasAttribute('data-label-primary')||el.closest('defs,mask,[data-search-highlights]'))continue;
  const ring=el.closest('[data-ring-id]')!.getAttribute('data-ring-id')!;
  const cell=el.closest('[data-canvas-cell]');
  const event=el.closest('[data-event-palace],[data-condition-palace],[data-net-palace],[data-door-palace],[data-jade-door],[data-hour-palace],[data-deity-palace],[data-return-palace]');
  const explicit=event&&['data-event-palace','data-condition-palace','data-net-palace','data-door-palace','data-jade-door','data-hour-palace','data-deity-palace','data-return-palace'].map(a=>event.getAttribute(a)).find(v=>v!==null);
  const angle=Number(el.dataset.labelCell??cell?.getAttribute('data-cell-angle'));
  const palace=explicit?Number(explicit):cell?Number(cell.getAttribute('data-cell-palace')):Number.isFinite(angle)?directionPalaces[(Math.round(angle/(Math.PI/4))%8+8)%8]:null;
  if(!palace)continue;
  const plain=(el.getAttribute('data-canvas-plain-text')||plainCanvasText(el)).trim();if(!plain)continue;
  const owner=el.closest('[data-element-owner]')?.getAttribute('data-element-owner');
  const text=owner?`${owner} · ${plain}`:plain;
  const detail=el.querySelector('title')?.textContent||el.parentElement?.querySelector('title')?.textContent||'';
  const term=el.getAttribute('data-term-name')||plain;
  if(!entries.some(e=>e.ring===ring&&e.palace===palace&&e.text===text&&e.detail===detail))entries.push({ring,palace,text,term,detail});
 }
 return entries;
}

const palaceOrder=[4,9,2,3,5,7,8,1,6];
export function PhoneCompassLabels({rings,chart,palace,onPalace}:{rings:CanvasRing[];chart:Chart;palace:number;onPalace:(id:number)=>void}){
 const ref=useRef<HTMLDivElement>(null);useMeasuredContainerUnits(ref,true,'.infinite-stage',measurePhoneCompassLabels);
 return <div ref={ref} className="phone-compass-labels" aria-label="罗盘大字宫位">{directionPalaces.map((id,i)=>{
  const p=chart.palaces.find(p=>p.id===id)!,star=rings.find(r=>r.binding==='star'),door=rings.find(r=>r.binding==='door');
  const names=[star?.cells[i]?.split('\n')[0],door?.cells[i]].filter(Boolean).join(' · '),label=p.direction.replace(/^正/,'')+'·'+p.name;
  return <button key={id} data-app-palace={id} aria-label={label} aria-pressed={palace===id} style={{left:'50%',top:'50%'}} onClick={()=>onPalace(id)}><b>{label}</b><span>{names}</span></button>;
 })}</div>;
}
export function CanvasPhoneReader({rings,chart,base,palace,onPalace,annotations,onTerm,preparing=false,comprehensive}:{rings:CanvasRing[];chart:Chart;base:boolean;palace:number;onPalace:(id:number)=>void;annotations:PhoneAnnotation[];preparing?:boolean;onTerm:(name:string,detail:string)=>void;comprehensive?:ReactNode}){
 const current=chart.palaces.find(p=>p.id===palace)!,analysis=useAiAnalysis();
 return <section className="phone-reader" aria-label="免缩放读盘" aria-busy={preparing||undefined}>
  <header><span>{preparing?'正在换盘 · 暂示上一盘':'全盘看方位 · 分宫读全字'}</span><h2>{current.name} <small>{current.direction} · {current.element}</small></h2><p>轻点九宫或盘面切换，主字与事件不需要缩放。</p></header>
  <div className="phone-palaces" aria-label="选择阅读宫位">{palaceOrder.map(id=>{const p=chart.palaces.find(p=>p.id===id)!;return <button key={id} aria-pressed={id===palace} onClick={()=>onPalace(id)}><b>{p.name}</b><small>{p.direction}</small><span>{id===5?'本位天禽 · 中宫':p.currentStar+' · '+p.currentDoor}</span><span>{id===5?'地盘 '+p.earth:p.deity+' · 天'+p.heaven+'／地'+p.earth}</span></button>;})}</div>
  {analysis.source==='ai'?<AiPalaceReading chart={chart} palaceId={palace}/>:comprehensive}
  <div className="phone-ring-readings">{rings.map((r,i)=>{const names=palace===5?[centerRingValue(r,chart,base)]:phonePalaceValues(r,palace),extra=annotations.filter(a=>a.ring===r.id&&a.palace===palace);return <article key={r.id} data-phone-ring={r.id}><h3><span>{String(i+1).padStart(2,'0')}</span>{r.name}</h3><div className="phone-main-names">{names.length?names.map((name,j)=><button key={j} onClick={()=>onTerm(name,'')}>{name}</button>):<span>本宫无该圈成员</span>}</div>{extra.length>0&&<div className="phone-annotations">{extra.map((a,j)=><button key={j} onClick={()=>onTerm(a.term,a.detail)}>{a.text}</button>)}</div>}</article>;})}</div>
  <p className="phone-reader-note">五行属于名词，颜色不表示吉凶。事件沿用当前盘面，点击可查看条件与释义。</p>
 </section>;
}
