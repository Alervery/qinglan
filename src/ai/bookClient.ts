import type {AiBookPage,readAiBookPages,searchAiBookPages} from './bookSearch';
import type {AiSource} from './types';
export function aiBookSource(page:AiBookPage):AiSource{return {id:page.id,title:page.title,author:page.author,location:page.pdfUnit==='project-note'?'公开版项目自写说明':`《${page.bookTitle}》${page.author}，PDF${page.pdfUnit==='spread'?'跨页':'页'}${page.pdfPage}${page.printedPages.length?'，印'+page.printedPages.join('／')+'页':''}，MD第${page.mdLineStart}—${page.mdLineEnd}行`,excerpt:page.body,note:page.transcriptionNotice};}

let worker:Worker|null=null,serial=0,unsupported=false;
type Request={action:'search';query:string;options:Parameters<typeof searchAiBookPages>[1]}|{action:'read';ids:string[]};
type Result=Awaited<ReturnType<typeof searchAiBookPages>>|AiBookPage[];
type Job={resolve:(result:Result)=>void;reject:(reason:Error)=>void;fallback:()=>void};
const pending=new Map<number,Job>();

function retire(instance:Worker){
 if(instance!==worker)return;
 unsupported=true;
 instance.terminate();
 worker=null;
 for(const job of pending.values())job.fallback();
 pending.clear();
}

function createBookWorker(){
 const instance=new Worker(new URL('./book.worker.ts',import.meta.url),{type:'module'});
 instance.onmessage=({data:{id,error,result}})=>{
  const job=pending.get(id);
  if(!job)return;
  pending.delete(id);
  if(error)job.reject(new Error(error));
  else job.resolve(result);
 };
 instance.onerror=event=>{event.preventDefault();retire(instance);};
 instance.onmessageerror=()=>retire(instance);
 return instance;
}

function search(request:Request){
 const local=async()=>{
  const store=await import('./bookSearch');
  return request.action==='read'?store.readAiBookPages(request.ids):store.searchAiBookPages(request.query,request.options);
 };
 if(unsupported||typeof Worker==='undefined')return local();
 try{worker??=createBookWorker();}catch{unsupported=true;return local();}
 const current=worker;
 return new Promise<Result>((resolve,reject)=>{
  const id=++serial;
  pending.set(id,{resolve,reject,fallback:()=>void local().then(resolve,reject)});
  try{current.postMessage({id,...request});}catch{retire(current);}
 });
}

export const searchPortableBookPages:typeof searchAiBookPages=(query,options={})=>
 search({action:'search',query,options}) as ReturnType<typeof searchAiBookPages>;
export const readPortableBookPages:typeof readAiBookPages=ids=>
 search({action:'read',ids}) as ReturnType<typeof readAiBookPages>;
