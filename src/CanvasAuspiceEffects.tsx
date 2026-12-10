import {useAiAnalysis} from './AiAnalysisContext';
import {observeCanvasViewportResize} from './canvasViewportResize';
import {AiCanvasEffects} from './AiCanvasEffects';
import {CanvasEffectControls} from './CanvasEffectControls';
import {deityHasWonderDoor} from './deityClassification';
import type {ActionRole} from './scoring/chartFacts';
import {useEffect,useId,useLayoutEffect,useMemo,useRef,useState,type RefObject} from 'react';
import type {Chart} from './domain';
import {AuspiceChime,displayEventAuspice as eventAuspice,memberAuspice,extensionMemberAuspice,type AuspiceKind} from './auspiceEffects';
import {canvasTimeEvents} from './canvasEventBadges';
import {useLocalPurpose,useLocalPurposeDetail} from './scoring/purposePreference';
import {purposeGold,goldForTerm,isPlanPrimaryGold,specialistFocusDoors} from './purposeGold';
import {useScoringSystem,useQfdkPurpose} from './scoring/systemPreference';
import {buildAuspiceArtwork,type LightTarget} from './auspiceArtwork';
import {wonderRestrictions} from './wonderAuspice';
import {drawBestDirections,bestDirectionPalaces} from './directionHighlight';
import {cloudEdition,cloudOrigin} from './cloud/client';
import {useCloudAnalysis} from './cloud/useAnalysis';
import type {CanvasDesign} from './canvasModel';
import './canvasAuspiceEffects.css';
const goldKey='qinglan-purpose-gold-v1';
const goldMotionKey='qinglan-purpose-gold-motion-v1';
const directionKey='qinglan-great-fortune-direction-v1';
const emptyCounts=()=>({good:0,bad:0,gold:0});
const mechanicalLightsKey='qinglan-mechanical-lights-v1';
function loadMechanicalLights(){try{const saved=JSON.parse(localStorage.getItem(mechanicalLightsKey)||'null');return {enabled:saved?.enabled!==false,avoid:saved?.avoid!==false,sound:saved?.sound!==false};}catch{return {enabled:true,avoid:true,sound:true};}}


