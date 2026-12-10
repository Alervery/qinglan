import {cloudEdition,cloudRequest} from '../cloud/client';
import {assertTimingRequest,timingRequestKey,type TimingRequest,type TimingDay} from './model';

const days=new Map<string,TimingDay>();
export async function prepareTimingDay(date:string,request:TimingRequest,signal?:AbortSignal):Promise<TimingDay>{
 assertTimingRequest(request);
 if(signal?.aborted)throw new DOMException('已停止','AbortError');
 if(date<'1901-01-01'||date>'2099-12-30')throw new Error('当前排盘支持1901年1月1日至2099年12月30日');
 const key=JSON.stringify([date,timingRequestKey(request)]),cached=days.get(key);
 if(cached){days.delete(key);days.set(key,cached);return cached;}
 const day=cloudEdition?await cloudRequest<TimingDay>('day-charts',{...request,date,days:1,purpose:'wealth',variant:'general',actor:'client',system:'comprehensive-beta',qfdkPurpose:'财运'},signal):await new Promise<TimingDay>((resolve,reject)=>{
  const worker=new Worker(new URL('./worker.ts',import.meta.url),{type:'module'});
  const finish=(error?:Error,value?:TimingDay)=>{worker.terminate();signal?.removeEventListener('abort',cancel);error?reject(error):resolve(value!);};
  const cancel=()=>finish(new DOMException('已停止','AbortError'));
  signal?.addEventListener('abort',cancel,{once:true});
  worker.onmessage=event=>event.data.error?finish(new Error(event.data.error)):finish(undefined,event.data.day);
  worker.onerror=()=>finish(new Error('当天盘面未能准备好，请重试'));
  worker.postMessage({date,request});
 });
 if(signal?.aborted)throw new DOMException('已停止','AbortError');
 days.set(key,day);while(days.size>6)days.delete(days.keys().next().value!);
 return day;
}

let archive:Promise<import('./model').TimingArchive>|undefined;
export function loadTimingArchive(){
 return archive??=fetch('/reports/monthly-timing-202612.json').then(async response=>{
  if(!response.ok)throw new Error('12月存档暂时未能读取，请重试');
  const value=await response.json();
  if(value.version!==1||value.month!=='2026-12'||value.windows?.length!==405)throw new Error('12月存档不完整，请重新构建青岚');
  return value as import('./model').TimingArchive;
 }).catch(error=>{archive=undefined;throw error;});
}
