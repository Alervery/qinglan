/** Large records share one database per origin. Each write resolves after commit. */
const stores=['history','historyIndex','migration','calendar','conversations','reports','notebook'] as const;
type Table=typeof stores[number];
let connection:Promise<IDBDatabase>|undefined;

function openDatabase(){
  if(!connection){
    connection=new Promise<IDBDatabase>((resolve,reject)=>{
      const request=indexedDB.open('qinglan-records',1);
      request.onupgradeneeded=()=>{
        for(const table of stores)request.result.createObjectStore(table);
      };
      request.onsuccess=()=>{
        const db=request.result;
        db.onversionchange=()=>{db.close();connection=undefined;};
        db.onclose=()=>{connection=undefined;};
        resolve(db);
      };
      request.onerror=()=>reject(request.error);
    }).catch(error=>{connection=undefined;throw error;});
  }
  return connection;
}

export async function commitRecords(tables:Table[],write:(transaction:IDBTransaction)=>void){
  const db=await openDatabase();
  return new Promise<void>((resolve,reject)=>{
    const tx=db.transaction(tables,'readwrite');
    tx.oncomplete=()=>resolve();
    tx.onabort=()=>reject(tx.error||Error('本机资料保存中断'));
    try{write(tx);}catch(error){tx.abort();reject(error);}
  });
}

export async function readRecords<T>(table:Table,read:(store:IDBObjectStore)=>IDBRequest<T>):Promise<T>{
  const db=await openDatabase();
  return new Promise<T>((resolve,reject)=>{
    const tx=db.transaction(table,'readonly');
    const result=read(tx.objectStore(table));
    tx.oncomplete=()=>resolve(result.result);
    tx.onabort=()=>reject(tx.error||Error('本机资料读取中断'));
  });
}

/** Commit the old payload, its new records and the marker together, once per origin. */
export async function migrateRecords(table:Table,key:string,put:(store:IDBObjectStore,raw:unknown)=>void){
 const marker='migrated:'+key;
 if(await readRecords<boolean|undefined>('migration',s=>s.get(marker)))return;
 const raw=localStorage.getItem(key);
 let value:unknown;
 if(raw!==null){try{value=JSON.parse(raw);}catch{/* Preserve malformed input as-is. */}}
 await commitRecords([table,'migration'],tx=>{
  const meta=tx.objectStore('migration'),check=meta.get(marker);
  check.onsuccess=()=>{
   if(check.result)return;
   if(raw!==null)meta.put(raw,'original:'+key);
   if(value!==undefined)put(tx.objectStore(table),value);
   meta.put(true,marker);
  };
 });
}

export function reportRecordError(message:string){
 if(typeof window!=='undefined'&&typeof window.dispatchEvent==='function'){
  window.dispatchEvent(new CustomEvent('qinglan-storage-error',{detail:message}));
 }
}
