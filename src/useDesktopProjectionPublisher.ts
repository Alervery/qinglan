import {useEffect,useRef,type RefObject} from 'react';
import {solidSvgStyles} from './canvasPalette';
import type {DesktopProjectionSession} from './desktopProjectionSession';

/** Copy the finished PC scene, including its actual effects. No second chart or AI call. */
export function useDesktopProjectionPublisher(svgRef:RefObject<SVGSVGElement|null>,enabled:boolean,radius:number,centerRadius:number,session:()=>DesktopProjectionSession,background=false,sessionRevision=0){
 const geometry=useRef({radius,centerRadius,session});geometry.current={radius,centerRadius,session};
 useEffect(()=>{
  const svg=svgRef.current;if(!enabled||!svg)return;svg.dataset.projectionStatus="observing";
  let timer:ReturnType<typeof setTimeout>|undefined,disposed=false,busy=false,again=false,last='',lastSession='',dirty=true,claimPending=!background;const sourceId=crypto.randomUUID();
  const publish=async()=>{
   if(disposed||document.hidden)return;if(busy){again=true;return;}
   const world=svg.querySelector<SVGGElement>('[data-world]');
   if(!world||!svg.getBoundingClientRect().width||world.dataset.layoutPreparing==='true'||world.dataset.motionPreparing==='true'||Number(world.dataset.motionActive)>0||svg.querySelector('[data-layout-cover],[data-motion-cover]'))return;
   const copy=svg.cloneNode(true) as SVGSVGElement;
   // The desk projection uses the same live positions and effects with a white solid surface.
   copy.dataset.canvasPalette='solid';copy.dataset.solidFill=svg.dataset.canvasPalette==='solid'?svg.dataset.solidFill||'white':'white';
   const sourceNodes=[svg,...svg.querySelectorAll<SVGElement>('*')],copyNodes=[copy,...copy.querySelectorAll<SVGElement>('*')];
   const styles=['fill','fill-opacity','stroke','stroke-opacity','stroke-width','font-family','font-size','font-weight','font-style','letter-spacing','text-anchor','dominant-baseline','writing-mode','paint-order'];
   sourceNodes.forEach((source,index)=>{if(!source.matches('text,tspan'))return;const css=getComputedStyle(source),target=copyNodes[index];for(const property of styles)target.style.setProperty(property,css.getPropertyValue(property));});
   copy.querySelectorAll('[data-theme-backplate],[data-celestial-frame],[data-palette-cell],[data-square-palette]').forEach(node=>node.remove());
   const skinStyle=document.createElementNS('http://www.w3.org/2000/svg','style');skinStyle.textContent=solidSvgStyles(svg.dataset.solidColor||'#d9e8dd');copy.querySelector('defs')?.append(skinStyle);
   copy.querySelectorAll('[data-center-shell],[data-center-information],[data-center-hour-marker],metadata,script,foreignObject,[data-ui="motion-ghosts"],[data-search-highlights]').forEach(node=>node.remove());
   const r=geometry.current.radius;copy.setAttribute('xmlns','http://www.w3.org/2000/svg');copy.setAttribute('viewBox',`${-r} ${-r} ${r*2} ${r*2}`);copy.setAttribute('width','100%');copy.setAttribute('height','100%');copy.setAttribute('data-desktop-projection','true');copy.style.cssText='display:block;width:100%;height:100%;overflow:visible';copy.querySelector('[data-world]')?.removeAttribute('transform');
   copy.removeAttribute('data-projection-status');const text=new XMLSerializer().serializeToString(copy),snapshot=geometry.current.session(),sessionText=background?'':JSON.stringify(snapshot);const claim=claimPending&&document.hasFocus();if(text===last&&sessionText===lastSession&&!claim){dirty=false;return;}
   busy=true;try{const response=await fetch('/api/desktop-widget/projection',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({svg:text,centerRadius:geometry.current.centerRadius,sourceId,claim,sourceKind:background?'background':'page',sessionRevision:background?sessionRevision:undefined,session:background?undefined:snapshot,fingerprint:snapshot.chart.fingerprint,inputTime:snapshot.chart.inputTime,nextBoundary:snapshot.chart.nextRelevantBoundary})});if(response.ok){const result=await response.json();if(!result.ignored){last=text;lastSession=sessionText;dirty=false;claimPending=false;}svg.dataset.projectionStatus=result.ignored?"following-other-window":"published";}else{svg.dataset.projectionStatus=String(response.status)+":"+(await response.text()).slice(0,180);}}catch(error){svg.dataset.projectionStatus=(error as Error).message;/* The current image stays until the local service is available again. */}finally{busy=false;if(again){again=false;schedule();}}
  };
  const schedule=()=>{dirty=true;clearTimeout(timer);timer=setTimeout(()=>void publish(),240);};
  const heartbeat=async()=>{
   if(disposed)return;
   const visible=!document.hidden&&!!svg.getBoundingClientRect().width;
   if(!background)try{await fetch('/api/desktop-widget/heartbeat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sourceId,visible,claim:visible&&claimPending&&document.hasFocus()}),keepalive:true});}catch{}
   if(visible&&dirty&&!busy)schedule();
  };
  const observer=new MutationObserver(records=>{if(records.every(record=>record.type==='attributes'&&(record.attributeName==='data-projection-status'||/^data-(?:motion-(?:last|frames|turns)|layout-(?:latency|work|max-task))/.test(record.attributeName||''))))return;schedule();});
  observer.observe(svg,{subtree:true,attributes:true,childList:true,characterData:true});const focus=()=>{claimPending=!background;void heartbeat();schedule();};const visibility=()=>{void heartbeat();schedule();};window.addEventListener('focus',focus);document.addEventListener('visibilitychange',visibility);window.addEventListener('qinglan-light-preference',schedule);const interval=setInterval(()=>void heartbeat(),2000);void heartbeat();schedule();
  return()=>{disposed=true;clearInterval(interval);clearTimeout(timer);observer.disconnect();window.removeEventListener('focus',focus);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('qinglan-light-preference',schedule);};
 },[svgRef,enabled,background,sessionRevision]);
}
