import {useCallback,useEffect,useRef,useState} from 'react';
import type {Chart} from './domain';
import {RealtimeController} from './realtime';
import {RequestFailure} from './cloud/transport';
import {cloudRetryEvent,shouldRetry} from './cloud/recovery';

/** One clock for a workbench. A detached desktop projection can own another
 * clock only when the publisher is absent. Fixed/teaching views have no clock. */
export function useLiveChart(options:{
 seed:Chart;key:string;enabled:boolean;fixedTime:boolean;
 calculate:(ms:number,signal:AbortSignal)=>Chart|Promise<Chart>;
 onChange?:(value:Chart)=>void;onError?:(error:unknown)=>void;
}){
 const latest=useRef(options);latest.current=options;
 const [value,setValue]=useState(options.seed);
 const first=useRef(true),refresh=useRef<(force:boolean)=>void>(()=>{});
 useEffect(()=>{
  const useSeed=first.current;first.current=false;
  if(!options.enabled)return;
  let timer:number|undefined,disposed=false,failed=false,permanent=false,active:AbortController|undefined;
  const controller=new RealtimeController(ms=>{
   active?.abort();active=new AbortController();
   return latest.current.calculate(ms,active.signal);
  },chart=>{
   failed=false;permanent=false;
   latest.current.onChange?.(chart);
   setValue(chart);
  },Date.now,error=>{
   failed=true;permanent=error instanceof RequestFailure&&!error.retryable;latest.current.onError?.(error);
  });
  if(useSeed)controller.chart=options.seed;
  const tick=async(force=false)=>{
   clearTimeout(timer);
   if(disposed||(document.hidden||permanent)&&!force)return;
   if(force||!options.fixedTime||!controller.chart)await controller.tick(force);
   if(disposed||document.hidden||permanent||options.fixedTime&&!failed)return;
   clearTimeout(timer);
   // Check for PC clock changes without a permanent once-per-second timer.
   const remaining=Date.parse(controller.chart?.nextRelevantBoundary||'')-Date.now();
   const delay=failed?8000:Number.isFinite(remaining)&&remaining>0?Math.min(30000,remaining+10):1000;
   timer=window.setTimeout(()=>void tick(),delay);
  };
  refresh.current=tick;
  const resume=()=>void tick();
  const retry=(e:Event)=>{if(failed&&!document.hidden&&shouldRetry(e,'chart'))void tick(true);};
  document.addEventListener('visibilitychange',resume);window.addEventListener('focus',resume);
  window.addEventListener(cloudRetryEvent,retry);
  void tick(!useSeed);
  return()=>{
   disposed=true;active?.abort();controller.stop();clearTimeout(timer);
   document.removeEventListener('visibilitychange',resume);window.removeEventListener('focus',resume);
   window.removeEventListener(cloudRetryEvent,retry);refresh.current=()=>{};
  };
 },[options.key,options.enabled,options.fixedTime]);
 const update=useCallback((force=true)=>refresh.current(force),[]);
 return {value,update};
}
