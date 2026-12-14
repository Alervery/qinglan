import {createContext,useCallback,useContext,useMemo,useState,type ReactNode} from 'react';
import type {Chart} from './domain';
import type {AiReport} from './ai/types';

export type AnalysisSource='local'|'ai';
interface AnalysisState {
 request:{busy:boolean;progress:string;error:string};
 setRequest:(value:{busy:boolean;progress:string;error:string})=>void;
 source:AnalysisSource;
 setSource:(source:AnalysisSource)=>void;
 report:AiReport|null;
 reportChart:Chart|null;
 publish:(report:AiReport,chart:Chart)=>void;
 clear:()=>void;
}
const localDefault:AnalysisState={request:{busy:false,progress:'',error:''},setRequest:()=>{},source:'local',setSource:()=>{},report:null,reportChart:null,publish:()=>{},clear:()=>{}};
const Context=createContext<AnalysisState>(localDefault);
export function AiAnalysisProvider({children,initial}:{children:ReactNode;initial?:{source:AnalysisSource;report:AiReport|null;chart:Chart}}){
 const [source,setSourceState]=useState<AnalysisSource>(()=>{if(initial)return initial.source;try{return localStorage.getItem('qinglan-analysis-source-v1')==='ai'?'ai':'local';}catch{return 'local';}});
 const [request,setRequest]=useState({busy:false,progress:'',error:''});
 const [result,setResult]=useState<{report:AiReport;chart:Chart}|null>(()=>initial?.report?{report:initial.report,chart:initial.chart}:null);
 const setSource=useCallback((value:AnalysisSource)=>{setSourceState(value);try{localStorage.setItem('qinglan-analysis-source-v1',value);}catch{}},[]);
 const publish=useCallback((report:AiReport,chart:Chart)=>setResult({report,chart}),[]);
 const clear=useCallback(()=>setResult(null),[]);
 const value=useMemo(()=>({request,setRequest,source,setSource,report:result?.report??null,reportChart:result?.chart??null,publish,clear}),[request,source,setSource,result,publish,clear]);
 return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useAiAnalysis(){return useContext(Context);}
export function useCurrentAiReport(chart:Chart){const state=useAiAnalysis();return state.source==='ai'&&state.report?.status==='complete'&&state.report.chartFingerprint===chart.fingerprint?state.report:null;}
export function AnalysisSourceSwitch({compact=false}:{compact?:boolean}){
 const {source,setSource}=useAiAnalysis();
 return <div className="analysis-source-switch" role="group" aria-label="结果来源" data-source={source}>
  <button type="button" aria-pressed={source==='local'} onClick={()=>setSource('local')}>{source==='ai'?'切回本地分析':'本地分析'}</button>
  <button type="button" aria-pressed={source==='ai'} onClick={()=>setSource('ai')}>{compact?'AI':'AI 解读'}</button>
 </div>;
}
