import {calculationWorker} from '../calculationWorker';
import {useEffect,useRef,useState} from 'react';
import {cloudEdition,cloudRangeFile} from '../cloud/client';
import {downloadBlob} from '../fileDownload';
import type {RangeRequest,ScoreReport} from './runtime';

function localFile(request:RangeRequest,signal:AbortSignal,progress:(value:string)=>void){
 return new Promise<Blob>((resolve,reject)=>{
  const worker=calculationWorker();
  const stop=()=>{worker.terminate();reject(new DOMException('已停止','AbortError'));};
  signal.addEventListener('abort',stop,{once:true});
  const finish=()=>{worker.terminate();signal.removeEventListener('abort',stop);};
  worker.onmessage=({data})=>{
   if(data.type==='progress'){progress('准备明细 '+Math.round(data.fraction*100)+'%');return;}
   finish();
   if(data.type==='done')resolve(data.result);else reject(Error(data.error));
  };
  worker.onerror=()=>{finish();reject(Error('完整明细未能导出，请重试'));};
  worker.postMessage({type:'range',id:1,request,download:true});
 });
}

export function RangeExport({report}:{report:ScoreReport}){
 const [progress,setProgress]=useState(''),[error,setError]=useState('');
 const job=useRef<AbortController|null>(null);
 useEffect(()=>{
  setProgress('');setError('');
  return()=>{job.current?.abort();job.current=null;};
 },[report]);
 const run=async()=>{
  if(!report.timeOptions||job.current)return;
  const {dayPolicy,timeOptions,purpose,variant,system,actor,qfdkPurpose}=report;
  const request={start:Date.parse(report.start),end:Date.parse(report.end),dayPolicy,timeOptions,purpose,variant,system,actor,qfdkPurpose};
  const controller=new AbortController();job.current=controller;
  setProgress('正在准备完整明细…');setError('');
  try{
   const blob=cloudEdition?await cloudRangeFile(request,controller.signal):await localFile(request,controller.signal,setProgress);
   if(!controller.signal.aborted)await downloadBlob(blob,'qinglan-score-'+report.start.slice(0,10)+'.json',controller.signal);
  }catch(error){if(!controller.signal.aborted)setError(error instanceof Error?error.message:'完整明细未能导出');}
  finally{if(job.current===controller){job.current=null;setProgress('');}}
 };
 return <div className="range-export">
  <span>显示 {report.directions.length} 项，共 {report.directionCount??report.directions.length} 项</span>
  {progress?<><span role="status">{progress}</span><button type="button" onClick={()=>job.current?.abort()}>停止导出</button></>
   :<button type="button" onClick={()=>void run()}>导出全部明细</button>}
  {error&&<span role="alert">{error}</span>}
 </div>;
}
