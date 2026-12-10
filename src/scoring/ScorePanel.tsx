import {useScoringSystem,useQfdkPurpose,qfdkPurposes,setQfdkPurpose,type QfdkPurpose} from './systemPreference';
import {useLocalPurpose,useLocalPurposeDetail} from './purposePreference';
import {PurposeDetailSelect} from './PurposeDetailSelect';
import {PurposePicker} from './PurposePicker';
import {buildFocusReading} from './focusReading';
import {useEffect,useRef,useState} from 'react';
import type {Chart} from '../domain';
import {useTimeSettings} from '../TimeSettings';
import {formatTime} from '../engine';
import {localInstant,validPlace,zoneWall,type TimeOptions} from '../timeBasis';
import {scoreCurrentChart,type ScoreReport,type DirectionScore} from './runtime';
import type {ActionRole} from './chartFacts';
import {hostGuestEvidence} from './hostGuestEvidence';
import {purposeProfiles,type PurposeId,type PurposeVariant} from './purposes.mjs';
import './score.css';
import {ScoreComparison} from './ScoreComparison';
import {eligibilityLabels} from './model';
import {useMechanicalRoleConfirmation,mechanicalActor,publishMechanicalReadingActor} from '../mechanicalRolePreferences';
import {cloudEdition,cloudOrigin,cloudRequest,cloudAnalysisInput} from '../cloud/client';
const purposes=purposeProfiles.filter(p=>p.id!=='debt').map(p=>[p.id,p.name] as const);

function actionNotes(r:DirectionScore):string{
 const f=r.facts,c=r.calculation;
 if(c.assessment)return [...c.assessment.issues,...c.assessment.effects.filter(e=>e.kind!=='scoreAdjustment').map(e=>e.reason)].join('；')||'按本宫已成立的条件择用。';
 const conditions=f.limits.map(v=>v==='门迫'?'门克宫，行动受到制约':v==='宫制门'?'宫克门，门的作用受制':v.startsWith('日空支')?'本宫'+v.slice(3)+'支逢日空亡':v.startsWith('时空支')?'本宫'+v.slice(3)+'支逢时空亡':v);
 if(f.doorFu)conditions.push(f.actor==='master'?'门伏吟，可参考守待后动的用法':'门伏吟，主动推进易有停滞');
 if(f.doorFan)conditions.push('门反吟，行动易有反复');
 if(f.strikes.length)conditions.push('有击刑条件，相关用神受制');
 if(f.tombB.length)conditions.push('有入墓条件，相关用神受制');
 if(c.log.some(v=>v.id==='fiveNotMeet'))conditions.push('本时符合五不遇时条件，不宜勉强推进');
 const pair=c.pairDetails.filter(v=>v.delta<0);
 if(pair.length)conditions.push(pair.map(v=>v.role+'天'+v.key[0]+'加地'+v.key[1]).join('、')+'有制约，不能只凭吉门推进');
 if(c.caps.some(v=>v.id==='purposeFit'))conditions.push(f.door+'与本次事项的取用不合，不宜只看排名');
 if(c.caps.some(v=>v.id==='badProsperousStar'))conditions.push('本宫凶星旺相，仍须留意其限制');
 return conditions.length?conditions.join('；')+'。':'请再结合具体事项，确认现实中的行动条件。';
}

