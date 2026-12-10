import {useEffect,useState} from 'react';
import {cachedDayTimeline,dayRequestKey,rememberDayTimeline,type DayRequest,type DayTimelineData} from './model';
import {cloudEdition,cloudRequest} from '../cloud/client';
import type {TimelinePreview} from '../cloud/compute';
import {cloudRetryEvent} from '../cloud/recovery';
const previewCache=new Map<string,TimelinePreview>();

/** Prepares locally in a worker. Heading updates and selecting a cached hour
 * never repeat chart generation or score calculation on the UI thread. */
export function useDayTimeline(request:DayRequest|null){
 const key=request?dayRequestKey(request):'',cached=request?(cloudEdition?previewCache.get(key):cachedDayTimeline(request)):undefined;
 const [state,setState]=useState<{key:string;data:DayTimelineData|TimelinePreview|null;busy:boolean;error:string}>({key:'',data:null,busy:false,error:''});
 const [attempt,tryAgain]=useState(0);
 useEffect(()=>{if(!cloudEdition)return;const retry=()=>tryAgain(n=>n+1);window.addEventListener(cloudRetryEvent,retry);return()=>window.removeEventListener(cloudRetryEvent,retry);},[]);
 useEffect(()=>{
  if(!request){setState({key,data:null,busy:false,error:''});return;}
  if(cloudEdition){
   const found=previewCache.get(key);if(found){setState({key,data:found,busy:false,error:''});return;}
   const controller=new AbortController();
   setState({key,data:null,busy:true,error:''});
   void cloudRequest<TimelinePreview>('timeline',request,controller.signal).then(data=>{
    if(controller.signal.aborted)return;
    previewCache.set(key,data);if(previewCache.size>12)previewCache.delete(previewCache.keys().next().value!);
    setState({key,data,busy:false,error:''});
   },error=>{if(!controller.signal.aborted)setState({key,data:null,busy:false,error:error.message});});
   return()=>controller.abort();
  }
  const found=cachedDayTimeline(request);if(found){setState({key,data:found,busy:false,error:''});return;}
  let stopped=false;const worker=new Worker(new URL('./worker.ts',import.meta.url),{type:'module'});
  setState({key,data:null,busy:true,error:''});
  worker.onmessage=event=>{if(stopped)return;const message=event.data;if(message.type==='done'){rememberDayTimeline(message.result);setState({key,data:message.result,busy:false,error:''});worker.terminate();}else if(message.type==='error'){setState({key,data:null,busy:false,error:message.error});worker.terminate();}};
  worker.onerror=()=>{if(!stopped)setState({key,data:null,busy:false,error:'当日时辰未能算出，请稍后重试'});worker.terminate();};
  worker.postMessage({id:1,request});return()=>{stopped=true;worker.terminate();};
 },[key,attempt]);
 return state.key===key?state:{key,data:cached||null,busy:!!request&&!cached,error:''};
}
