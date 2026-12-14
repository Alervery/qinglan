import {calculationWorker} from '../calculationWorker';
import {useScoringSystem,useQfdkPurpose,qfdkPurposes,setQfdkPurpose,type QfdkPurpose} from './systemPreference';
import {useLocalPurpose,useLocalPurposeDetail} from './purposePreference';
import {inclusiveRangeDays,rangeMinDate,rangeMaxDate} from '../dayTimeline/dateRange';
import {PurposePicker} from './PurposePicker';
import {useEffect,useRef,useState} from 'react';
import type {Chart} from '../domain';
import {useTimeSettings} from '../TimeSettings';
import {localInstant,validPlace,zoneWall,type TimeOptions} from '../timeBasis';
import type {ScoreReport,RangeRequest} from './runtime';
import type {ActionRole} from './chartFacts';
import './score.css';
import {useMechanicalRoleConfirmation,mechanicalActor,publishMechanicalReadingActor} from '../mechanicalRolePreferences';
import {cloudEdition,cloudRequest} from '../cloud/client';

export function ScorePanel({chart,actor:manualActor,onActor,onReport}:{chart:Chart;actor:ActionRole;onActor:(v:ActionRole)=>void;onReport:(report:ScoreReport|'current'|null)=>void}){
 const system=useScoringSystem(),qfdkPurpose=useQfdkPurpose();
 const confirmRole=useMechanicalRoleConfirmation(),actor=mechanicalActor(confirmRole,manualActor);
 useEffect(()=>publishMechanicalReadingActor(actor),[actor]);
 const {settings,key}=useTimeSettings();
 const [purpose]=useLocalPurpose(),[scope,setScope]=useState('snapshot');
 const [variant]=useLocalPurposeDetail(purpose);
 const [error,setError]=useState(''),[busy,setBusy]=useState(false),[progress,setProgress]=useState('');
 const chartDate=zoneWall(Date.parse(chart.inputTime),chart.timeBasis?.place?.zone||'Asia/Shanghai').slice(0,10);
 const [date,setDate]=useState(chartDate);
 useEffect(()=>{setDate(chartDate);setUntil(chartDate);},[chartDate]);
 const [until,setUntil]=useState(date);
 const worker=useRef<Worker|null>(null),serial=useRef(0),remote=useRef<AbortController|null>(null);
 const stop=()=>{serial.current++;remote.current?.abort();remote.current=null;worker.current?.terminate();worker.current=null;setBusy(false);setProgress('');};
 const cloudRun=(input:RangeRequest)=>{
  const id=++serial.current,controller=new AbortController();remote.current=controller;setBusy(true);setProgress('云端正在分析…');
  void cloudRequest<ScoreReport>('range',input,controller.signal).then(value=>{
   if(id===serial.current){onReport(value);}
  },e=>{if(id===serial.current)setError(e.message);}).finally(()=>{if(id===serial.current){setBusy(false);setProgress('');remote.current=null;}});
 };
 useEffect(()=>{
  stop();onReport(null);setError('');
 },[chart.fingerprint,key,purpose,variant,scope,actor,onReport,system,qfdkPurpose,date,until]);
 useEffect(()=>()=>{serial.current++;remote.current?.abort();worker.current?.terminate();},[]);
 const run=()=>{
  stop();onReport(null);setError('');
  try{
   if(!purpose)throw new Error('请先选择目的');
   if(scope==='snapshot'){
    if(chart.timeBasis?.scene==='birth')throw Error('请切换到问事盘，再查看行动建议');
    onReport('current');return;
   }
   if(chart.chartId.includes('-teach-'))throw new Error('请切换到按日期起局的问事盘，再做择时比较');
   if(!validPlace(settings.questionPlace))throw new Error('请先确认本次起局地点');
   const firstDate=scope==='day'?chartDate:date,finalDate=scope==='day'?chartDate:until;
   inclusiveRangeDays(firstDate,finalDate);
   const zone=settings.questionPlace.zone,start=localInstant(firstDate+'T00:00',zone);
   const nextDay=new Date(Date.parse(finalDate+'T00:00:00Z')+86400000).toISOString().slice(0,10);
   const end=localInstant(nextDay+'T00:00',zone);
   const options:TimeOptions={solar:settings.questionSolar,place:settings.questionPlace,scene:settings.scene,reference:settings.reference};
   const request:RangeRequest={system,qfdkPurpose,start,end,timeOptions:options,dayPolicy:chart.dayPolicy==='00'?'00':'23',actor,purpose,variant};
   if(cloudEdition){cloudRun(request);return;}
   const id=++serial.current,w=calculationWorker();worker.current=w;setBusy(true);setProgress('正在检查实际时间边界…');
   w.onmessage=e=>{if(id!==serial.current)return;const v=e.data;if(v.type==='progress'){setProgress(`已检查${v.windows}个时间片 · ${Math.round(v.fraction*100)}%`);return;}w.terminate();worker.current=null;setBusy(false);setProgress('');if(v.type==='done'){onReport(v.result);}else setError(v.error||'查询失败');};
   w.onerror=()=>{if(id!==serial.current)return;w.terminate();worker.current=null;setBusy(false);setError('分析未完成，请重试');};
   w.postMessage({type:'range',id,request});
  }catch(e){setError((e as Error).message);}
 };
 return <section className="score-panel" aria-label="本地分析">
  <div className="score-controls"><PurposePicker purpose={purpose} variant={variant}/>
  <select className="inquiry-time" aria-label="分析时间" value={scope} onChange={e=>setScope(e.target.value)}><option value="snapshot">当前盘</option><option value="day">当日时辰</option><option value="range">其他日期…</option></select>
  {scope==='range'&&<><label>从哪天<input aria-label="分析开始日期" type="date" min={rangeMinDate} max={rangeMaxDate} value={date} onChange={e=>setDate(e.target.value)}/></label><label>到哪天<input aria-label="分析结束日期" type="date" min={rangeMinDate} max={rangeMaxDate} value={until} onChange={e=>setUntil(e.target.value)}/></label></>}
  {confirmRole&&<fieldset className="mechanical-role-question"><legend>这次你准备怎么行动？</legend><label>本次行动<select aria-label="评分行动角色" value={actor} onChange={e=>onActor(e.target.value as ActionRole)}><option value="client">主动推进 · 客</option><option value="master">守待后应 · 主</option></select></label></fieldset>}
  <button className="inquiry-local-submit" type="button" disabled={busy} onClick={run}>{busy?'分析中…':'分析'}</button>{busy&&<button type="button" onClick={stop}>停止分析</button>}</div>
  {system==='qfdk'&&<label className="qfdk-purpose-row">qfdk 用途<select aria-label="qfdk 用途" value={qfdkPurpose} onChange={e=>setQfdkPurpose(e.target.value as QfdkPurpose)}>{qfdkPurposes.map(p=><option key={p}>{p}</option>)}</select></label>}
  {busy&&<p role="status">{progress}</p>}{error&&<p className="score-error" role="alert">{error}</p>}

 </section>;
}
