import {lazy,Suspense,useEffect,useRef} from 'react';
import {createPortal} from 'react-dom';
import {ArrowLeft,CalendarDays} from 'lucide-react';
import './mobileCalendar.css';

const Calendar=lazy(()=>import('../monthlyTiming/TimingCalendar'));

export function MobileCalendar({dayPolicy,onClose,onSettings}:{dayPolicy:'23'|'00';onClose:()=>void;onSettings:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 const close=useRef(onClose);
 close.current=onClose;
 useEffect(()=>{
  const element=dialog.current!;
  element.showModal();
  const back=()=>close.current();
  const escape=(e:KeyboardEvent)=>{
   if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();back();}
  };
  window.addEventListener('keydown',escape,true);
  return()=>{window.removeEventListener('keydown',escape,true);element.close();};
 },[]);
 return createPortal(<dialog className="mobile-calendar" ref={dialog} aria-label="手机择时日历"
  onCancel={e=>{e.preventDefault();onClose();}} onPointerDown={e=>e.stopPropagation()} onWheel={e=>e.stopPropagation()}>
  <header>
   <button type="button" onClick={onClose} aria-label="返回罗盘"><ArrowLeft size={17}/>罗盘</button>
   <h2><CalendarDays size={18}/>日历择时</h2>
   <button type="button" onClick={onSettings}>起局设置</button>
  </header>
  <div className="mobile-calendar-scroll">
   <Suspense fallback={<p role="status">正在打开日历…</p>}>
    <Calendar mobile dayPolicy={dayPolicy} onReturn={onClose} onSettings={onSettings}/>
   </Suspense>
  </div>
 </dialog>,document.body);
}
