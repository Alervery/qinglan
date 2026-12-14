import {useEffect,useRef,type RefObject} from 'react';
import {desktopProjectionImage} from './desktopProjectionImage';
import {useDesktopProjection} from './desktopProjectionState';
import type {DesktopProjectionSession} from './desktopProjectionSession';

type Frame={
 radius:number;centerRadius:number;layoutKey:string;
 session:()=>DesktopProjectionSession;sessionRevision?:number;
};
const post=(path:string,input:unknown,keepalive=false)=>fetch('/api/desktop-widget/'+path,{
 method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),keepalive
});

/** Observe committed layouts and effects only while a consumer needs a frame. */
export function useDesktopProjectionPublisher(svgRef:RefObject<SVGSVGElement|null>,enabled:boolean,frame:Frame){
 const background=frame.sessionRevision!==undefined;
 const {watching,epoch}=useDesktopProjection('control',enabled&&!background);
 const current=useRef(frame);current.current=frame;
 const changed=useRef<()=>void>(()=>{});
 const subscribed=enabled&&(background||!!watching);
 useEffect(()=>{
  const svg=svgRef.current,world=svg?.querySelector<SVGGElement>('[data-world]');
  if(!svg||!world||!subscribed)return;
  const sourceId=crypto.randomUUID();
  let lease:number|undefined,disposed=false,posting=false,pending=false,revision=0,accepted=-1;
  let timer:number|undefined,claim=0,last='',lastPublished=0;
  const visible=()=>!disposed&&!document.hidden&&!!svg.getBoundingClientRect().width;
  svg.dataset.projectionStatus='observing';
  const schedule=()=>{
   if(disposed)return;
   revision++;clearTimeout(timer);timer=window.setTimeout(()=>void publish(),220);
  };
  const publish=async()=>{
   if(!visible()||!background&&lease===undefined||accepted===revision)return;
   if(posting){pending=true;return;}
   if(world.dataset.layoutPreparing==='true'||world.dataset.motionPreparing==='true'||Number(world.dataset.motionActive)>0||
    svg.querySelector('[data-layout-cover],[data-motion-cover]'))return;
   const {radius,centerRadius,layoutKey,session,sessionRevision}=current.current;
   const snapshot=session();
   const key=[layoutKey,snapshot.chart.inputTime,snapshot.live,snapshot.actor,JSON.stringify(snapshot.preferences),
    radius,centerRadius,world.dataset.auspiceFingerprint,world.dataset.auspiceCounts,world.dataset.fortuneDirections].join('|');
   if(last===key){accepted=revision;return;}
   const version=revision;
   posting=true;
   try{
    const response=await post('projection',{
     svg:desktopProjectionImage(svg,radius),centerRadius,sourceId,lease,sourceKind:background?'background':'page',
     sessionRevision,session:background?undefined:snapshot,fingerprint:snapshot.chart.fingerprint,
     inputTime:snapshot.chart.inputTime,nextBoundary:snapshot.chart.nextRelevantBoundary
    });
    const result=await response.json();
    if(disposed)return;
    if(!response.ok)throw Error(result.error||'投影更新未完成');
    if(result.ignored){lease=undefined;svg.dataset.projectionStatus='following-other-window';return;}
    last=key;lastPublished=result.revision;accepted=version;svg.dataset.projectionStatus='published';
   }catch(error){if(!disposed)svg.dataset.projectionStatus=(error as Error).message;}
   finally{posting=false;if(pending){pending=false;schedule();}}
  };
  const heartbeat=async(takeover=false)=>{
   if(background||disposed)return;
   const active=visible(),ticket=++claim;
   if(!active&&lease===undefined)return;
   try{
    const reply=await post('heartbeat',{sourceId,visible:active,claim:active&&takeover&&document.hasFocus()},true);
    const result=await reply.json();
    if(ticket!==claim||disposed)return;
    if(!active||!reply.ok||result.ignored){lease=undefined;return;}
    lease=result.lease;
    if(lastPublished!==result.revision){last='';accepted=-1;}
    if(accepted!==revision&&!posting)schedule();
   }catch{lease=undefined;}
  };
  changed.current=schedule;
  const observer=new MutationObserver(schedule);
  observer.observe(world,{attributes:true,attributeFilter:[
   'data-layout-preparing','data-motion-preparing','data-motion-active','data-auspice-state',
   'data-auspice-fingerprint','data-auspice-counts','data-fortune-directions'
  ]});
  const focus=()=>void heartbeat(true);
  const claimIfNeeded=()=>{if(lease===undefined)focus();};
  const visibility=()=>{if(!document.hidden)schedule();void heartbeat(true);};
  const hidden=()=>{if(!background&&lease!==undefined)void post('heartbeat',{sourceId,visible:false},true).catch(()=>{});};
  if(!background){
   window.addEventListener('focus',focus);window.addEventListener('pointerdown',claimIfNeeded,true);
   window.addEventListener('pagehide',hidden);
  }
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('qinglan-light-preference',schedule);
  const interval=background?undefined:window.setInterval(()=>void heartbeat(),2400);
  schedule();void heartbeat(true);
  return()=>{
   hidden();disposed=true;changed.current=()=>{};clearTimeout(timer);clearInterval(interval);
   observer.disconnect();window.removeEventListener('focus',focus);window.removeEventListener('pointerdown',claimIfNeeded,true);
   window.removeEventListener('pagehide',hidden);document.removeEventListener('visibilitychange',visibility);
   window.removeEventListener('qinglan-light-preference',schedule);
  };
 },[svgRef,subscribed,background,frame.sessionRevision,epoch]);
 useEffect(()=>changed.current(),[frame.layoutKey,frame.radius,frame.centerRadius]);
}
