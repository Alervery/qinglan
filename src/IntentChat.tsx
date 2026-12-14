import {calculationWorker} from './calculationWorker';
import {basisOptions,type TimeOptions} from './timeBasis';
import {useEffect,useRef,useState} from 'react';
import {ArrowUpRight,Send,MessageCircle,Sparkles,X,Clock3,Search} from 'lucide-react';
import {formatTime} from './engine';
import {parseIntent,profiles,type IntentProfile,type IntentReading,type Horizon,type SearchResult,type FutureCandidate} from './intent';
import type {Chart} from './domain';
import {cloudEdition,cloudRequest} from './cloud/client';
import './intent.css';
interface Props {chart:Chart;profile:IntentProfile|null;reading:IntentReading|null;onProfile:(p:IntentProfile|null)=>void;onFocus:(id:number)=>void;onReplay:(ms:number,options?:TimeOptions)=>void;zone:string;}
export function IntentChat({chart,profile,reading,onProfile,onFocus,onReplay,zone}:Props){
 const [draft,setDraft]=useState('');const [message,setMessage]=useState('');const [choices,setChoices]=useState<IntentProfile[]>([]);const [horizon,setHorizon]=useState<Horizon>('month');const [search,setSearch]=useState<SearchResult|null>(null);const [busy,setBusy]=useState(false);const [progress,setProgress]=useState('');const [error,setError]=useState('');const [lastQuestion,setLastQuestion]=useState('');const worker=useRef<Worker|null>(null);const serial=useRef(0);
 const remote=useRef<AbortController|null>(null);
 const cancel=()=>{serial.current++;remote.current?.abort();remote.current=null;worker.current?.terminate();worker.current=null;setBusy(false);};
 useEffect(()=>{cancel();setSearch(null);setError('');return()=>{serial.current++;remote.current?.abort();worker.current?.terminate();};},[chart.fingerprint,profile?.id,horizon]);
 const choose=(p:IntentProfile,text:string)=>{cancel();setSearch(null);onProfile(p);setChoices([]);setLastQuestion(text);setMessage(`已按“${p.name}”点亮本局相关词签。绿色是取用／支持线索，珊瑚色是限制或需关注符号。`);};
 const submit=(text=draft)=>{const value=text.trim();if(!value)return;const ps=parseIntent(value);setDraft('');if(ps.length===1)choose(ps[0],value);else {onProfile(null);setSearch(null);setLastQuestion(value);setChoices(ps);setMessage(ps.length?'识别到多个目的，请先选择一个，再比较条件。':'暂未识别此目的。请选下面的场景，或用更具体的短句说明。');}};
 const beginSearch=()=>{if(!profile||chart.timeBasis?.scene==='birth')return;cancel();setError('');setSearch(null);setProgress(cloudEdition?'云端正在查找时段…':'正在逐个历法边界排盘…');setBusy(true);const id=++serial.current;
  if(cloudEdition){
   const ctrl=new AbortController();remote.current=ctrl;
   void cloudRequest<SearchResult>('future',{profileId:profile.id,start:Date.parse(chart.inputTime),horizon,policy:chart.dayPolicy,timeOptions:basisOptions(chart.timeBasis)},ctrl.signal)
    .then(value=>{if(id===serial.current)setSearch(value);},e=>{if(id===serial.current)setError(e.message);})
    .finally(()=>{if(id===serial.current){setBusy(false);remote.current=null;}});
   return;
  }
  const w=calculationWorker();worker.current=w;
  w.onmessage=e=>{if(e.data.id!==serial.current)return;if(e.data.type==='progress')setProgress(`已检查 ${e.data.scanned} 个边界盘 · ${Math.floor(e.data.fraction*100)}%`);else {setBusy(false);if(e.data.type==='done')setSearch(e.data.result);else setError(e.data.error);w.terminate();worker.current=null;}};
  w.onerror=()=>{if(id!==serial.current)return;setBusy(false);setError('未来搜索未完成，请重试。');w.terminate();};
  w.postMessage({type:'future',id,profileId:profile.id,start:Date.parse(chart.inputTime),horizon,policy:chart.dayPolicy,timeOptions:basisOptions(chart.timeBasis)});
 };
 useEffect(()=>{if(profile&&reading&&reading.candidates.length===0)beginSearch();},[profile?.id,horizon,chart.fingerprint]);
 const candidate=(c:FutureCandidate,i:number)=> <article className="future-card" key={c.start+c.palaceId}><div><span>{i===0?'优先时段':'并列时段'}</span><b>{c.direction} · {c.name}</b></div><p><Clock3 size={13}/>{formatTime(c.start,zone)} — {formatTime(c.end,zone)}</p><small>{c.pillars[3]}时 · {c.supports.join(' / ')}</small><button onClick={()=>onReplay(Date.parse(c.start),basisOptions(chart.timeBasis))}>打开此时盘 <ArrowUpRight size={13}/></button></article>;
 return <section className="intent-chat" aria-label="用户目的聊天框"><div className="intent-header"><div className="intent-icon"><MessageCircle size={21}/></div><div><h2>告诉青岚，你想做什么。</h2><p>从你的目的，找到盘里的星、门、神、奇与条件。</p></div>{profile&&<button className="intent-clear" onClick={()=>{cancel();onProfile(null);setMessage('');setLastQuestion('');setSearch(null);setChoices([]);}}><X size={14}/>清除目的</button>}</div>
 <form onSubmit={e=>{e.preventDefault();submit();}} className="intent-input"><textarea rows={2} maxLength={800} aria-label="用户目的" placeholder="比如：我想治病、我想准备考试、我想谈合作…" value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();submit();}}}/><button className="primary" disabled={!draft.trim()} aria-label="发送目的"><Send size={16}/><span>告诉青岚</span></button></form>
 <div className="intent-examples">{['我想治病','我想准备考试','我想谈合作','我想出行','我想低调准备'].map(text=><button type="button" key={text} onClick={()=>submit(text)}>{text}</button>)}</div>
 {lastQuestion&&<div className="intent-conversation" aria-live="polite"><div className="user-message">{lastQuestion}</div><div className="qinglan-message"><Sparkles size={15}/><p>{message}</p></div>{choices.length>0&&<div className="intent-choices">{choices.map(p=><button key={p.id} onClick={()=>choose(p,lastQuestion)}>{p.name}</button>)}</div>}{choices.length===0&&!profile&&<div className="intent-choices">{profiles.map(p=><button key={p.id} onClick={()=>choose(p,lastQuestion)}>{p.name}</button>)}</div>}</div>}
 {profile&&reading&&<div className="intent-reading"><div className="intent-reading-head"><b>{profile.name}</b><span>随本局更新 · {formatTime(chart.inputTime,zone)}</span></div><div className="purpose-symbols">{profile.symbols.filter((s,i,a)=>a.findIndex(t=>t.name===s.name&&t.field===s.field)===i).map(s=><span className={'symbol-'+s.role} key={s.name+s.field} title={s.reason}>{s.name}<small>{s.role==='key'?'取用':s.role==='caution'?'关注':'参考'}</small></span>)}</div><p className={'intent-note '+(profile.id==='health'?'health-note':'')}>{profile.note}</p>
 <div className="intent-summary"><div><h3>{reading.candidates.length?'本盘符合条件的方位':'本盘暂未找到符合条件的方位'}</h3>{reading.candidates.length?reading.candidates.slice(0,3).map(p=><button className="direction-candidate" key={p.palaceId} onClick={()=>onFocus(p.palaceId)}><b>{p.direction} · {p.name}</b><span>{p.supports.join(' · ')}</span><ArrowUpRight size={14}/></button>):<p>本盘暂未找到符合本次条件的方位，可继续查其他时段。</p>}</div><div><h3>同宫限制</h3>{reading.palaces.filter(p=>p.highlights.some(h=>h.role==='key')&&p.limits.length).map(p=><button className="intent-limit" key={p.palaceId} onClick={()=>onFocus(p.palaceId)}><b>{p.name}</b><span>{p.limits.join('；')}</span></button>)}<small>本次未比较旺衰和墓库。</small></div></div>
 <details className="intent-criteria"><summary>筛选依据与出处</summary><p>目的取用落本宫、天盘乙／丙／丁与主题门（开／休／生，低调准备取杜门）同宫，并避开已检出限制与含空支的宫；辅助八神符合者靠前，同级按时间先后排列。</p><a href={profile.source} target="_blank" rel="noreferrer">阅读对应原典 ↗</a><code>intent:{profile.id}:v1 · {chart.chartId}</code></details>
 <div className="future-toolbar"><div><h3>查看后续时段</h3><p>从当前所选盘起，逐个时辰、换日与交节边界查找。</p></div><select aria-label="未来搜索范围" value={horizon} onChange={e=>setHorizon(e.target.value as Horizon)}><option value="next">下一时辰</option><option value="month">一个月内</option><option value="year">一年内</option></select>{busy?<button onClick={cancel}><X size={14}/>停止搜索</button>:<button className="primary" onClick={beginSearch}><Search size={14}/>查找条件吉时</button>}</div>
 {busy&&<p className="search-progress" role="status">{progress}</p>}{error&&<p className="error" role="alert">{error}</p>}{search&&<div className="future-results" aria-live="polite"><p className="search-complete">已查时段：{search.scanned} 个 · {formatTime(search.start,zone)} — {formatTime(search.end,zone)}{search.truncated?'（已截至支持年份上限）':''}</p>{search.candidates.length?<><p>符合条件的时段如下。{profile.id==='health'?'本页不用于安排治疗或延误就医。':''}</p><div className="future-cards">{search.candidates.map(candidate)}</div>{search.earliest&&<p className="earliest-window">最早符合条件的时段：{formatTime(search.earliest.start,zone)} · {search.earliest.direction}。</p>}</>:<div className="no-window">此范围未找到符合全部条件的时段，可扩大时间范围再查。</div>}<small>本次未纳入旺衰、墓库与出生资料。</small></div>}
 </div>}</section>;
}
