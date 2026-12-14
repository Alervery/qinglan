import {useEffect,useMemo,useState} from 'react';
import type {Chart} from '../domain';
import {cloudEdition,cloudOrigin,requestCloudAnalysis} from './client';
import type {AnalysisInput,CloudAnalysis,GoldPlan} from './compute';
import {cloudRetryEvent,shouldRetry} from './recovery';

type Selection=Omit<AnalysisInput,'chart'|'fingerprint'>;

export function useCloudAnalysis(chart:Chart,selection:Selection,enabled=true){
 return useCloudAnalysisState(chart,selection,enabled).data;
}

export function useCloudAnalysisState(chart:Chart,selection:Selection,enabled=true){
 const active=cloudEdition&&enabled&&!!cloudOrigin(chart)&&chart.timeBasis?.scene!=='birth';
 const key=JSON.stringify(selection);
 const [attempt,tryAgain]=useState(0);
 const [failed,setFailed]=useState<{chart:Chart;key:string;message:string}|null>(null);
 const error=active&&failed?.chart===chart&&failed.key===key?failed.message:'';
 useEffect(()=>{
  if(!error)return;
  const retry=(e:Event)=>{if(shouldRetry(e,'analysis'))tryAgain(n=>n+1);};
  window.addEventListener(cloudRetryEvent,retry);
  return()=>window.removeEventListener(cloudRetryEvent,retry);
 },[error]);
 const [state,setState]=useState<{chart:Chart;key:string;data:CloudAnalysis}|null>(null);
 useEffect(()=>{
  if(!active)return;
  const controller=new AbortController();
  setFailed(null);
  void requestCloudAnalysis(chart,selection,controller.signal).then(data=>{
   if(!controller.signal.aborted)setState({chart,key,data});
  },reason=>{
   if(!controller.signal.aborted)setFailed({chart,key,message:reason instanceof Error?reason.message:'本盘分析未能加载'});
  });
  return()=>controller.abort();
 },[active,chart,key,attempt]);
 const data=active&&state?.chart===chart&&state.key===key?state.data:null;
 const result=useMemo(()=>data?{readings:new Map(data.readings),nativeEvents:data.nativeEvents,best:data.best,gold:{...data.gold,primaryKeys:new Set(data.gold.primaryKeys),rows:[]} as GoldPlan}:null,[data]);
 return {data:result,error};
}
