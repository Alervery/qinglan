import {useEffect,useMemo,useState} from 'react';
import type {Chart} from '../domain';
import {cloudEdition,cloudOrigin,requestCloudAnalysis} from './client';
import type {AnalysisInput,CloudAnalysis,GoldPlan} from './compute';
import {cloudRetryEvent} from './recovery';

export function useCloudAnalysis(chart:Chart,selection:Omit<AnalysisInput,'chart'|'fingerprint'>,enabled=true){
 const active=cloudEdition&&enabled&&!!cloudOrigin(chart)&&chart.timeBasis?.scene!=='birth';
 const key=JSON.stringify(selection);
 const [attempt,tryAgain]=useState(0);
 useEffect(()=>{if(!active)return;const retry=()=>tryAgain(n=>n+1);window.addEventListener(cloudRetryEvent,retry);return()=>window.removeEventListener(cloudRetryEvent,retry);},[active]);
 const [state,setState]=useState<{chart:Chart;key:string;data:CloudAnalysis}|null>(null);
 useEffect(()=>{
  if(!active)return;
  let alive=true,attempt=0,retry:number|undefined;
  const run=()=>void requestCloudAnalysis(chart,selection).then(data=>{if(alive)setState({chart,key,data});}).catch(()=>{if(alive&&attempt++<2)retry=window.setTimeout(run,4000*attempt);});
  run();return()=>{alive=false;clearTimeout(retry);};
 },[active,chart,key,attempt]);
 const data=active&&state?.chart===chart&&state.key===key?state.data:null;
 return useMemo(()=>data?{readings:new Map(data.readings),best:data.best,gold:{...data.gold,primaryKeys:new Set(data.gold.primaryKeys),rows:[]} as GoldPlan}:null,[data]);
}
