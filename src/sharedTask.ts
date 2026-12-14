type Pending<V>={controller:AbortController;promise:Promise<V>;listeners:number};
const stopped=()=>new DOMException('已停止','AbortError');

/** Share work, not cancellation. An abandoned task cannot populate the cache. */
export class SharedTasks<T>{
 private pending=new Map<string,Pending<T>>();
 private saved=new Map<string,T>();
 private cost=0;
 constructor(private budget:number,private weight:(value:T)=>number=()=>1){}
 get(key:string){return this.saved.get(key);}
 run(key:string,start:(signal:AbortSignal)=>Promise<T>,signal?:AbortSignal){
  if(signal?.aborted)return Promise.reject<T>(stopped());
  const known=this.saved.get(key);
  if(known!==undefined){
   this.saved.delete(key);this.saved.set(key,known);return Promise.resolve(known);
  }
  let task=this.pending.get(key);
  if(!task){
   const controller=new AbortController();
   const promise=Promise.resolve().then(()=>{
    if(controller.signal.aborted)throw stopped();
    return start(controller.signal);
   }).then(value=>{
    if(controller.signal.aborted)throw stopped();
    const weight=this.weight(value);
    if(weight<=this.budget){
     while(this.cost+weight>this.budget&&this.saved.size){
      const oldest=this.saved.keys().next().value!;
      this.cost-=this.weight(this.saved.get(oldest)!);
      this.saved.delete(oldest);
     }
     this.saved.set(key,value);this.cost+=weight;
    }
    return value;
   }).finally(()=>{if(this.pending.get(key)?.controller===controller)this.pending.delete(key);});
   task={controller,promise,listeners:0};
   this.pending.set(key,task);
  }
  const current=task;current.listeners++;
  return new Promise<T>((resolve,reject)=>{
   const leave=()=>{
    if(--current.listeners===0&&this.pending.get(key)===current){
     this.pending.delete(key);current.controller.abort();
    }
    reject(stopped());
   };
   signal?.addEventListener('abort',leave,{once:true});
   current.promise.then(resolve,reject).finally(()=>signal?.removeEventListener('abort',leave));
  });
 }
}
