import {withGptWritingPolicy} from './writingPolicy.mjs';
import {loadThinking} from './thinkingPreference';
import {clearAiReportCache,loadAiSettings,rememberAiSettings} from './storage';
import type {AiInfer,AiSettings,AiThinking,AiStreamEvent} from './types';

interface Bridge {postMessage:(value:string)=>void;onmessage:((e:{data:string})=>void)|null;}
const pending=new Map<string,{resolve:(v:any)=>void;reject:(e:Error)=>void;progress?:(event:AiStreamEvent)=>void}>();
let activeBridge:Bridge|null=null,sequence=0;
const bridge=()=>typeof window==='undefined'?undefined:(window as unknown as {AndroidBridge?:Bridge}).AndroidBridge;
export function nativeAiAvailable(){return !!bridge();}
export function requestAiBridge<T>(method:string,args:Record<string,unknown>={},signal?:AbortSignal,onStream?:(event:AiStreamEvent)=>void):Promise<T>{
 const target=bridge();if(!target)return Promise.reject(new Error('手机服务未连接'));
 if(activeBridge!==target){const previous=target.onmessage;target.onmessage=e=>{try{const data=JSON.parse(e.data),job=pending.get(data.id);if(job){if(data.progress){job.progress?.(data.progress);return;}pending.delete(data.id);if(data.error)job.reject(new Error(String(data.error)));else job.resolve(data.result);return;}}catch{}previous?.(e);};activeBridge=target;}
 return new Promise((resolve,reject)=>{const id='qinglan-ai-'+Date.now()+'-'+(++sequence);let settled=false;
  let posted=false;
  const cancelNative=()=>{if(method==='infer'&&posted)try{target.postMessage(JSON.stringify({id:id+'-cancel',method:'infer.cancel',args:{requestId:id}}));}catch{}};
  const finish=(fn:()=>void)=>{if(settled)return;settled=true;clearTimeout(timer);signal?.removeEventListener('abort',cancel);pending.delete(id);fn();};
  const timer=setTimeout(()=>{cancelNative();finish(()=>reject(new Error(method==='infer'?'模型等待已超过5分钟，本次解读已停止，请稍后重试':'手机服务响应超时，请重试')));},method==='infer'?330000:180000);
  const cancel=()=>{cancelNative();finish(()=>reject(new DOMException('已取消','AbortError')));};
  pending.set(id,{progress:onStream,resolve:v=>finish(()=>resolve(v)),reject:e=>finish(()=>reject(e))});
  if(signal?.aborted){cancel();return;}signal?.addEventListener('abort',cancel,{once:true});
  try{posted=true;target.postMessage(JSON.stringify({id,method,args}));}catch(e){finish(()=>reject(e instanceof Error?e:new Error('手机服务调用失败')));}
 });
}
export function createAiInfer(options:{signal?:AbortSignal;analysisScope?:'day';thinking?:AiThinking;onStream?:(event:AiStreamEvent)=>void}={}):AiInfer{return async(prompt,signal=options.signal)=>{
 prompt=withGptWritingPolicy(prompt,loadAiSettings().model);
 const thinking=options.thinking??loadThinking(loadAiSettings().model);
 options.onStream?.({type:'start'});
 if(bridge())return requestAiBridge<{text:string;model:string}>('infer',{prompt,analysisScope:options.analysisScope,thinking,stream:!!options.onStream},signal,options.onStream);
 const response=await fetch('/api/compass/chat',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({question:'独立 AI 解读',context:{independentAi:true,prompt,analysisScope:options.analysisScope,thinking,stream:!!options.onStream}}),signal});
 if(response.headers.get('content-type')?.includes('application/x-ndjson')){
  if(!response.body)throw new Error('模型连接中断');
  const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='',result:{text:string;model:string}|undefined;
  const line=(value:string)=>{if(!value.trim())return;const event=JSON.parse(value);if(event.error)throw new Error(event.error);if(event.result)result=event.result;else options.onStream?.(event);};
  try{while(true){const {value,done}=await reader.read();buffer+=decoder.decode(value,{stream:!done});const lines=buffer.split('\n');buffer=lines.pop()||'';lines.forEach(line);if(done)break;}line(buffer);}catch(e){await reader.cancel();throw e;}finally{reader.releaseLock();}
  if(!result)throw new Error('模型响应中断，请重试');return result;
 }
 const body=await response.json();if(!response.ok)throw new Error(body.error||'模型连接失败，请检查模型设置');return {text:body.text,model:body.model};
};}
export async function getAiModelStatus():Promise<AiSettings&{ready:boolean;source?:string}>{
 if(bridge()){const s=await requestAiBridge<AiSettings>('modelSettings.get');rememberAiSettings(s);return {...s,ready:!!s.model&&!!s.hasKey};}
 const response=await fetch('/api/compass/status');const s=await response.json();if(!response.ok&&!s.model)return {...loadAiSettings(),ready:false};
 if(s.settings)rememberAiSettings({...s.settings,model:s.settings.provider==='configured'?s.model||'':s.settings.model});return {...loadAiSettings(),model:s.model||'',ready:s.ready===true,source:s.source};
}
export async function saveAiSettings(settings:AiSettings,apiKey?:string,removeKey=false):Promise<AiSettings>{
 const args={provider:settings.provider,baseUrl:settings.baseUrl,model:settings.model,protocol:settings.protocol,...(apiKey?.trim()?{apiKey:apiKey.trim()}:{}),...(removeKey?{removeKey:true}:{})};
 let result:AiSettings;if(bridge())result=await requestAiBridge<AiSettings>('modelSettings.save',args);
 else{const response=await fetch('/api/compass/settings',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(args)});const body=await response.json();if(!response.ok)throw new Error(body.error||'模型设置保存失败');result=body;}
 rememberAiSettings(result);clearAiReportCache();return result;
}
export const getAiModelConfig=getAiModelStatus;
export const saveAiModelConfig=saveAiSettings;
