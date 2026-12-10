import {useEffect,useMemo,useState} from 'react';
import type {Chart} from '../domain';
import {useTimeSettings} from '../TimeSettings';
import {useScoringSystem,useQfdkPurpose} from '../scoring/systemPreference';
import {isQinglanNative,nativeRequest} from '../mobile/nativeBridge';
import {useNotebook} from './store';
import {notebookPurposes} from './model';
import type {NotebookAlert} from './alerts';

const deliveredKey='qinglan-notebook-delivered-v1';
function readDelivered(){try{return new Set<string>(JSON.parse(localStorage.getItem(deliveredKey)||'[]'));}catch{return new Set<string>();}}
function markDelivered(id:string){const ids=readDelivered();ids.add(id);try{localStorage.setItem(deliveredKey,JSON.stringify([...ids].slice(-300)));}catch{}}
export function NotebookAlerts({chart,mobile}:{chart:Chart;mobile:boolean}){
 const notes=useNotebook(),{settings}=useTimeSettings(),system=useScoringSystem(),qfdkPurpose=useQfdkPurpose();
 const [alerts,setAlerts]=useState<NotebookAlert[]>([]),[banner,setBanner]=useState<NotebookAlert|null>(null),[now,setNow]=useState(Date.now());
 const active=notes.filter(note=>!note.done&&note.remind&&note.text.trim()&&notebookPurposes(note).length);
 const options=useMemo(()=>({solar:settings.questionSolar,place:settings.questionPlace,scene:'question' as const,reference:settings.reference}),[settings.questionSolar,JSON.stringify(settings.questionPlace),settings.reference]);
 const key=JSON.stringify([active.map(note=>[note.id,note.text,note.manualPurposes,note.aiPurposes]),options,chart.dayPolicy,system,qfdkPurpose,Math.floor(now/21600000)]);
 useEffect(()=>{
  if(!active.length||!options.place){setAlerts([]);if(isQinglanNative())void nativeRequest('notifications.replace',{alerts:[]}).catch(()=>{});return;}
  const worker=new Worker(new URL('./alerts.worker.ts',import.meta.url),{type:'module'}),timer=setTimeout(()=>worker.postMessage({notes:active,now:Date.now(),timeOptions:options,dayPolicy:chart.dayPolicy==='00'?'00':'23',actor:'client',system,qfdkPurpose}),1500);
  let stopped=false;worker.onmessage=e=>{if(stopped)return;if(e.data.type==='done')setAlerts(e.data.alerts);worker.terminate();};worker.onerror=()=>{worker.terminate();};
  return()=>{stopped=true;clearTimeout(timer);worker.terminate();};
 },[key]);
 useEffect(()=>{if(!isQinglanNative())return;void nativeRequest('notifications.replace',{alerts}).catch(()=>{});},[JSON.stringify(alerts)]);
 useEffect(()=>{const clock=()=>setNow(Date.now());const timer=setInterval(clock,15000);window.addEventListener('focus',clock);return()=>{clearInterval(timer);window.removeEventListener('focus',clock);};},[]);
 useEffect(()=>{if(mobile||banner)return;const hit=alerts.find(alert=>alert.at<=now&&now<alert.end&&!readDelivered().has(alert.id));if(!hit)return;markDelivered(hit.id);setBanner(hit);},[alerts,now,mobile,banner]);
 useEffect(()=>{if(!banner)return;const timer=setTimeout(()=>setBanner(null),5000);return()=>clearTimeout(timer);},[banner]);
 return banner&&!mobile?<div className="notebook-banner" role="status" aria-live="polite"><b>{banner.title}</b><span>{banner.body}</span><button type="button" aria-label="关闭吉时通知" onClick={()=>setBanner(null)}>×</button></div>:null;
}
