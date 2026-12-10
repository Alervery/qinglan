import {lazy,Suspense,useEffect,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {deskRotation} from './desktopWidgetHeading';
import {useStaticCanvasTextFacing} from './useStaticCanvasTextFacing';
import {configureDesktopProjection,useDesktopProjection,type DesktopProjection,type DesktopProjectionConfig} from './desktopProjectionState';
import './desktopWidget.css';
import {needsProjectionBackground} from './desktopProjectionSession';

export const isDesktopWidget=new URLSearchParams(location.search).get('widget')==='1';
if(isDesktopWidget)document.documentElement.dataset.desktopWidget='true';
export type WidgetPanel='none'|'controls'|'analysis'|'layers';
const BackgroundProjection=lazy(()=>import('./DesktopProjectionBackground'));
type WidgetBridge={dragStart:(corner?:string)=>void;dragMove:(delta:{x:number;y:number})=>void;dragEnd:()=>void;command:(command:'minimize'|'close'|'workbench'|'size',value?:number)=>void;configure:(config:DesktopProjectionConfig)=>void;interactive:(active:boolean)=>void;menuRect:(rect:{x:number;y:number;width:number;height:number})=>void;onHover:(callback:(active:boolean)=>void)=>()=>void;};
declare global {interface Window {qinglanWidget?:WidgetBridge;}}

function ProjectionImage({projection,rotation}:{projection:DesktopProjection;rotation:number}){
 const host=useRef<HTMLDivElement>(null),svg=useRef<SVGSVGElement|null>(null),release=useRef<()=>void>(()=>{}),[world,setWorld]=useState<SVGGElement|null>(null);
 useLayoutEffect(()=>{svg.current=host.current?.querySelector('svg')||null;setWorld(svg.current?.querySelector('[data-world]')||null);},[]);
 useStaticCanvasTextFacing(svg,true,release,rotation);
 return <div className="desk-projection-bearing" style={{transform:`rotate(${rotation}deg)`}}>
  <div className="desk-projection-image" ref={host} dangerouslySetInnerHTML={{__html:projection.svg}}/>
  {world&&createPortal(<DeskPerson radius={projection.centerRadius*.9} rotation={rotation}/>,world)}
 </div>;
}
export function DesktopWidget(){
 const state=useDesktopProjection(),{config,projection}=state,[hover,setHover]=useState(false),bar=useRef<HTMLElement>(null),interactive=useRef(false),native=window.qinglanWidget;
 useEffect(()=>{native?.configure(config);if(config.locked){setHover(false);interactive.current=false;}},[config.locked,config.opacity,native]);
 useEffect(()=>{
  const update=(event:MouseEvent)=>{if(native)return;const hit=document.querySelector('.desk-center-controls')?.getBoundingClientRect();const inside=!config.locked&&!!hit&&event.clientX>=hit.left&&event.clientX<hit.right&&event.clientY>=hit.top&&event.clientY<hit.bottom;setHover(inside);if(interactive.current!==inside){interactive.current=inside;}};
  const leave=()=>{if(native)return;setHover(false);interactive.current=false;};
  window.addEventListener('mousemove',update);window.addEventListener('mouseleave',leave);return()=>{window.removeEventListener('mousemove',update);window.removeEventListener('mouseleave',leave);};
 },[config.locked,native]);
 useEffect(()=>{
  if(!native)return;const publish=()=>{const rect=bar.current?.getBoundingClientRect();if(rect){const drag=document.querySelector('.desk-center-controls'),bounds=drag?.getBoundingClientRect();native.menuRect({x:rect.x,y:rect.y,width:rect.width,height:rect.height,...{centerRatio:bounds?bounds.width/(innerWidth-14):.12,dragRect:bounds?{x:bounds.x,y:bounds.y,width:bounds.width,height:bounds.height}:null,dragRegion:drag?getComputedStyle(drag).getPropertyValue('app-region'):'none'}});}};
  publish();const observer=new ResizeObserver(publish);if(bar.current)observer.observe(bar.current);window.addEventListener('resize',publish);const unsubscribe=native.onHover(setHover);
  return()=>{observer.disconnect();window.removeEventListener('resize',publish);unsubscribe();};
 },[native,config.locked,projection?.svg]);
 const drag=useRef<{id:number;x:number;y:number}|null>(null);
 const startDrag=(event:React.PointerEvent<HTMLElement>,corner?:string)=>{if(config.locked||!native||event.button!==0)return;event.preventDefault();event.stopPropagation();drag.current={id:event.pointerId,x:event.screenX,y:event.screenY};event.currentTarget.setPointerCapture(event.pointerId);native.dragStart(corner);};
 const moveDrag=(event:React.PointerEvent<HTMLElement>)=>{const start=drag.current;if(start&&start.id===event.pointerId)native?.dragMove({x:event.screenX-start.x,y:event.screenY-start.y});};
 const endDrag=(event:React.PointerEvent<HTMLElement>)=>{if(!drag.current)return;moveDrag(event);drag.current=null;native?.dragEnd();if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);};
 const cancelDrag=()=>{drag.current=null;native?.dragEnd();};
 const opacity=(delta:number)=>void configureDesktopProjection({opacity:Math.max(.2,Math.min(1,Math.round((config.opacity+delta)*100)/100))});
 const viewBox=projection?.svg.match(/viewBox="([^"]+)"/)?.[1].trim().split(/[ ,]+/).map(Number);
 const centerRatio=projection&&viewBox?.[2]?projection.centerRadius*1.35/viewBox[2]:.12;
 return <div className="desktop-widget-shell" style={{['--projection-opacity' as string]:config.opacity,['--center-size' as string]:`calc((100vmin - 14px) * ${centerRatio})`}} data-locked={config.locked} data-hovered={hover} data-menu-visible={!config.locked&&hover}>

  <div className="desk-center-controls" style={{width:`calc((100vmin - 14px) * ${centerRatio})`,height:`calc((100vmin - 14px) * ${centerRatio})`}}>
  {!config.locked&&<div className="desk-drag-surface" aria-label="拖动中宫移动悬浮窗" onPointerDown={event=>startDrag(event)} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={cancelDrag} onLostPointerCapture={cancelDrag}/>}
   {!config.locked&&(['nw','ne','sw','se'] as const).map(corner=><div key={corner} className={`desk-resize-handle desk-resize-${corner}`} title="拖动缩放悬浮窗" onPointerDown={event=>startDrag(event,corner)} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={cancelDrag} onLostPointerCapture={cancelDrag}/>)}
  </div>
  <header ref={bar} className="desk-widget-bar">
   <button className="desk-lock-button" aria-label="锁定悬浮盘" title="锁定悬浮盘；解锁请在PC端" onClick={()=>void configureDesktopProjection({locked:true})}>锁</button>
   <div className="desk-opacity-controls" title="透明度：数值越小越透明">
    <button aria-label="降低悬浮盘不透明度" onClick={()=>opacity(-.05)}>−</button><output>{Math.round(config.opacity*100)}%</output><button aria-label="提高悬浮盘不透明度" onClick={()=>opacity(.05)}>＋</button>
   </div>
   <div className="desk-window-buttons">
    <button aria-label="最小化悬浮盘" title="最小化" onClick={()=>native?.command('minimize')}>−</button>
    <button className="desk-window-close" aria-label="关闭悬浮盘到托盘" title="关闭悬浮窗（保留托盘）" onClick={()=>native?.command('close')}>×</button>
   </div>
  </header>
  {projection?<ProjectionImage key={state.revision} projection={projection} rotation={deskRotation(config.heading??180)}/>:<div className="desk-projection-waiting">请在PC端打开无限画布</div>}
  {native&&state.session&&needsProjectionBackground(state)&&<Suspense fallback={null}><BackgroundProjection key={state.sessionRevision} session={state.session} revision={state.sessionRevision||0}/></Suspense>}
 </div>;
}

