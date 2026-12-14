import {calculationWorker} from '../calculationWorker';
import type {DayJob} from '../calculation.worker';
import type {PreparedDay} from './dayChart';
import type {TimelinePreview} from './model';

let idle:Worker|undefined,timer:number;
// Reuse one initialized worker for consecutive days. Cancel only the active job.
function release(worker:Worker){
 worker.onmessage=null;worker.onerror=null;
 if(idle||document.hidden){worker.terminate();return;}
 idle=worker;timer=window.setTimeout(()=>{idle?.terminate();idle=undefined;},20000);
}
export function localDay<T extends DayJob>(job:T,signal:AbortSignal){
 type Result=T['type'] extends 'preview'?TimelinePreview:PreparedDay;
 return new Promise<Result>((resolve,reject)=>{
  if(signal.aborted){reject(new DOMException('已停止','AbortError'));return;}
  const worker=idle??calculationWorker();
  clearTimeout(timer);idle=undefined;
  const cancel=()=>{worker.terminate();reject(new DOMException('已停止','AbortError'));};
  signal.addEventListener('abort',cancel,{once:true});
  worker.onmessage=({data})=>{
   signal.removeEventListener('abort',cancel);release(worker);
   if(data.error)reject(Error(data.error));else resolve(data.result);
  };
  worker.onerror=()=>{
   signal.removeEventListener('abort',cancel);worker.terminate();reject(Error('当天盘面未能准备好，请重试'));
  };
  worker.postMessage(job);
 });
}
