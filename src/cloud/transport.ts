export interface CloudEndpoint{url:string;token:string;}
export class RequestFailure extends Error{
 constructor(message:string,public retryable=false){super(message);}
}
const readRoutes=new Set(['check','chart','analysis','score','timeline','day-charts','future','range','range-export','feedback-image']);
const connectionErrors=new Map<string,Error>(),listeners=new Set<()=>void>();
let issue='';
function connectionResult(route:string,error?:Error){
 if(!readRoutes.has(route))return;
 if(error)connectionErrors.set(route,error);else connectionErrors.delete(route);
 const next=[...connectionErrors.values()].at(-1)?.message||'';
 if(issue!==next){issue=next;listeners.forEach(notify=>notify());}
}
export const subscribeCloudIssue=(notify:()=>void)=>{listeners.add(notify);return()=>{listeners.delete(notify);};};
export const currentCloudIssue=()=>issue;
export function retryableCloudIssue(route?:string){
 const failure=route?connectionErrors.get(route):null;
 return route?failure instanceof RequestFailure&&failure.retryable:[...connectionErrors.values()].some(e=>e instanceof RequestFailure&&e.retryable);
}
export function clearCloudIssue(){connectionErrors.clear();if(issue){issue='';listeners.forEach(notify=>notify());}}
const cancelled=()=>new DOMException('已取消','AbortError');
function pause(ms:number,signal?:AbortSignal){
 return new Promise<void>((resolve,reject)=>{
  const abort=()=>{clearTimeout(timer);reject(cancelled());};
  const timer=setTimeout(()=>{signal?.removeEventListener('abort',abort);resolve();},ms);
  if(signal?.aborted){abort();return;}
  signal?.addEventListener('abort',abort,{once:true});
 });
}
export async function callCloud<T>(config:CloudEndpoint,route:string,data:unknown,signal?:AbortSignal,decode?:(response:Response)=>Promise<T>):Promise<T>{
 const multipart=data instanceof FormData,read=readRoutes.has(route);
 const long=route==='future'||multipart||route==='range'||route==='range-export'||route==='timeline'||route==='feedback-image';
 const budget=route==='future'||multipart?70000:route==='range'||route==='range-export'||route==='timeline'?40000:route==='feedback-image'?35000:20000;
 const deadline=Date.now()+budget,body=multipart?data:JSON.stringify(data);
 const attempts=read?2:1;
 let failure:Error=new Error('青岚云端未能连接，请检查网络或服务地址');
 for(let attempt=0;attempt<attempts;attempt++){
  if(signal?.aborted)throw cancelled();
  const remaining=deadline-Date.now();
  if(remaining<=0)break;
  const controller=new AbortController(),abort=()=>controller.abort();
  const timer=setTimeout(abort,read&&!long&&attempt===0?Math.min(8000,remaining):remaining);
  signal?.addEventListener('abort',abort,{once:true});
  try{
   let response:Response;
   try{
    response=await fetch(config.url+'/v1/'+route,{method:'POST',headers:{Authorization:'Bearer '+config.token,...(multipart?{}:{'Content-Type':'application/json'})},
     body,signal:controller.signal,redirect:'error',credentials:'omit',cache:'no-store'});
   }catch{
    if(signal?.aborted)throw cancelled();
    throw new RequestFailure(controller.signal.aborted?'青岚云端响应超时，请稍后重试':'青岚云端未能连接，请检查网络或服务地址',true);
   }
   if(!response.ok){
    const error=await response.json().catch(()=>null);
    throw new RequestFailure(error?.error||'青岚云端未能返回结果，请重试',[408,502,503,504].includes(response.status));
   }
   let result:T;
   try{
    if(decode)result=await decode(response);
    else{result=await response.json();if(!result)throw new Error();}
   }catch{
    if(signal?.aborted)throw cancelled();
    throw new RequestFailure('青岚云端返回不完整，请重试',true);
   }
   if(signal?.aborted)throw cancelled();
   connectionResult(route);
   return result;
  }catch(error){
   if(signal?.aborted)throw cancelled();
   failure=error instanceof Error?error:new Error('青岚云端未能返回结果，请重试');
   if(!(error instanceof RequestFailure)||!error.retryable||attempt+1>=attempts)break;
  }finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
  await pause(400,signal);
 }
 if(signal?.aborted)throw cancelled();
 connectionResult(route,failure);
 throw failure;
}
