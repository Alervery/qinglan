import {useLayoutEffect,useRef,type RefObject} from 'react';

interface Snapshot {fingerprint:string;width:number;positions:Map<string,number>;}
/** Animate only real chart changes. Removed rows leave immediately; no old-chart clones. */
export function useEventCollectionMotion(host:RefObject<HTMLDivElement|null>,fingerprint:string,enabled:boolean,viewKey:string){
 const previous=useRef<Snapshot|null>(null),running=useRef(new Set<Animation>()),generation=useRef(0);
 useLayoutEffect(()=>{
  const el=host.current,version=++generation.current;
  const stop=()=>{for(const a of running.current)a.cancel();running.current.clear();if(el)el.dataset.eventTransition='settled';};
  stop();
  if(!el){previous.current={fingerprint,width:0,positions:new Map()};return stop;}
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),rect=el.getBoundingClientRect();
  const nodes=[...el.querySelectorAll<HTMLElement>('[data-collection-event]')];
  const positions=new Map(nodes.map(n=>[n.dataset.collectionEvent!,n.getBoundingClientRect().top-rect.top+el.scrollTop]));
  const before=previous.current;previous.current={fingerprint,width:el.clientWidth,positions};
  if(enabled&&!reduced.matches&&document.visibilityState!=='hidden'&&before?.fingerprint!==fingerprint&&before?.positions.size){
   const visible=nodes.filter(n=>{const b=n.getBoundingClientRect();return b.bottom>rect.top&&b.top<rect.bottom;}).slice(0,12);
   for(const node of visible){
    const id=node.dataset.collectionEvent!,old=before.positions.get(id),top=positions.get(id)!;
    const delta=old!==undefined&&before.width===el.clientWidth?old-top:0;
    const frames=old===undefined?[{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}]:[{opacity:.55,transform:delta?`translateY(${delta}px)`:'none'},{opacity:1,transform:'none'}];
    const animation=node.animate(frames,{duration:320,easing:'cubic-bezier(.2,.8,.2,1)'});running.current.add(animation);
    el.dataset.eventTransition='running';
    const finished=()=>{running.current.delete(animation);if(version===generation.current&&!running.current.size)el.dataset.eventTransition='settled';};
    void animation.finished.then(finished,finished);
   }
  }
  const hidden=()=>{if(document.visibilityState==='hidden')stop();};
  reduced.addEventListener('change',stop);document.addEventListener('visibilitychange',hidden);
  return()=>{generation.current++;stop();reduced.removeEventListener('change',stop);document.removeEventListener('visibilitychange',hidden);};
 },[host,fingerprint,enabled,viewKey]);
}