function MechanicalCanvasAuspiceEffects({svg,chart,layoutKey,active,shape,inner,outer,motion,actor='client',controlsTarget,onTerm}:{onTerm?:(name:string)=>void;actor?:ActionRole;svg:RefObject<SVGSVGElement|null>;chart:Chart;layoutKey:string;active:boolean;shape:CanvasDesign['shape'];inner:number;outer:number;motion:boolean;controlsTarget?:HTMLElement|null}){
 const [initialLights]=useState(loadMechanicalLights);const [enabled,setEnabled]=useState(initialLights.enabled),[avoid,setAvoid]=useState(initialLights.avoid),[sound,setSound]=useState(initialLights.sound),[gold,setGold]=useState(()=>{try{return localStorage.getItem(goldKey)!=='false';}catch{return true;}}),[counts,setCounts]=useState(emptyCounts);
 useEffect(()=>{try{localStorage.setItem(mechanicalLightsKey,JSON.stringify({enabled,avoid,sound}));window.dispatchEvent(new Event('qinglan-light-preference'));}catch{}},[enabled,avoid,sound]);
 const [purpose]=useLocalPurpose(),[variant]=useLocalPurposeDetail(purpose);
 const scoringSystem=useScoringSystem(),qfdkPurpose=useQfdkPurpose();
 const [goldMotion,setGoldMotion]=useState(()=>{try{return localStorage.getItem(goldMotionKey)!=='false';}catch{return true;}});
 const [showDirections,setShowDirections]=useState(()=>{try{return localStorage.getItem(directionKey)!=='false';}catch{return true;}});
 useEffect(()=>{const sync=(e:StorageEvent)=>{if(e.key===goldKey||e.key===null){try{setGold(localStorage.getItem(goldKey)!=='false');}catch{}}if(e.key===directionKey||e.key===null){try{setShowDirections(localStorage.getItem(directionKey)!=='false');}catch{}}};window.addEventListener('storage',sync);return()=>window.removeEventListener('storage',sync);},[]);
 const canGold=active&&chart.timeBasis?.scene!=='birth';
 const focusDoors=useMemo(()=>canGold?specialistFocusDoors(purpose,variant,scoringSystem):[],[canGold,purpose,variant,scoringSystem]);
 const fromCloud=cloudEdition&&!!cloudOrigin(chart);
 const cloud=useCloudAnalysis(chart,{purpose,variant,actor,system:scoringSystem,qfdkPurpose},gold&&canGold);
 const plan=useMemo(()=>gold&&canGold?(fromCloud?cloud?.gold||null:purposeGold(chart,purpose,variant,scoringSystem,qfdkPurpose)):null,[gold,canGold,chart,purpose,variant,scoringSystem,qfdkPurpose,fromCloud,cloud]);
 const wonderLimits=useMemo(()=>avoid&&active?wonderRestrictions(chart,actor,purpose,variant):null,[avoid,active,chart,actor,purpose,variant]);
 const bestDirections=useMemo(()=>gold&&active&&showDirections&&chart.timeBasis?.scene!=='birth'?(fromCloud?cloud?.best||[]:bestDirectionPalaces(chart,actor,purpose,variant,scoringSystem,qfdkPurpose)):[],[chart,gold,active,showDirections,actor,purpose,variant,scoringSystem,qfdkPurpose,fromCloud,cloud]);
 const prefix='auspice-'+useId().replace(/[^a-zA-Z0-9_-]/g,'');
 const chime=useRef<AuspiceChime|null>(null);if(!chime.current)chime.current=new AuspiceChime();
 useLayoutEffect(()=>()=>chime.current?.dispose(),[]);
 useLayoutEffect(()=>{
  const world=svg.current?.querySelector<SVGGElement>('[data-world]');if(!world)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');let layer:SVGGElement|null=null,inks:Element[]=[],underlays:SVGElement[]=[],directionOverlays:SVGElement[]=[],disposed=false,firstFrame=0,paintFrame=0;
  const clear=()=>{layer?.remove();layer=null;for(const el of underlays)el.remove();underlays=[];for(const el of directionOverlays)el.remove();directionOverlays=[];for(const el of inks)el.removeAttribute('data-auspice-ink');inks=[];chime.current?.stop();};
  const resetCounts=()=>{setCounts(v=>v.good||v.bad||v.gold?emptyCounts():v);world.dataset.auspiceCounts=JSON.stringify(emptyCounts());};
  const palaceOf=(el:Element)=>{
   const direct=el.closest('[data-cell-palace],[data-event-palace],[data-condition-palace],[data-square-owner]');
   const value=direct?.getAttribute('data-cell-palace')||direct?.getAttribute('data-event-palace')||direct?.getAttribute('data-condition-palace')||direct?.getAttribute('data-square-owner')||el.querySelector('[data-square-owner]')?.getAttribute('data-square-owner');
   if(value)return Number(value);
   const name=el.getAttribute('data-traditional-owner'),binding=el.closest('[data-ring-binding]')?.getAttribute('data-ring-binding');
   return (binding==='star'&&name==='天禽'?chart.palaces.find(p=>p.residentStem):chart.palaces.find(p=>name===(binding==='star'?p.currentStar:binding==='door'?p.currentDoor:binding==='deity'?p.deity:'')))?.id||0;
  };
  const draw=()=>{
   clear();if(disposed)return;
   if(world.dataset.motionPreparing==='true'||world.dataset.layoutPreparing==='true'||!active||!enabled&&!avoid&&!plan&&!bestDirections.length||document.visibilityState==='hidden'||Number(world.dataset.motionActive)>0){resetCounts();world.dataset.fortuneDirections='[]';return;}
   directionOverlays=drawBestDirections(world,bestDirections,shape,inner,outer,prefix,motion&&!reduced.matches);
   world.dataset.fortuneDirections=JSON.stringify(bestDirections);
   const targets:LightTarget[]=[],seen=new Map<Element,LightTarget>(),entities=new Map<string,LightTarget>();
   const add=(el:Element,kind:AuspiceKind|null,name:string,palace:number,binding='',system='',goldNames=[name])=>{
    if(!palace||palace===5&&binding!=='earth')return;
    const stem=name.replace(/^寄/,''),plate=name.startsWith('寄')?'resident':binding;
    const redReasons=wonderLimits?.get([palace,plate,stem].join('|'))||[];
    const isFocusDoor=binding==='door'&&focusDoors.includes(name);
    const blue=enabled&&kind==='good',red=avoid&&(redReasons.length>0||kind==='bad'&&!isFocusDoor),supports=plan?goldNames.flatMap(n=>goldForTerm(plan.items,n,binding,system,palace)):[];
    if(!blue&&!red&&!supports.length)return;
    const ring=el.closest('[data-ring-id]')?.getAttribute('data-ring-id'),entity=ring&&['door','star','deity','heaven','earth'].includes(binding)?[ring,binding,palace,name].join('|'):'';
    const primary=!!plan&&supports.length>0&&isPlanPrimaryGold(plan,name,system||binding,palace);
    const previous=seen.get(el)||(entity?entities.get(entity):undefined);if(previous){previous.blue||=blue;previous.red||=red;previous.redReasons=[...new Set([...(previous.redReasons||[]),...redReasons])];previous.gold.push(...supports);previous.goldPrimary ||= primary;if(!previous.names.includes(name))previous.names.push(name);seen.set(el,previous);return;}
    const target:LightTarget={el:el as SVGGraphicsElement,name,names:[name],palace,binding,blue,red,redReasons,gold:supports,goldPrimary:primary};seen.set(el,target);if(entity)entities.set(entity,target);targets.push(target);
   };
   for(const el of world.querySelectorAll('[data-ring-index][data-ring-state="dynamic"] [data-label-primary] [data-term-name]')){
    const name=el.getAttribute('data-term-name')!,binding=el.closest('[data-ring-binding]')?.getAttribute('data-ring-binding')||'',system=el.closest('[data-ring-system]')?.getAttribute('data-ring-system')||'',palace=palaceOf(el);
    add(el,binding==='patterns'?eventAuspice(name,chart,palace,actor):memberAuspice(name,binding,actor,chart.pillars[1]?.[1],deityHasWonderDoor(chart.palaces.find(p=>p.id===palace)))||extensionMemberAuspice(name,system),name,palace,binding,system);
   }
   for(const el of world.querySelectorAll('[data-ring-state="dynamic"] [data-resident-label][data-term-name]')){
    const name=el.getAttribute('data-term-name')||'',binding=el.closest('[data-ring-binding]')?.getAttribute('data-ring-binding')||'',palace=palaceOf(el);
    if(binding==='heaven')add(el,memberAuspice(name,binding,actor),name,palace,binding);
   }
   for(const el of world.querySelectorAll('[data-center-earth-stem][data-term-name]')){
    const name=el.getAttribute('data-term-name')||'';add(el,memberAuspice(name,'earth',actor),name,5,'earth');
   }
   for(const el of world.querySelectorAll('[data-ring-state="dynamic"] [data-traditional-kind]'))add(el,el.getAttribute('data-traditional-kind') as AuspiceKind,el.getAttribute('data-traditional-owner')||'',palaceOf(el),el.closest('[data-ring-binding]')?.getAttribute('data-ring-binding')||'',el.closest('[data-ring-system]')?.getAttribute('data-ring-system')||'');
   for(const el of world.querySelectorAll('[data-canvas-event]')){
    const name=el.getAttribute('data-auspice-event')||'',text=el.querySelector('text'),palace=palaceOf(el);
    let names=[name];try{names.push(...JSON.parse(el.getAttribute('data-event-result-names')||'[]'));}catch{}
    if(text)add(text,eventAuspice(name,chart,palace,actor),name,palace,'patterns','',names);
   }
   for(const el of world.querySelectorAll('[data-ring-state="dynamic"] [data-extension-marker]')){
    const name=el.getAttribute('data-extension-owner')||'',system=el.closest('[data-ring-system]')?.getAttribute('data-ring-system')||'',text=el.querySelector('text');
    if(text)add(text,extensionMemberAuspice(name,system),name,palaceOf(el),'',system);
   }
   for(const el of world.querySelectorAll('[data-event-name]')){
    const name=el.getAttribute('data-event-name')||'',text=el.querySelector('text'),palace=palaceOf(el);
    if(text)add(text,eventAuspice(name,chart,palace,actor),name,palace,'patterns');
   }
   for(const el of world.querySelectorAll('[data-motion-event] text,[data-condition-palace] text,[data-jade-door] text,[data-three-deception] text')){
    const palace=palaceOf(el),text=el.getAttribute('data-canvas-plain-text')||el.textContent||'';
    for(const r of chart.results)if(text.includes(r.name))add(el,eventAuspice(r.name,chart,palace,actor),r.name,palace,'patterns');
   }
   for(const el of world.querySelectorAll('[data-strike-count],[data-tomb-count]'))if(Number(el.getAttribute('data-strike-count'))>0||Number(el.getAttribute('data-tomb-count'))>0)add(el,'bad','击刑／入墓',palaceOf(el));
   const artwork=buildAuspiceArtwork(world,targets,prefix,{animate:goldMotion&&!reduced.matches});layer=artwork.layer;inks=artwork.inks;underlays=artwork.underlays;
   world.appendChild(layer);setCounts(artwork.counts);world.dataset.auspiceState='settled';world.dataset.auspiceFingerprint=chart.fingerprint;world.dataset.auspiceActor=actor;world.dataset.auspiceCounts=JSON.stringify(artwork.counts);
   world.dataset.goldPurpose=purpose;world.dataset.goldVariant=variant;world.dataset.goldActor='client';world.dataset.goldSystem=scoringSystem;world.dataset.goldQfdkPurpose=qfdkPurpose;
   if(avoid&&sound&&artwork.counts.bad&&!reduced.matches&&world.closest('.canvas-workspace')?.getAttribute('data-upright-active')!=='true')chime.current?.start();
  };
  const scheduleDraw=()=>{if(firstFrame||paintFrame)return;firstFrame=requestAnimationFrame(()=>{firstFrame=0;paintFrame=requestAnimationFrame(()=>{paintFrame=0;draw();});});};
  const start=()=>{cancelAnimationFrame(firstFrame);cancelAnimationFrame(paintFrame);firstFrame=paintFrame=0;clear();resetCounts();world.dataset.fortuneDirections='[]';world.dataset.auspiceState='waiting';};
  const visibility=()=>{if(document.visibilityState==='hidden')start();else scheduleDraw();};
  // Switching to Settings can recalculate while the canvas is display:none.
  // Redraw when the SVG is visible again, after it regains measurable geometry.
  const resize=svg.current?observeCanvasViewportResize(svg.current,scheduleDraw):null;
  document.fonts?.addEventListener('loadingdone',scheduleDraw);
  world.addEventListener('qinglan-motion-start',start);world.addEventListener('qinglan-motion-settled',scheduleDraw);document.addEventListener('visibilitychange',visibility);reduced.addEventListener('change',scheduleDraw);
  const unlock=()=>{chime.current?.unlock();scheduleDraw();};
  document.addEventListener('pointerdown',unlock,{once:true});
  const workspace=world.closest('.canvas-workspace'),soundMode=new MutationObserver(()=>{if(workspace?.getAttribute('data-upright-active')==='true')chime.current?.stop();else scheduleDraw();});if(workspace)soundMode.observe(workspace,{attributes:true,attributeFilter:['data-upright-active']});
  scheduleDraw();
  return()=>{soundMode.disconnect();document.removeEventListener('pointerdown',unlock);disposed=true;cancelAnimationFrame(firstFrame);cancelAnimationFrame(paintFrame);resize?.disconnect();document.fonts?.removeEventListener('loadingdone',scheduleDraw);clear();world.removeEventListener('qinglan-motion-start',start);world.removeEventListener('qinglan-motion-settled',scheduleDraw);document.removeEventListener('visibilitychange',visibility);reduced.removeEventListener('change',scheduleDraw);};
 },[svg,chart,layoutKey,active,enabled,avoid,sound,actor,plan,focusDoors,wonderLimits,bestDirections,shape,inner,outer,motion,purpose,variant,scoringSystem,qfdkPurpose,prefix,goldMotion]);
 const toggleGold=()=>setGold(v=>{const next=!v;try{localStorage.setItem(goldKey,String(next));window.dispatchEvent(new Event('qinglan-light-preference'));}catch{}return next;});
 return <CanvasEffectControls target={controlsTarget}><div className="auspice-controls" data-canvas-control onPointerDown={e=>e.stopPropagation()}>
  <button aria-label="吉位蓝光" aria-pressed={enabled} onClick={()=>setEnabled(v=>!v)}><span className="auspice-orbit" aria-hidden="true"/>吉光</button>
  <button className="purpose-gold-toggle" aria-label="用事金光" aria-pressed={gold} disabled={!canGold} title={canGold?'按当前事项和主动客方的有效助力点亮':'请先切换到问事动态盘'} onClick={toggleGold}><span className="auspice-star" aria-hidden="true"/>用事金光</button>
  <button aria-label="最佳方位高亮" aria-pressed={gold&&showDirections} disabled={!canGold||!gold} title={gold?'与分析与建议中的最佳方位一致':'开启用事金光后可使用'} onClick={()=>setShowDirections(v=>{try{localStorage.setItem(directionKey,String(!v));window.dispatchEvent(new Event('qinglan-light-preference'));}catch{}return !v;})}>最佳方位</button>
  {gold&&canGold&&<button aria-label="重点金光动画" title="重点金光框内斜纹动画" aria-pressed={goldMotion} onClick={()=>setGoldMotion(v=>{try{localStorage.setItem(goldMotionKey,String(!v));}catch{}return !v;})}>{goldMotion?'☀ 动效开':'☀ 动效关'}</button>}
  {active&&canvasTimeEvents(chart).map(event=><button type="button" key={event.name} className="canvas-time-event" data-canvas-time-event={event.name} aria-label={'解释'+event.name} onClick={()=>onTerm?.(event.name)} title={event.detail}>{event.name} · 本时</button>)}
  <button aria-label="避凶红光" aria-pressed={avoid} onClick={()=>{if(!avoid)chime.current?.unlock();setAvoid(v=>!v);}}><span className="auspice-shield" aria-hidden="true"/>避凶</button>
  {avoid&&<button aria-label="避凶提示音" aria-pressed={sound} onClick={()=>{if(!sound)chime.current?.unlock();setSound(v=>!v);}}>{sound?'♫ 轻声':'♪ 静音'}</button>}
  <details><summary aria-label="吉凶光效说明">？</summary><div className="auspice-help"><b>最佳方位</b><p>与分析与建议中的最佳方位一致；多个方位并列时同时高亮。若没有可推荐的方位则不高亮。颜色透出原有五行底色。关闭用事金光会同时关闭方位高亮；开启金光后也可单独关闭方位高亮。</p><b>红 · 避凶</b><p>按传统分类和本局已成立的凶格标出具体凶项，也提示三奇实际受制。凶项只标在自身位置。专项评分的主用门（如博戏的伤门）不因传统身份亮红；实际成立的门迫、伏吟等另行标出。提示音可单独静音。</p><b>蓝 · 传统吉项</b><p>显示乙丙丁三奇及已接入的传统吉项、实际成立事件。开启避凶后，三奇入墓或干对受制时保留红色限制提示；蓝红可以并存。</p><b>金 · 本次有效助力</b><p>金光跟随所选评分体系和用途；qfdk 使用它自己的用途选择。ocean 按各宫能量和已计入的格局显示。机械金光以主动客方为准。零贡献、中性制化和未满足的组合不点金光；仍有作用的受制项会列出折损。金光不等于整宫判吉。</p><p>重点助力用明亮香槟金，其他助力用暖金色；色调只区分重点，不代表整宫吉凶。所有命中项用清晰框选；门与三奇另沿自身年轮格子加粗描边。边线带明暗隔离，在相近底色上也能分辨。重叠时金优先于蓝；三奇同时受金光标记时，金框外保留蓝边，红色限制仍保留。蓝光、红光及普通金框保持静态。重点有有效助力时，文字框内显示金色斜条纹；重点门与同宫有效三奇相助时，门格内增加向外散开的日晕，受制项不触发日晕。光效位于文字下方，可关闭；换盘中清除，落位后恢复。后台停止；减少动态效果时改为静态并静音。</p><small>蓝 {counts.good} · 金 {counts.gold} · 红 {counts.bad}</small></div></details>
 </div></CanvasEffectControls>;
}

export function CanvasAuspiceEffects(props:Parameters<typeof MechanicalCanvasAuspiceEffects>[0]){const {source}=useAiAnalysis();return source==='ai'?<AiCanvasEffects {...props}/>:<MechanicalCanvasAuspiceEffects {...props}/>;}
