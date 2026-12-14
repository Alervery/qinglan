import {withGptWritingPolicy} from './writingPolicy.mjs';
import {loadThinking} from './thinkingPreference';
import {clearAiReportCache,loadAiSettings,rememberAiSettings,settingsKey} from './storage';
import type {AiInfer,AiSettings,AiThinking,AiStreamEvent} from './types';

import {nativeTarget,dispatchNative} from '../mobile/bridgeDispatch';
export function nativeAiAvailable(){return !!nativeTarget();}
export function requestAiBridge<T>(method:string,args:Record<string,unknown>={},signal?:AbortSignal,onStream?:(event:AiStreamEvent)=>void){
 return dispatchNative<T>(method,args,method==='infer'?330000:180000,signal,onStream);
}
export function createAiInfer(options:{signal?:AbortSignal;analysisScope?:'day';thinking?:AiThinking;onStream?:(event:AiStreamEvent)=>void}={}):AiInfer{return async(prompt,signal=options.signal)=>{
 const {model}=loadAiSettings();
 prompt=withGptWritingPolicy(prompt,model);
 const thinking=options.thinking??loadThinking(model);
 options.onStream?.({type:'start'});
 if(nativeTarget())return requestAiBridge<{text:string;model:string}>('infer',{prompt,analysisScope:options.analysisScope,thinking,stream:!!options.onStream},signal,options.onStream);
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
type ModelStatus=AiSettings&{ready:boolean;source?:string};
let pendingStatus:Promise<ModelStatus>|undefined;
let recent:{value:ModelStatus;expires:number}|undefined;
let statusVersion=0;

function invalidateStatus(){
 statusVersion++;
 pendingStatus=undefined;
 recent=undefined;
}
if(typeof window!=='undefined'&&window.addEventListener){
 window.addEventListener('storage',event=>{if(!event.key||event.key===settingsKey)invalidateStatus();});
}

export function getAiModelStatus():Promise<ModelStatus>{
 if(recent&&recent.expires>performance.now())return Promise.resolve(recent.value);
 if(pendingStatus)return pendingStatus;
 const version=statusVersion;
 const pending=readModelStatus().then(value=>{
  if(version!==statusVersion)return getAiModelStatus();
  rememberAiSettings(value);
  recent={value,expires:performance.now()+10000};
  return value;
 }).finally(()=>{if(pendingStatus===pending)pendingStatus=undefined;});
 pendingStatus=pending;
 return pending;
}

async function readModelStatus():Promise<ModelStatus>{
 if(nativeTarget()){
  const settings=await requestAiBridge<AiSettings>('modelSettings.get');
  return {...settings,ready:!!settings.model&&!!settings.hasKey};
 }
 const response=await fetch('/api/compass/status');
 const status=await response.json();
 if(!response.ok&&!status.model)throw Error('模型设置暂时无法读取，请重试。');
 return {...(status.settings||loadAiSettings()),model:status.model||'',ready:status.ready===true,source:status.source};
}

export async function saveAiSettings(settings:AiSettings,apiKey?:string,removeKey=false):Promise<AiSettings>{
 const args={provider:settings.provider,baseUrl:settings.baseUrl,model:settings.model,protocol:settings.protocol,...(apiKey?.trim()?{apiKey:apiKey.trim()}:{}),...(removeKey?{removeKey:true}:{})};
 let result:AiSettings;if(nativeTarget())result=await requestAiBridge<AiSettings>('modelSettings.save',args);
 else{const response=await fetch('/api/compass/settings',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(args)});const body=await response.json();if(!response.ok)throw new Error(body.error||'模型设置保存失败');result=body;}
 invalidateStatus();rememberAiSettings(result);clearAiReportCache();return result;
}
export const getAiModelConfig=getAiModelStatus;
export const saveAiModelConfig=saveAiSettings;
