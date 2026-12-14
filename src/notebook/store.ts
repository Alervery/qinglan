import {useSyncExternalStore} from 'react';
import {commitRecords,migrateRecords,readRecords,reportRecordError} from '../recordStore';
import {notebookEntry,type NotebookEntry} from './model';

const key='qinglan-notebook-v1';
let snapshot:NotebookEntry[]=[];
let status:'loading'|'ready'|'error'='loading';
const listeners=new Set<()=>void>();
let started=false,channel:BroadcastChannel|null=null;
let revision=0,pending=Promise.resolve();
function notify(){for(const listener of listeners)listener();}
function failed(){
 status='error';
 reportRecordError('记事簿暂时无法保存，请先复制刚才输入的文字。原提醒已保留。');
 notify();
}
async function reload(){
 const id=++revision;
 await pending;
 const rows=await readRecords<NotebookEntry[]>('notebook',store=>store.getAll());
 if(id!==revision||status==='error')return;
 const known=new Map(snapshot.map((row,index)=>[row.id,index]));
 snapshot=rows.map(notebookEntry).filter((v):v is NotebookEntry=>!!v)
  .sort((a,b)=>(known.get(a.id)??-1)-(known.get(b.id)??-1)||b.updatedAt-a.updatedAt);
 status='ready';notify();
}
async function start(){
 await migrateRecords('notebook',key,(store,raw)=>{
  if(Array.isArray(raw))for(const value of raw){
   const row=notebookEntry(value);if(row)store.put(row,row.id);
  }
 });
 if(typeof BroadcastChannel==='function'){
  channel=new BroadcastChannel(key);
  channel.onmessage=()=>void reload().catch(failed);
 }
 await reload();
}
function subscribe(listener:()=>void){
 listeners.add(listener);
 if(!started){started=true;void start().catch(failed);}
 return()=>{listeners.delete(listener);};
}
export function readNotebook(){return snapshot;}
export function useNotebook(){return useSyncExternalStore(subscribe,readNotebook,readNotebook);}
export function useNotebookStatus(){return useSyncExternalStore(subscribe,()=>status,()=>status);}
export function writeNotebook(entries:NotebookEntry[]){
 if(status==='loading')return;
 const before=new Map(snapshot.map(row=>[row.id,row]));
 const changed=entries.filter(row=>before.get(row.id)!==row);
 const kept=new Set(entries.map(row=>row.id));
 const removed=snapshot.filter(row=>!kept.has(row.id));
 if(!changed.length&&!removed.length)return;
 revision++;snapshot=entries;notify();
 pending=pending.then(async()=>{
  if(status==='error')return;
  // Check the previous row inside the same transaction. Edits to other rows can always merge.
  await commitRecords(['notebook'],tx=>{
   const store=tx.objectStore('notebook');
   for(const row of [...changed,...removed]){
    const query=store.get(row.id);
    query.onsuccess=()=>{
     const previous=before.get(row.id);
     if(query.result?.updatedAt!==previous?.updatedAt){tx.abort();return;}
     if(kept.has(row.id))store.put(row,row.id);
     else store.delete(row.id);
    };
   }
  });
  channel?.postMessage('changed');
 }).catch(failed);
}
export function updateNotebook(id:string,update:(entry:NotebookEntry)=>NotebookEntry){
 writeNotebook(snapshot.map(item=>{
  if(item.id!==id)return item;
  const next=update(item);
  return {...next,updatedAt:Math.max(next.updatedAt,item.updatedAt+1)};
 }));
}
