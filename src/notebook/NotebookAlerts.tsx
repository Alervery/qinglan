import {calculationWorker} from '../calculationWorker';
import {useEffect,useMemo,useRef,useState} from 'react';
import type {Chart} from '../domain';
import {useTimeSettings} from '../TimeSettings';
import {useScoringSystem,useQfdkPurpose} from '../scoring/systemPreference';
import {isQinglanNative,nativeRequest} from '../mobile/nativeBridge';
import {useNotebook,useNotebookStatus} from './store';
import {notebookPurposes} from './model';
import type {NotebookAlert} from './alerts';

const deliveredKey='qinglan-notebook-delivered-v1';
function readDelivered(){try{return new Set<string>(JSON.parse(localStorage.getItem(deliveredKey)||'[]'));}catch{return new Set<string>();}}
function markDelivered(id:string){const ids=readDelivered();ids.add(id);try{localStorage.setItem(deliveredKey,JSON.stringify([...ids].slice(-300)));}catch{}}
export function NotebookAlerts({chart,mobile}:{chart:Chart;mobile:boolean}){
 const notes=useNotebook(),status=useNotebookStatus(),{settings,sharedReady}=useTimeSettings(),system=useScoringSystem(),qfdkPurpose=useQfdkPurpose();
 const [plan,setPlan]=useState<{key:string;alerts:NotebookAlert[]}|null>(null),[banner,setBanner]=useState<NotebookAlert|null>(null),[now,setNow]=useState(Date.now());
 const active=notes.filter(note=>!note.done&&note.remind&&note.text.trim()&&notebookPurposes(note).length);
 const options=useMemo(()=>({solar:settings.questionSolar,place:settings.questionPlace,scene:'question' as const,reference:settings.reference}),[settings.questionSolar,JSON.stringify(settings.questionPlace),settings.reference]);
 const key=JSON.stringify([active.map(note=>[note.id,note.text,note.manualPurposes,note.aiPurposes]),options,chart.dayPolicy,system,qfdkPurpose,Math.floor(now/21600000)]);
 const previousActive=useRef(false);
 const ready=sharedReady&&status==='ready';
 const alerts=plan?.key===key&&ready?plan.alerts:[];
 useEffect(()=>{
  if(!ready)return;
  if(!active.length){
   if(previousActive.current)setPlan({key,alerts:[]});
   previousActive.current=false;return;
  }
  previousActive.current=true;
  if(!options.place)return;
  const worker=calculationWorker(),timer=setTimeout(()=>worker.postMessage({type:'alerts',request:{notes:active,now:Date.now(),timeOptions:options,dayPolicy:chart.dayPolicy==='00'?'00':'23',actor:'client',system,qfdkPurpose}}),1500);
  let stopped=false;worker.onmessage=e=>{if(stopped)return;if(e.data.type==='done')setPlan({key,alerts:e.data.result});worker.terminate();};worker.onerror=()=>{worker.terminate();};
  return()=>{stopped=true;clearTimeout(timer);worker.terminate();};
 },[key,ready]);
 const planKey=ready&&plan?.key===key?JSON.stringify(alerts):null;
 useEffect(()=>{
  if(planKey===null||!isQinglanNative())return;
  void nativeRequest('notifications.replace',{alerts}).catch(()=>{});
 },[planKey]);
 useEffect(()=>{
  if(!active.length)return;
  let timer:number;
  const clock=()=>{
   clearTimeout(timer);const time=Date.now();setNow(time);
   if(document.hidden)return;
   const boundary=(Math.floor(time/21600000)+1)*21600000;
   const next=mobile?boundary:Math.min(boundary,...alerts.map(a=>a.at).filter(at=>at>time));
   timer=window.setTimeout(clock,next-time+50);
  };
  clock();window.addEventListener('focus',clock);document.addEventListener('visibilitychange',clock);
  return()=>{clearTimeout(timer);window.removeEventListener('focus',clock);document.removeEventListener('visibilitychange',clock);};
 },[key,planKey,mobile]);
 useEffect(()=>{if(mobile||banner)return;const hit=alerts.find(alert=>alert.at<=now&&now<alert.end&&!readDelivered().has(alert.id));if(!hit)return;markDelivered(hit.id);setBanner(hit);},[alerts,now,mobile,banner]);
 useEffect(()=>{if(!banner)return;const timer=setTimeout(()=>setBanner(null),5000);return()=>clearTimeout(timer);},[banner]);
 return banner&&!mobile?<div className="notebook-banner" role="status" aria-live="polite"><b>{banner.title}</b><span>{banner.body}</span><button type="button" aria-label="关闭吉时通知" onClick={()=>setBanner(null)}>×</button></div>:null;
}