/** Top view: monitor and desk ahead, seated person behind. Never a middle palace. */
export function DeskPerson({radius,rotation}:{radius:number;rotation:number}){
 return <g data-desk-person aria-label="坐在电脑桌前的俯视图" transform={`rotate(${-rotation}) scale(${radius/160})`} pointerEvents="none">
  <path d="M0 -143 V-124 M-7 -133 L0 -143 L7 -133" fill="none" stroke="#c3a15d" strokeWidth="2"/>
  <text x="0" y="-151" textAnchor="middle" fontSize="11" fill="#ab8949">正前方</text>
  <rect x="-114" y="-111" width="228" height="101" rx="14" fill="#e9ede6" fillOpacity=".88" stroke="#8c9e8e" strokeWidth="2"/>
  <rect x="-58" y="-100" width="116" height="38" rx="5" fill="#304d45" stroke="#c2ac78" strokeWidth="2"/>
  <path d="M-47 -90 H47 M0 -61 V-51 M-22 -49 H22" stroke="#92b3a1" strokeWidth="3"/>
  <rect x="-45" y="-40" width="90" height="19" rx="3" fill="#c1cbc1" stroke="#8b9d8d"/>
  <path d="M-36 -33 H36 M-36 -27 H36" stroke="#e7ede4" strokeWidth="2"/>
  <ellipse cx="66" cy="-28" rx="8" ry="11" fill="#d7ded3" stroke="#8b9d8d"/>
  <rect x="-59" y="37" width="118" height="83" rx="33" fill="#263e37" stroke="#8b9c84" strokeWidth="2"/>
  <path d="M-35 75 Q-66 63 -58 26 L-45 -15 M35 75 Q66 63 58 26 L47 -15" fill="none" stroke="#718d7b" strokeWidth="22" strokeLinecap="round"/>
  <path d="M-39 50 Q0 26 39 50 L43 91 Q0 115 -43 91 Z" fill="#aabdaa" stroke="#536f60" strokeWidth="2"/>
  <ellipse cy="40" rx="32" ry="34" fill="#e3d1ad" stroke="#bdab8b" strokeWidth="2"/>
  <path d="M-30 35 Q-33 0 0 5 Q35 2 31 35 Q14 19 0 27 Q-18 18 -30 35" fill="#35443d"/>
  <path d="M-48 105 Q0 127 48 105" fill="none" stroke="#b3a079" strokeWidth="5" strokeLinecap="round"/>
 </g>;
}

