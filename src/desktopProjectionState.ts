import {useEffect,useSyncExternalStore} from 'react';
import type {DesktopProjectionSession} from './desktopProjectionSession';
export interface DesktopProjection {svg:string;centerRadius:number;publishedAt:number;fingerprint?:string;inputTime?:string;nextBoundary?:string;}
export interface DesktopProjectionConfig {heading:number|null;locked:boolean;opacity:number;}
interface ProjectionState {config:DesktopProjectionConfig;revision:number;projection?:DesktopProjection;error?:string;session?:DesktopProjectionSession;sessionRevision?:number;ownerSeenAt?:number;ownerKind?:'page'|'background';}
let state:ProjectionState={config:{heading:null,locked:true,opacity:.9},revision:0};
const listeners=new Set<()=>void>();let timer:ReturnType<typeof setTimeout>|undefined,stopped=true;
const notify=()=>listeners.forEach(listener=>listener());
function receive(value:ProjectionState){state={...state,...value,sessionRevision:value.session?value.sessionRevision:state.sessionRevision,error:undefined};notify();}
async function poll(){
 if(stopped)return;
 try{const response=await fetch('/api/desktop-widget?after='+state.revision+'&afterSession='+(state.sessionRevision||0),{cache:'no-store'});if(!response.ok)throw new Error('PC罗盘连接暂不可用。');receive(await response.json());}catch(error){state={...state,error:(error as Error).message};notify();}
 if(!stopped)timer=setTimeout(poll,700);
}
export function useDesktopProjection(){
 const current=useSyncExternalStore(listener=>{listeners.add(listener);return()=>{listeners.delete(listener);};},()=>state);
 useEffect(()=>{if(stopped){stopped=false;void poll();}return()=>{if(!listeners.size){stopped=true;clearTimeout(timer);}};},[]);
 return current;
}
export async function configureDesktopProjection(patch:Partial<DesktopProjectionConfig>){
 const response=await fetch('/api/desktop-widget/config',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(patch)});const value=await response.json();if(!response.ok)throw new Error(value.error||'悬浮盘设置未保存。');receive(value);
}