export function ScorePanel({chart,actor:manualActor,onActor,onFocus,onReplay,onReport}:{chart:Chart;actor:ActionRole;onActor:(v:ActionRole)=>void;onFocus:(id:number)=>void;onReplay:(ms:number,options?:TimeOptions)=>void;onReport:(report:ScoreReport|null)=>void}){
 const system=useScoringSystem(),qfdkPurpose=useQfdkPurpose();
 const confirmRole=useMechanicalRoleConfirmation(),actor=mechanicalActor(confirmRole,manualActor);
 useEffect(()=>publishMechanicalReadingActor(actor),[actor]);
 const {settings,key}=useTimeSettings();
 const [purpose,setPurpose]=useLocalPurpose(),[scope,setScope]=useState('snapshot');
 const currentAnalysisOpen=useRef(false);
 const [variant,setVariant]=useLocalPurposeDetail(purpose);
 const [report,setReport]=useState<ScoreReport|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[progress,setProgress]=useState('');
 const chartDate=zoneWall(Date.parse(chart.inputTime),chart.timeBasis?.place?.zone||'Asia/Shanghai').slice(0,10);
 const [date,setDate]=useState(chartDate);
 useEffect(()=>{setDate(chartDate);setUntil(chartDate);},[chartDate]);
 const [until,setUntil]=useState(date),[limit,setLimit]=useState(8);
 const worker=useRef<Worker|null>(null),serial=useRef(0),remote=useRef<AbortController|null>(null);
 const stop=()=>{serial.current++;remote.current?.abort();remote.current=null;worker.current?.terminate();worker.current=null;setBusy(false);setProgress('');};
 const cloudRun=(route:'score'|'range',input:unknown)=>{
  const id=++serial.current,controller=new AbortController();remote.current=controller;setBusy(true);setProgress('云端正在分析…');
  void cloudRequest<ScoreReport>(route,input,controller.signal).then(value=>{
   if(id===serial.current){setReport(value);onReport(value);}
  },e=>{if(id===serial.current)setError(e.message);}).finally(()=>{if(id===serial.current){setBusy(false);setProgress('');remote.current=null;}});
 };
 const snapshotScore=()=>{
  const selection={system,qfdkPurpose,purpose,variant,actor};
  if(cloudEdition&&cloudOrigin(chart)){cloudRun('score',cloudAnalysisInput(chart,selection));return;}
  const result=scoreCurrentChart(chart,actor,purpose,variant,undefined,selection);setReport(result);onReport(result);
 };
 useEffect(()=>{if(scope!=='snapshot'){stop();setReport(null);onReport(null);setError('');}},[date,until,onReport]);
 useEffect(()=>{
  stop();setReport(null);onReport(null);setError('');
  if(scope!=='snapshot'){currentAnalysisOpen.current=false;return;}
  if(currentAnalysisOpen.current){try{snapshotScore();}catch(e){setError((e as Error).message);}}
 },[chart.fingerprint,key,purpose,variant,scope,actor,onReport,system,qfdkPurpose]);
 useEffect(()=>()=>{serial.current++;remote.current?.abort();worker.current?.terminate();},[]);
 const run=()=>{
  stop();setReport(null);onReport(null);setError('');setLimit(8);
  try{
   if(!purpose)throw new Error('请先选择目的');
   if(scope==='snapshot'){currentAnalysisOpen.current=true;snapshotScore();return;}
   if(chart.chartId.includes('-teach-'))throw new Error('教学手选盘不能伪装成真实日期，请切换问事时间模式');
   if(!validPlace(settings.questionPlace))throw new Error('请先确认本次起局地点');
   const zone=settings.questionPlace.zone,start=localInstant((scope==='day'?chartDate:date)+'T00:00',zone);
   const finalDate=scope==='day'?chartDate:until;
   const nextDay=new Date(Date.parse(finalDate+'T00:00:00Z')+86400000).toISOString().slice(0,10);
   const end=localInstant(nextDay+'T00:00',zone);
   const options:TimeOptions={solar:settings.questionSolar,place:settings.questionPlace,scene:settings.scene,reference:settings.reference};
   const request={system,qfdkPurpose,start,end,timeOptions:options,dayPolicy:chart.dayPolicy==='00'?'00':'23',actor,purpose,variant};
   if(cloudEdition){cloudRun('range',request);return;}
   const id=++serial.current,w=new Worker(new URL('./worker.ts',import.meta.url),{type:'module'});worker.current=w;setBusy(true);setProgress('正在检查实际时间边界…');
   w.onmessage=e=>{if(id!==serial.current)return;const v=e.data;if(v.type==='progress'){setProgress(`已检查${v.windows}个时间片 · ${Math.round(v.fraction*100)}%`);return;}w.terminate();worker.current=null;setBusy(false);setProgress('');if(v.type==='done'){setReport(v.result);onReport(v.result);}else setError(v.error||'查询失败');};
   w.onerror=()=>{if(id!==serial.current)return;w.terminate();worker.current=null;setBusy(false);setError('分析未完成，请重试');};
   w.postMessage({id,request});
  }catch(e){setError((e as Error).message);}
 };
 const download=()=>{if(!report)return;const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));a.href=url;a.download='qinglan-score-'+report.start.slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 return <section className="score-panel" aria-label="本地分析">
  <div className="score-controls"><PurposePicker purpose={purpose} variant={variant}/>
  <select className="inquiry-time" aria-label="分析时间" value={scope} onChange={e=>setScope(e.target.value)}><option value="snapshot">当前盘</option><option value="day">当日时辰</option><option value="range">其他日期…</option></select>
  {scope==='range'&&<><label>从哪天<input aria-label="分析开始日期" type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><label>到哪天<input aria-label="分析结束日期" type="date" value={until} onChange={e=>setUntil(e.target.value)}/></label></>}
  {confirmRole&&<fieldset className="mechanical-role-question"><legend>这次你准备怎么行动？</legend><label>本次行动<select aria-label="评分行动角色" value={actor} onChange={e=>onActor(e.target.value as ActionRole)}><option value="client">主动推进 · 客</option><option value="master">守待后应 · 主</option></select></label></fieldset>}
  <button className="inquiry-local-submit" type="button" disabled={busy} onClick={run}>{busy?'分析中…':'分析'}</button>{busy&&<button type="button" onClick={stop}>停止分析</button>}</div>
  {system==='qfdk'&&<label className="qfdk-purpose-row">qfdk 用途<select aria-label="qfdk 用途" value={qfdkPurpose} onChange={e=>setQfdkPurpose(e.target.value as QfdkPurpose)}>{qfdkPurposes.map(p=><option key={p}>{p}</option>)}</select></label>}
  {busy&&<p role="status">{progress}</p>}{error&&<p className="score-error" role="alert">{error}</p>}

 </section>;
}
