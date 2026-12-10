import {useEffect,useRef,useState} from 'react';
import {calendarMonthDays,inclusiveRangeDays,maxRangeDays,rangeMinDate,rangeMaxDate} from './dayTimeline/dateRange';

export function DayDateRange({start,end,onChange}:{start:string;end:string;onChange:(start:string,end:string)=>void}){
 const [open,setOpen]=useState(false),[month,setMonth]=useState(start.slice(0,7)),[draft,setDraft]=useState(start),[phase,setPhase]=useState<'start'|'end'>('start'),[hover,setHover]=useState<string|null>(null),[error,setError]=useState('');
 const dragging=useRef<{start:string;end:string}|null>(null),ignoreClick=useRef(false);
 const commit=(a:string,b:string)=>{try{inclusiveRangeDays(a,b);onChange(a,b);setOpen(false);setHover(null);setError('');}catch(e){setError((e as Error).message);}};
 useEffect(()=>{
  const up=()=>{const d=dragging.current;dragging.current=null;if(!d||d.start===d.end)return;ignoreClick.current=true;commit(d.start<d.end?d.start:d.end,d.start<d.end?d.end:d.start);};
  const cancel=()=>{dragging.current=null;setHover(null);};
  window.addEventListener('pointerup',up);window.addEventListener('pointercancel',cancel);
  return()=>{window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',cancel);};
 },[onChange]);
 const choose=(date:string)=>{
  if(ignoreClick.current){ignoreClick.current=false;return;}
  setError('');
  if(phase==='start'||date<draft){setDraft(date);setPhase('end');setHover(null);}else commit(draft,date);
 };
 const show=(next:'start'|'end')=>{ignoreClick.current=false;setPhase(next);setDraft(start);setMonth((next==='start'?start:end).slice(0,7));setHover(next==='end'?end:null);setError('');setOpen(true);};
 const moveMonth=(delta:number)=>{const d=new Date(month+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+delta);setMonth(d.toISOString().slice(0,7));};
 const a=open&&phase==='end'?draft:start,b=open&&phase==='end'?(hover||draft):end,lo=a<b?a:b,hi=a<b?b:a;
 return <div className="day-date-range">
  <div className="day-date-fields"><button type="button" aria-label="选择开始日" aria-expanded={open&&phase==='start'} onClick={()=>show('start')}><small>开始日</small><strong>{open&&phase==='end'?draft:start}</strong></button><span aria-hidden="true">—</span><button type="button" aria-label="选择结束日" aria-expanded={open&&phase==='end'} onClick={()=>show('end')}><small>结束日</small><strong>{open&&phase==='end'?(hover||'请选择'):end}</strong></button></div>
  {!open&&<small className="day-date-count">共{inclusiveRangeDays(start,end)}天 · 包含开始日和结束日</small>}
  {open&&<div className="day-range-calendar" aria-label="选择择时日期区间">
   <div className="day-range-month"><button type="button" aria-label="上个月" disabled={month<=rangeMinDate.slice(0,7)} onClick={()=>moveMonth(-1)}>‹</button><b>{Number(month.slice(0,4))}年{Number(month.slice(5))}月</b><button type="button" aria-label="下个月" disabled={month>=rangeMaxDate.slice(0,7)} onClick={()=>moveMonth(1)}>›</button></div>
   <div className="day-range-week" aria-hidden="true">{['一','二','三','四','五','六','日'].map(x=><span key={x}>{x}</span>)}</div>
   <div className="day-range-grid">{calendarMonthDays(month).map((date,i)=>date?<button type="button" key={date} disabled={date<rangeMinDate||date>rangeMaxDate} aria-label={date} aria-pressed={date>=lo&&date<=hi} data-edge={date===lo||date===hi?'true':undefined} data-between={date>lo&&date<hi?'true':undefined}
    onPointerDown={e=>{if(e.pointerType!=='mouse'||e.button!==0)return;ignoreClick.current=false;dragging.current={start:date,end:date};}}
    onPointerEnter={()=>{if(dragging.current){dragging.current.end=date;if(date!==dragging.current.start){setDraft(dragging.current.start);setPhase('end');setHover(date);}}else if(phase==='end')setHover(date);}}
    onFocus={()=>{if(phase==='end')setHover(date);}}
    onClick={()=>choose(date)}>{Number(date.slice(-2))}</button>:<span key={'blank'+i}/>)}</div>
   <div className="day-range-footer"><span>{phase==='start'?'先选开始日，再选结束日':'请选择结束日；再点同一天可查单日'}<small>可拖选 · 一次最多{maxRangeDays}天</small></span><button type="button" onClick={()=>{setOpen(false);setError('');}}>取消</button></div>
   {error&&<p role="alert">{error}</p>}
  </div>}
 </div>;
}
