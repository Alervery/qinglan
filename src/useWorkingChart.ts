import {useEffect,useMemo,useRef,useState} from 'react';
import type {Chart} from './domain';
import type {TimeOptions} from './timeBasis';
import {configuredChartInput,editionChart,type useTimeSettings} from './TimeSettings';
import {cloudEdition} from './cloud/client';
import type {ChartInput} from './cloud/compute';
import {cloudRetryEvent,shouldRetry} from './cloud/recovery';
import {computeChart} from './engine';

type Basis={options:TimeOptions;dayPolicy:'23'|'00'};
export function useWorkingChart({
 incoming,mode,snapshot,preview,demoTime,basis,teaching,timing,beforeReplace
}:{
 incoming:Chart;mode:'base'|'teach'|'demo'|'live';snapshot:Chart|null;preview:(Basis&{ms:number})|null;
 demoTime:number;basis:Basis|null;teaching:NonNullable<ChartInput['teaching']>;timing:ReturnType<typeof useTimeSettings>;
 beforeReplace:()=>void;
}){
 const reference=useRef(incoming),capture=useRef(beforeReplace);
 capture.current=beforeReplace;
 const request=useMemo<ChartInput|null>(()=>{
  if(snapshot||mode==='live'&&!preview)return null;
  const policy=incoming.dayPolicy==='00'?'00':'23';
  const {settings,profile}=timing;
  const adjusted=(value:Basis,ms:number)=>({ms,policy:value.dayPolicy,options:{
   ...value.options,solar:value.options.scene==='birth'?settings.birthSolar:settings.questionSolar
  }});
  if(preview)return adjusted(preview,preview.ms);
  if(mode==='demo')return basis?adjusted(basis,demoTime):configuredChartInput(demoTime,policy,settings,profile);
  const input=configuredChartInput(Date.parse(reference.current.inputTime),policy,settings,profile);
  return mode==='teach'?{...input,teaching}:input;
 },[snapshot,mode,preview,demoTime,basis,incoming.dayPolicy,timing.key,teaching.timePillar,teaching.yang,teaching.ju]);
 const local=useMemo(()=>!cloudEdition&&request?computeChart(request.ms,request.policy,Date.now(),request.teaching,request.options):null,[request]);
 const [remote,setRemote]=useState<{request:ChartInput;chart?:Chart;error?:string}|null>(null);
 const [attempt,retry]=useState(0);
 useEffect(()=>{
  if(!cloudEdition||!request)return;
  const abort=new AbortController();
  setRemote(null);
  void Promise.resolve().then(()=>editionChart(request,abort.signal)).then(chart=>{
   if(!abort.signal.aborted){capture.current();setRemote({request,chart});}
  },error=>{
   if(!abort.signal.aborted)setRemote({request,error:error instanceof Error?error.message:String(error)});
  });
  return()=>abort.abort();
 },[request,attempt]);
 useEffect(()=>{
  if(!remote?.error||remote.request!==request)return;
  const again=(e:Event)=>{if(shouldRetry(e,'chart'))retry(n=>n+1);};
  window.addEventListener(cloudRetryEvent,again);
  return()=>window.removeEventListener(cloudRetryEvent,again);
 },[remote,request]);
 const resolved=remote?.request===request?remote:null;
 return {
  chart:snapshot||local||resolved?.chart||incoming,
  cloudReading:cloudEdition&&!!request&&!resolved,
  cloudReadError:resolved?.error||''
 };
}
