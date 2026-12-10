import type {AiBookPage} from './bookSearch';
import {aiBookSource} from './bookSearch';
export {aiBookSource};
let worker:Worker|null=null,serial=0;
const pending=new Map<number,{resolve:(v:any)=>void;reject:(e:Error)=>void}>();
function callWorker<T>(payload:Record<string,unknown>):Promise<T>{
 if(!worker){worker=new Worker(new URL('./book.worker.ts',import.meta.url),{type:'module'});worker.onmessage=event=>{const job=pending.get(event.data.id);if(!job)return;pending.delete(event.data.id);event.data.error?job.reject(new Error(event.data.error)):job.resolve(event.data.result);};worker.onerror=()=>{for(const job of pending.values())job.reject(new Error('原书检索暂时不可用'));pending.clear();worker?.terminate();worker=null;};}
 return new Promise((resolve,reject)=>{const id=++serial;pending.set(id,{resolve,reject});worker!.postMessage({id,...payload});});
}
export async function searchPortableBookPages(query:string,options:{limit?:number;offset?:number;bookId?:string}={}){
 if(typeof Worker==='undefined'){const {searchAiBookPages}=await import('./bookSearch');return searchAiBookPages(query,options);}
 return callWorker<{query:string;total:number;offset:number;nextOffset:number|null;pages:AiBookPage[]}>({action:'search',query,options});
}
export async function readPortableBookPages(ids:string[]){if(typeof Worker==='undefined'){const {readAiBookPages}=await import('./bookSearch');return readAiBookPages(ids);}return callWorker<AiBookPage[]>({action:'read',ids});}
