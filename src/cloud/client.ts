import {SharedTasks} from '../sharedTask';
import {callCloud as call,clearCloudIssue} from './transport';
import {nativeAiAvailable,requestAiBridge} from '../ai/client';
import type {Chart} from '../domain';
import {unpackChart} from '../chartWire';
import type {AnalysisInput,ChartInput,ChartWire,CloudAnalysis} from './compute';

export const cloudEdition=import.meta.env.MODE==='cloud';
export type CloudConnection={url:string;token:string};
let connection:CloudConnection|null=null,generation=0;
export const cloudGeneration=()=>generation;
const storageKey='qinglan-cloud-pilot-v1';

function normalized(config:CloudConnection){
  const url=new URL(config.url.trim());
  if(url.username||url.password||url.search||url.hash||
    (url.protocol!=='https:'&&!(url.protocol==='http:'&&url.origin===location.origin&&['localhost','127.0.0.1'].includes(url.hostname))))
    throw Error('请填写青岚服务的 HTTPS 地址');
  const token=config.token.trim();
  if(!/^[A-Za-z0-9_-]{32,80}$/.test(token))throw Error('请填写有效的试用邀请码');
  return {url:url.href.replace(/\/+$/,''),token};
}
export async function storedCloudConnection():Promise<CloudConnection|null>{
  try{
    const value=nativeAiAvailable()?await requestAiBridge<CloudConnection|null>('cloudSettings.get'):JSON.parse(sessionStorage.getItem(storageKey)||'null');
    return value?normalized(value):null;
  }catch{return null;}
}
export function useConnection(config:CloudConnection|null){if(config?.url!==connection?.url||config?.token!==connection?.token)generation++;connection=config;clearCloudIssue();}
export async function saveCloudConnection(config:CloudConnection){
  const cleaned=normalized(config);
  const check=await call<{api:number}>(cleaned,'check',{});
  if(check.api!==1)throw Error('服务器与当前青岚版本不匹配');
  if(nativeAiAvailable())await requestAiBridge('cloudSettings.save',cleaned);
  else sessionStorage.setItem(storageKey,JSON.stringify(cleaned));
  useConnection(cleaned);
  return cleaned;
}
export async function cloudRequest<T>(route:string,data:unknown,signal?:AbortSignal):Promise<T>{
  if(!connection)throw Error('请先设置青岚云端连接');
  return call(connection,route,data,signal);
}
export async function cloudRangeFile(input:import('../scoring/runtime').RangeRequest,signal:AbortSignal){
 if(!connection)throw Error('请先设置青岚云端连接');
 return call(connection,'range-export',input,signal,response=>response.blob());
}
export async function cloudFeedbackImage(receipt:string,position:number,signal?:AbortSignal):Promise<Blob>{
  if(!connection)throw Error('请先设置青岚云端连接');
  return call(connection,'feedback-image',{receipt,position},signal,async response=>{
    if(response.headers.get('content-type')!=='image/jpeg')throw Error('图片暂时无法打开');
    return response.blob();
  });
}

const origins=new WeakMap<Chart,ChartInput>();
export async function requestCloudChart(input:ChartInput,signal?:AbortSignal){
  const payload=await cloudRequest<Chart|ChartWire>('chart',{...input,compact:true},signal);
  if(!Array.isArray(payload.palaces)||payload.palaces.length!==9||!payload.fingerprint)throw Error('云端盘面不完整，请重试');
  const chart=unpackChart(payload);
  origins.set(chart,input);return chart;
}
export function cloudOrigin(chart:Chart){return origins.get(chart);}
type Selection=Omit<AnalysisInput,'chart'|'fingerprint'>;
export function cloudAnalysisInput(chart:Chart,selection:Selection):AnalysisInput{
  const input=origins.get(chart);
  if(!input)throw Error('这是保存在本机的旧盘，请查看当时保存的盘面');
  return {chart:input,fingerprint:chart.fingerprint,...selection};
}
const reports=new WeakMap<Chart,SharedTasks<CloudAnalysis>>();
export function requestCloudAnalysis(chart:Chart,selection:Selection,signal?:AbortSignal){
 let tasks=reports.get(chart);
 if(!tasks){tasks=new SharedTasks(6);reports.set(chart,tasks);}
 const {purpose,variant,actor,system,qfdkPurpose}=selection;
 const id=[generation,purpose,variant,actor,system,qfdkPurpose].join('|');
 return tasks.run(id,shared=>cloudRequest<CloudAnalysis>('analysis',cloudAnalysisInput(chart,selection),shared),signal);
}
