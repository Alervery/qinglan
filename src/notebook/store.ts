import {useSyncExternalStore} from 'react';
import {notebookEntry,type NotebookEntry} from './model';
const key='qinglan-notebook-v1',changed='qinglan-notebook-change';
let fallback:NotebookEntry[]=[],snapshot:NotebookEntry[]|null=null;
export function readNotebook():NotebookEntry[]{if(snapshot)return snapshot;try{const raw=JSON.parse(localStorage.getItem(key)||'[]');snapshot=Array.isArray(raw)?raw.map(notebookEntry).filter((item):item is NotebookEntry=>!!item).slice(0,100):fallback;return snapshot;}catch{return fallback;}}
export function writeNotebook(entries:NotebookEntry[]){fallback=entries.slice(0,100);snapshot=fallback;try{localStorage.setItem(key,JSON.stringify(fallback));}catch{}window.dispatchEvent(new Event(changed));}
export function updateNotebook(id:string,update:(entry:NotebookEntry)=>NotebookEntry){writeNotebook(readNotebook().map(item=>item.id===id?update(item):item));}
export function useNotebook(){return useSyncExternalStore(notify=>{const storage=(event:StorageEvent)=>{if(event.key===key||event.key===null){snapshot=null;notify();}};window.addEventListener(changed,notify);window.addEventListener('storage',storage);return()=>{window.removeEventListener(changed,notify);window.removeEventListener('storage',storage);};},readNotebook,()=>[] as NotebookEntry[]);}
