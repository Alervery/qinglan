import {useEffect,useSyncExternalStore} from 'react';
import type {DesktopProjectionSession} from './desktopProjectionSession';
export interface DesktopProjection {svg:string;centerRadius:number;publishedAt:number;fingerprint?:string;inputTime?:string;nextBoundary?:string;}
export interface DesktopProjectionConfig {heading:number|null;locked:boolean;opacity:number;}
export interface ProjectionState {epoch?:string;watching?:boolean;lease?:number;configRevision?:number;config:DesktopProjectionConfig;revision:number;projection?:DesktopProjection;error?:string;session?:DesktopProjectionSession;sessionRevision?:number;ownerSeenAt?:number;ownerKind?:'page'|'background';}
let state:ProjectionState={config:{heading:null,locked:true,opacity:.9},revision:0};
const listeners=new Set<()=>void>();
const notify=()=>listeners.forEach(listener=>listener());
type View='control'|'display';
let source:EventSource|undefined,loading:AbortController|undefined;
let consumers=0;

/** Acknowledgements advertise the server revision even when they carry no image.
 * Only advance a cursor after accepting its complete payload. */
export function mergeProjection(previous:ProjectionState,value:ProjectionState):ProjectionState{
 const next:ProjectionState={...previous,error:undefined};
 if(value.watching!==undefined)next.watching=value.watching;
 if(value.epoch)next.epoch=value.epoch;
 if((value.configRevision||0)>=(previous.configRevision||0)){
  next.config=value.config;next.configRevision=value.configRevision;
 }
 if(value.projection&&value.revision>=previous.revision){
  next.projection=value.projection;next.revision=value.revision;
 }
 if(value.session&&(value.sessionRevision||0)>=(previous.sessionRevision||0)){
  next.session=value.session;next.sessionRevision=value.sessionRevision;
 }
 if(value.revision>=previous.revision&&value.ownerSeenAt!==undefined&&(value.lease??0)>=(previous.lease??0)){
  next.lease=value.lease;
  next.ownerKind=value.ownerKind;next.ownerSeenAt=value.ownerSeenAt;
 }
 return next;
}
function receive(value:ProjectionState){
 if(value.epoch&&state.epoch&&state.epoch!==value.epoch){
  loading?.abort();loading=undefined;state={config:value.config,revision:0};
 }
 state=mergeProjection(state,value);notify();
}
function disconnect(){
 source?.close();source=undefined;loading?.abort();loading=undefined;
 if(state.watching){state={...state,watching:false};notify();}
}
function connect(view:View){
 disconnect();
 if(document.hidden)return;
 const events=source=new EventSource('/api/desktop-widget/events?view='+view);
 let target=0,targetSession=0;
 const read=async()=>{
  if(loading||view!=='display'||source!==events)return;
  if(target<=state.revision&&targetSession<=(state.sessionRevision||0))return;
  const c=loading=new AbortController();
  try{
   const url='/api/desktop-widget?view=display&after='+state.revision+'&afterSession='+(state.sessionRevision||0);
   const response=await fetch(url,{cache:'no-store',signal:c.signal});
   if(!response.ok)throw Error('PC罗盘连接暂不可用。');
   const value:ProjectionState=await response.json();
   if(c.signal.aborted)return;
   receive(value);
   loading=undefined;
   if((value.projection||value.session)&&(target>value.revision||targetSession>(value.sessionRevision||0)))void read();
  }catch(error){
   if(!c.signal.aborted){
    state={...state,error:(error as Error).message};notify();
    setTimeout(()=>{if(source===events)void read();},1500);
   }
  }finally{if(loading===c)loading=undefined;}
 };
 events.onmessage=event=>{
  if(source!==events)return;
  const metadata=JSON.parse(event.data) as ProjectionState;
  target=metadata.revision;targetSession=metadata.sessionRevision||0;
  receive(metadata);void read();
 };
 events.onerror=()=>{
  if(source!==events)return;
  state={...state,watching:false,error:'正在重新连接PC罗盘…'};notify();
 };
}
const subscribe=(listener:()=>void)=>{listeners.add(listener);return()=>{listeners.delete(listener);};};
const idle=()=>()=>{};
const snapshot=()=>state;
export function useDesktopProjection(view:View='display',enabled=true){
 const current=useSyncExternalStore(enabled?subscribe:idle,snapshot,snapshot);
 useEffect(()=>{
  if(!enabled)return;
  const resume=()=>{if(!document.hidden&&!source)connect(view);else if(document.hidden)disconnect();};
  if(++consumers===1)resume();
  document.addEventListener('visibilitychange',resume);
  return()=>{
   document.removeEventListener('visibilitychange',resume);
   if(--consumers===0)disconnect();
  };
 },[view,enabled]);
 return current;
}
export async function configureDesktopProjection(patch:Partial<DesktopProjectionConfig>){
 const response=await fetch('/api/desktop-widget/config',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(patch)});const value=await response.json();if(!response.ok)throw new Error(value.error||'悬浮盘设置未保存。');receive(value);
}
