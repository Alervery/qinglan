import type {AiStreamEvent} from '../ai/types';

type Message={data:string};
type Bridge={postMessage:(message:string)=>void;onmessage:((event:Message)=>void)|null};
type Pending={resolve:(result:unknown)=>void;reject:(error:Error)=>void;progress?:(event:AiStreamEvent)=>void;cancel:()=>void};
export function nativeTarget(){
 return typeof window==='undefined'?undefined:(window as unknown as {AndroidBridge?:Bridge}).AndroidBridge;
}
const requests=new Map<string,Pending>();
let installed:Bridge|undefined,serial=0;
function install(target:Bridge){
 if(installed===target)return;
 for(const request of requests.values())request.cancel();
 installed=target;
 const previous=target.onmessage;
 target.onmessage=event=>{
  let data:{id:string;error?:string;progress?:AiStreamEvent;result?:unknown};
  try{data=JSON.parse(event.data);}catch{return previous?.(event);}
  const job=requests.get(data?.id);
  if(!job)return previous?.(event);
  if(data.progress){job.progress?.(data.progress);return;}
  if(data.error)job.reject(new Error(data.error));else job.resolve(data.result);
 };
}
export function dispatchNative<T>(method:string,args:Record<string,unknown>,timeout:number,signal?:AbortSignal,progress?:(event:AiStreamEvent)=>void):Promise<T>{
 const target=nativeTarget();
 if(!target)return Promise.reject(Error('此功能需要青岚 Android App'));
 install(target);
 return new Promise((resolve,reject)=>{
  const id='qinglan-'+Date.now()+'-'+(++serial);
  let posted=false;
  const finish=()=>{
   requests.delete(id);clearTimeout(timer);signal?.removeEventListener('abort',cancel);
  };
  const stop=()=>{
   if(posted&&method==='infer'){
    try{target.postMessage(JSON.stringify({id:id+'-cancel',method:'infer.cancel',args:{requestId:id}}));}catch{/* The bridge was closed. */}
   }
  };
  const cancel=()=>{finish();stop();reject(new DOMException('已取消','AbortError'));};
  const timer=setTimeout(()=>{
   finish();stop();
   reject(Error(method==='infer'?'模型等待已超过5分钟，本次解读已停止，请稍后重试':'手机操作等待超时，请重试'));
  },timeout);
  requests.set(id,{progress,cancel,resolve:value=>{finish();resolve(value as T);},reject:error=>{finish();reject(error);}});
  if(signal?.aborted){cancel();return;}
  signal?.addEventListener('abort',cancel,{once:true});
  try{posted=true;target.postMessage(JSON.stringify({id,method,args}));}
  catch(error){finish();reject(error instanceof Error?error:Error('手机服务调用失败'));}
 });
}

if(typeof window!=='undefined')window.addEventListener?.('pagehide',()=>{
 for(const request of requests.values())request.cancel();
});
