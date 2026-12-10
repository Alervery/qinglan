import {useEffect,useRef,useState} from 'react';

// Development-only, opt-in sampling. No ongoing loop when the panel is idle.
// rAF cadence is a responsiveness signal, not a GPU presentation guarantee.
export function CanvasPerformancePanel(){
 const host=useRef<HTMLDetailsElement>(null);
 const [running,setRunning]=useState(false),[result,setResult]=useState('尚未采样');
 useEffect(()=>{
  if(!running)return;
  const stage=host.current!.closest('.infinite-stage')!;
  const counts=()=>({rings:stage.querySelectorAll('[data-ring-index]').length,texts:stage.querySelectorAll('text').length,emoji:stage.querySelectorAll('[data-canvas-emoji]').length,hidden:[...stage.querySelectorAll('text')].filter(el=>{const s=getComputedStyle(el);return s.display==='none'||s.visibility==='hidden'||s.opacity==='0';}).length});
  const before=counts(),commits=stage.getAttribute('data-scene-commits');
  const frames:number[]=[];let last=0,activeUntil=0,inputs=0,frame=0,pointer=false,pan=0,wheel=0;
  const down=(e:Event)=>{if(!(e.target as Element).closest('[data-canvas-control]'))pointer=true;};
  const up=()=>{pointer=false;};
  const input=(e:Event)=>{if((e.target as Element).closest('[data-canvas-control]'))return;if(e.type==='pointermove'&&!pointer)return;inputs++;if(e.type==='wheel')wheel++;else pan++;activeUntil=performance.now()+100;};
  const tick=(now:number)=>{if(last&&now<=activeUntil)frames.push(now-last);last=now;frame=requestAnimationFrame(tick);};
  stage.addEventListener('pointerdown',down);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
  stage.addEventListener('pointermove',input,{passive:true});stage.addEventListener('wheel',input,{passive:true});frame=requestAnimationFrame(tick);
  return()=>{
   cancelAnimationFrame(frame);stage.removeEventListener('pointerdown',down);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);stage.removeEventListener('pointermove',input);stage.removeEventListener('wheel',input);
   const sorted=[...frames].sort((a,b)=>a-b),sum=frames.reduce((a,b)=>a+b,0),q=(p:number)=>(sorted[Math.min(sorted.length-1,Math.floor(sorted.length*p))]||0).toFixed(1);
   setResult(JSON.stringify({inputs,pan,wheel,samples:frames.length,rafFps:sum?Number((frames.length*1000/sum).toFixed(1)):0,p50ms:q(.5),p95ms:q(.95),maxMs:q(1),over33ms:frames.filter(n=>n>33.4).length,sceneCommits:Number(stage.getAttribute('data-scene-commits'))-Number(commits),before,after:counts()}));
  };
 },[running]);
 return <details ref={host} className="canvas-perf-panel" data-canvas-control><summary>？开发帧间隔采样</summary><button type="button" onClick={()=>setRunning(v=>!v)}>{running?'停止帧率采样':'开始帧率采样'}</button><small>仅统计拖动／滚轮期间及其后100ms的rAF间隔；不是GPU呈现帧率。</small><output data-canvas-perf-result>{running?'采样中，请连续拖动和缩放':result}</output></details>;
}
