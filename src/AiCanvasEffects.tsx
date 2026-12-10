import {branchCells} from './extensionRings';
import {CanvasEffectControls} from './CanvasEffectControls';
import {useEffect,useId,useLayoutEffect,useRef,useState,type RefObject} from 'react';
import type {Chart} from './domain';
import type {CanvasDesign} from './canvasModel';
import type {AiTarget} from './ai/types';
import {useCurrentAiReport} from './AiAnalysisContext';
import {buildAuspiceArtwork,type LightTarget} from './auspiceArtwork';
import {AuspiceChime} from './auspiceEffects';
import {drawBestDirections} from './directionHighlight';
import {observeCanvasViewportResize} from './canvasViewportResize';
import './canvasAuspiceEffects.css';

const key='qinglan-ai-lights-v1';
const defaults={blue:true,red:true,gold:true,directions:true,motion:true,sound:false};
let aiLightsMemory:typeof defaults|null=null;
function loadLights(){try{return {...defaults,...JSON.parse(localStorage.getItem(key)||'{}')};}catch{return {...defaults};}}
export function aiElementIdentity(el:Element,chart:Chart){
 let binding=el.closest('[data-ring-binding]')?.getAttribute('data-ring-binding')||el.closest('[data-ring-system]')?.getAttribute('data-ring-system')||'';
 let name=el.getAttribute('data-term-name')||el.closest('[data-traditional-owner]')?.getAttribute('data-traditional-owner')||el.closest('[data-event-name]')?.getAttribute('data-event-name')||el.closest('[data-canvas-event]')?.getAttribute('data-auspice-event')||'';
 const resident=!!el.closest('[data-resident-label]')||/^寄[乙丙丁戊己庚辛壬癸]$/.test(name);
 if(el.closest('[data-center-earth-stem]'))binding='earth';
 if(el.closest('[data-center-star-role]'))binding='star';
 if(resident&&binding==='heaven')binding='resident';
 if(binding==='patterns'||el.closest('[data-canvas-event],[data-event-name]'))binding='event';
 const palaceOwner=el.closest('[data-cell-palace],[data-event-palace],[data-condition-palace],[data-square-owner],[data-square-palace]');
 const attribute=['data-cell-palace','data-event-palace','data-condition-palace','data-square-owner','data-square-palace'].map(k=>palaceOwner?.getAttribute(k)).find(Boolean);
 const outer=['monthGeneral','jianchu','heavenGeneral','lifeStages'].includes(binding);
 const slot=Number(el.closest('[data-label-slot]')?.getAttribute('data-label-slot')??el.closest('[data-canvas-cell]')?.getAttribute('data-canvas-cell'));
 const branch=outer&&Number.isFinite(slot)?branchCells[Math.floor(slot/2)%12]:undefined;
 const palace=el.closest('[data-center-star-role]')?5:branch?chart.palaces.find(p=>p.branches.includes(branch))?.id:el.closest('[data-center-earth-stem]')?5:attribute?Number(attribute):chart.palaces.find(p=>name===(binding==='star'?p.currentStar:binding==='door'?p.currentDoor:binding==='deity'?p.deity:binding==='resident'?p.residentStem:''))?.id;
 name=name.replace(/^寄/,'');
 return {palaceId:palace||0,layer:binding,name,branch};
}
export function AiCanvasEffects({svg,chart,layoutKey,active,shape,inner,outer,motion,controlsTarget,onTerm}:{onTerm?:(name:string)=>void;svg:RefObject<SVGSVGElement|null>;chart:Chart;layoutKey:string;active:boolean;shape:CanvasDesign['shape'];inner:number;outer:number;motion:boolean;controlsTarget?:HTMLElement|null}){
 const report=useCurrentAiReport(chart),[lights,setLights]=useState(loadLights),[counts,setCounts]=useState({good:0,bad:0,gold:0});
 const prefix='ai-light-'+useId().replace(/[^a-zA-Z0-9_-]/g,''),chime=useRef<AuspiceChime|null>(null);
 if(!chime.current)chime.current=new AuspiceChime();
 useEffect(()=>{aiLightsMemory=lights;try{localStorage.setItem(key,JSON.stringify(lights));window.dispatchEvent(new Event('qinglan-light-preference'));}catch{}},[lights]);
 useEffect(()=>()=>chime.current?.dispose(),[]);
 useLayoutEffect(()=>{
  const world=svg.current?.querySelector<SVGGElement>('[data-world]');if(!world)return;
  let clean:()=>void=()=>{},disposed=false,scheduled=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const clear=()=>{clean();clean=()=>{};chime.current?.stop();world.dataset.fortuneDirections='[]';world.dataset.auspiceCounts=JSON.stringify({good:0,bad:0,gold:0});};
  const draw=()=>{
   clear();if(disposed)return;
   world.dataset.analysisSource='ai';world.dataset.goldSystem='ai';
   if(!report||!active||document.hidden||world.dataset.motionPreparing==='true'||world.dataset.layoutPreparing==='true'||Number(world.dataset.motionActive)>0){setCounts({good:0,bad:0,gold:0});return;}
   const chosen=(list:AiTarget[],identity:ReturnType<typeof aiElementIdentity>)=>list.filter(t=>t.palaceId===identity.palaceId&&t.layer===identity.layer&&t.name===identity.name&&(!t.branch||t.branch===identity.branch));
   const targets:LightTarget[]=[],seen=new Set<string>();
   for(const el of world.querySelectorAll<SVGGraphicsElement>('[data-label-primary] [data-term-name],[data-label-primary][data-term-name],[data-resident-label][data-term-name],[data-center-earth-stem][data-term-name],[data-center-star-role][data-term-name],[data-canvas-event] text,[data-event-name] text,[data-traditional-kind] text')){
    if(el.closest('[data-ring-state="fixed"],defs,[data-ui]'))continue;
    const identity=aiElementIdentity(el,chart);if(!identity.palaceId||!identity.name)continue;
    const entity=[el.closest('[data-ring-id]')?.getAttribute('data-ring-id'),identity.palaceId,identity.layer,identity.name,identity.branch].join('|');if(seen.has(entity))continue;
    const limitations=chosen(report.highlights.unfavorable,identity),good=lights.blue?chosen(report.highlights.favorable,identity):[],bad=lights.red?limitations:[],focus=lights.gold?chosen(report.highlights.focus,identity):[];
    if(!good.length&&!bad.length&&!focus.length)continue;seen.add(entity);
    const binding=identity.layer==='resident'?'heaven':identity.layer==='event'?'patterns':identity.layer;
    targets.push({el,name:identity.name,names:[identity.name],palace:identity.palaceId,binding,branch:identity.branch,blue:!!good.length,red:!!bad.length,redReasons:bad.map(t=>t.reason),gold:focus.map((target,i)=>({id:`ai:${report.id}:${identity.palaceId}:${identity.layer}:${i}`,name:target.name,palace:target.palaceId,binding,limited:limitations.length>0,reason:target.reason,source:'AI · '+(target.branch?target.branch+'支 · ':'')+(target.sources||[]).join('、')})),goldPrimary:!!focus.length,source:'ai',actor:report.actor,reason:[...good,...bad,...focus].map(t=>t.reason).join('；')});
   }
   const overlays=lights.gold&&lights.directions?drawBestDirections(world,report.bestDirections,shape,inner,outer,prefix,motion&&!reduced.matches):[];
   for(const node of overlays)node.dataset.analysisSource='ai';
   const artwork=buildAuspiceArtwork(world,targets,prefix,{animate:lights.motion&&motion&&!reduced.matches});
   artwork.layer.dataset.analysisSource='ai';world.appendChild(artwork.layer);world.dataset.auspiceState='settled';world.dataset.auspiceFingerprint=chart.fingerprint;world.dataset.goldActor=report.actor;world.dataset.fortuneDirections=JSON.stringify(lights.gold&&lights.directions?report.bestDirections:[]);world.dataset.auspiceCounts=JSON.stringify(artwork.counts);setCounts(artwork.counts);
   clean=()=>{artwork.layer.remove();artwork.underlays.forEach(el=>el.remove());overlays.forEach(el=>el.remove());artwork.inks.forEach(el=>el.removeAttribute('data-auspice-ink'));};
   if(lights.red&&lights.sound&&artwork.counts.bad&&!reduced.matches&&world.closest('.canvas-workspace')?.getAttribute('data-upright-active')!=='true')chime.current?.start();
  };
  const schedule=()=>{if(!scheduled)scheduled=requestAnimationFrame(()=>{scheduled=requestAnimationFrame(()=>{scheduled=0;draw();});});};
  const start=()=>{if(scheduled){cancelAnimationFrame(scheduled);scheduled=0;}clear();world.dataset.auspiceState='waiting';};
  const visibility=()=>document.hidden?start():schedule();
  world.addEventListener('qinglan-motion-start',start);world.addEventListener('qinglan-motion-settled',schedule);document.addEventListener('visibilitychange',visibility);reduced.addEventListener('change',schedule);
  const resize=svg.current?observeCanvasViewportResize(svg.current,schedule):null;
  const unlock=()=>{chime.current?.unlock();schedule();};document.addEventListener('pointerdown',unlock,{once:true});
  const workspace=world.closest('.canvas-workspace'),soundMode=new MutationObserver(()=>{if(workspace?.getAttribute('data-upright-active')==='true')chime.current?.stop();else schedule();});if(workspace)soundMode.observe(workspace,{attributes:true,attributeFilter:['data-upright-active']});schedule();
  return()=>{disposed=true;soundMode.disconnect();document.removeEventListener('pointerdown',unlock);cancelAnimationFrame(scheduled);resize?.disconnect();clear();world.removeEventListener('qinglan-motion-start',start);world.removeEventListener('qinglan-motion-settled',schedule);document.removeEventListener('visibilitychange',visibility);reduced.removeEventListener('change',schedule);};
 },[svg,chart,report,layoutKey,active,shape,inner,outer,motion,prefix,lights]);
 const toggle=(field:keyof typeof defaults)=>setLights((value:typeof defaults)=>({...value,[field]:!value[field]}));
 return <CanvasEffectControls target={controlsTarget}><div className="auspice-controls" data-canvas-control data-analysis-source="ai" onPointerDown={e=>e.stopPropagation()}>
  <button aria-label="吉光（AI）" aria-pressed={lights.blue} onClick={()=>toggle('blue')}>吉光（AI）</button>
  <button className="purpose-gold-toggle" aria-label="用事金光（AI）" aria-pressed={lights.gold} onClick={()=>toggle('gold')}>用事金光（AI）</button>
  <button aria-label="最佳方位（AI）" aria-pressed={lights.gold&&lights.directions} disabled={!lights.gold} onClick={()=>toggle('directions')}>最佳方位（AI）</button>
  {lights.gold&&<button aria-label="重点金光动画（AI）" title="重点金光框内斜纹动画" aria-pressed={lights.motion} onClick={()=>toggle('motion')}>{lights.motion?'☀ 动效开':'☀ 动效关'}</button>}
  {report?.markers.filter(item=>item.palaceId===null).map(item=><button type="button" key={item.name} className="canvas-time-event" aria-label={'解释'+item.name} onClick={()=>onTerm?.(item.name)} title={item.interpretation}>{item.name}（AI）</button>)}
  <button aria-label="避凶（AI）" aria-pressed={lights.red} onClick={()=>{if(!lights.red)chime.current?.unlock();toggle('red');}}>避凶（AI）</button>
  {lights.red&&<button aria-label="避凶提示音（AI）" aria-pressed={lights.sound} onClick={()=>{if(!lights.sound)chime.current?.unlock();toggle('sound');}}>{lights.sound?'♫ 轻声':'♪ 静音'}</button>}
  <details><summary aria-label="AI光效说明">？</summary><div className="auspice-help"><b>本次 AI 判断</b><p>吉光、避凶、重点和最佳方位来自当前盘的 AI 报告。避凶只标出 AI 报告明确指出的不利项。不使用机械分数补齐 AI 结论。切回机械即可恢复原评分体系和光效。</p><p>关闭用事金光会同时隐藏最佳方位，重新开启后恢复方位开关原先的选择。换盘期间清除，落位后恢复；后台停止。减少动态效果时使用静态标记并静音。</p><small>蓝 {counts.good} · 金 {counts.gold} · 红 {counts.bad}</small></div></details>
 </div></CanvasEffectControls>;
}
