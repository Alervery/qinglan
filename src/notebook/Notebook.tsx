import {useEffect,useMemo,useState} from 'react';
import {notebookPurposeItems,notebookPurposes,notebookSuggestions,uniqueNotebookPurposes,type NotebookEntry,type NotebookPurpose} from './model';
import {parseNotebookPurpose} from './aiPurpose';
import {readNotebook,updateNotebook,useNotebook,useNotebookStatus,writeNotebook} from './store';
import {isQinglanNative,nativeRequest} from '../mobile/nativeBridge';
import './notebook.css';

function entryName(entry:NotebookEntry){return entry.text.trim().split(/\r?\n/)[0].slice(0,26)||'想做的事';}
function NotebookEditor({entry}:{entry:NotebookEntry}){
 const [showSuggestions,setShowSuggestions]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const selected=notebookPurposes(entry),query=entry.text.split(/\s+/).at(-1)||'',suggestions=useMemo(()=>notebookSuggestions(query,selected),[query,JSON.stringify(selected)]);
 const change=(update:Partial<NotebookEntry>)=>updateNotebook(entry.id,item=>({...item,...update,updatedAt:Date.now()}));
 const toggle=(purpose:NotebookPurpose)=>change({manualPurposes:entry.manualPurposes.some(item=>item.purpose===purpose.purpose&&item.variant===purpose.variant)?entry.manualPurposes.filter(item=>item.purpose!==purpose.purpose||item.variant!==purpose.variant):uniqueNotebookPurposes([...entry.manualPurposes,purpose])});
 const choose=(purpose:NotebookPurpose,label:string)=>{toggle(purpose);if(!entry.text.trim())change({text:label});setShowSuggestions(false);};
 useEffect(()=>{if(!entry.aiEnabled||!entry.text.trim()||entry.parsedText===entry.text)return;const controller=new AbortController(),timer=setTimeout(async()=>{setBusy(true);setError('');try{const matches=await parseNotebookPurpose(entry.text,controller.signal);if(!controller.signal.aborted)updateNotebook(entry.id,item=>item.text===entry.text?{...item,aiPurposes:matches,parsedText:entry.text,updatedAt:Date.now()}:item);}catch(e){if(!controller.signal.aborted)setError(e instanceof Error?e.message:'事项匹配未完成');}finally{if(!controller.signal.aborted)setBusy(false);}},900);return()=>{clearTimeout(timer);controller.abort();};},[entry.id,entry.text,entry.aiEnabled,entry.parsedText]);
 return <article className="notebook-entry" aria-label={entryName(entry)}>
  <div className="notebook-entry-head"><label><input type="checkbox" checked={entry.done} onChange={e=>change({done:e.target.checked})}/>已完成</label><button type="button" onClick={()=>writeNotebook(readNotebook().filter(item=>item.id!==entry.id))}>删除</button></div>
  <textarea aria-label="想做的事" placeholder="写下想做的事。按 Tab 选择目的或事件…" value={entry.text} onChange={e=>change({text:e.target.value})} onKeyDown={e=>{if(e.key==='Tab'){e.preventDefault();setShowSuggestions(true);}if(e.key==='Escape')setShowSuggestions(false);}}/>
  {showSuggestions&&<div className="notebook-suggestions" role="listbox" aria-label="补全目的或事件">{suggestions.map(item=><button type="button" role="option" aria-selected={false} key={item.key} onClick={()=>choose(item,item.label)}>{item.label}<small>{item.category}</small></button>)}{!suggestions.length&&<span>没有匹配的预设事项</span>}</div>}
  <div className="notebook-picked">{selected.map(item=>{const found=notebookPurposeItems.find(value=>value.key===item.purpose+':'+item.variant);return <span key={item.purpose+':'+item.variant}>{found?.label||item.purpose}<button type="button" aria-label={'移除'+(found?.label||item.purpose)} onClick={()=>change({manualPurposes:entry.manualPurposes.filter(value=>value.purpose!==item.purpose||value.variant!==item.variant),aiPurposes:entry.aiPurposes.filter(value=>value.purpose!==item.purpose||value.variant!==item.variant)})}>×</button></span>;})}</div>
  <details className="notebook-purpose-list" open={!selected.length}><summary>预选目的 · 可多选</summary>{notebookPurposeItems.map(item=><label key={item.key}><input type="checkbox" checked={entry.manualPurposes.some(value=>value.purpose===item.purpose&&value.variant===item.variant)} onChange={()=>toggle(item)}/>{item.label}</label>)}</details>
  <div className="notebook-options"><label><input type="checkbox" checked={entry.aiEnabled} onChange={e=>change({aiEnabled:e.target.checked,parsedText:e.target.checked?'':entry.parsedText})}/>AI解析笔记并匹配目的</label><label><input type="checkbox" checked={entry.remind} onChange={e=>change({remind:e.target.checked})}/>吉时提醒</label></div>
  {busy&&<small role="status">正在匹配目的…</small>}{error&&<small role="alert">{error}</small>}
 </article>;
}
export function Notebook({mobile=false,open,onOpen,placeReady=true}:{mobile?:boolean;open:boolean;onOpen:(value:boolean)=>void;placeReady?:boolean}){
 const notes=useNotebook(),status=useNotebookStatus(),unfinished=notes.filter(item=>!item.done).length;
 const [permission,setPermission]=useState<boolean|null>(null),[permissionError,setPermissionError]=useState('');
 useEffect(()=>{if(open&&isQinglanNative())void nativeRequest<{allowed:boolean}>('notifications.status').then(result=>setPermission(result.allowed)).catch(()=>{});},[open]);
 const askPermission=()=>{setPermissionError('');void nativeRequest<{allowed:boolean}>('notifications.requestPermission').then(result=>setPermission(result.allowed)).catch(error=>setPermissionError(error instanceof Error?error.message:'通知权限请求未完成'));};
 const add=()=>{const id=crypto.randomUUID();writeNotebook([{id,text:'',manualPurposes:[],aiPurposes:[],parsedText:'',aiEnabled:false,remind:true,done:false,updatedAt:Date.now()},...readNotebook()]);};
 return <><button type="button" className={mobile?'notebook-mobile-bar':'notebook-desktop-button'} aria-label="打开记事簿" disabled={status==='loading'} aria-expanded={open} onClick={()=>{if(!notes.length&&status==='ready')add();if(!open&&isQinglanNative()&&permission===null)askPermission();onOpen(!open);}}>记事簿{unfinished?` · ${unfinished}`:''}</button>{open&&<section className="notebook-panel" role="dialog" aria-label="记事簿"><header><h2>记事簿</h2><button type="button" disabled={status!=='ready'} onClick={add}>＋ 记一件事</button><button type="button" aria-label="关闭记事簿" onClick={()=>onOpen(false)}>×</button></header>{status==='error'&&<p role="alert">记事簿未能与本机记录同步。请复制当前输入，再重新打开青岚。</p>}<p>写下想做的事，可预选多个目的。按 Tab 查看补全；启用 AI 后才会发送笔记文字做目的匹配。吉时提醒按现有评分预排未来三天，打开应用时更新。本机保存。</p>{!placeReady&&<p role="status">请先在起局设置中选择本次地点，才能预排吉时。</p>}{isQinglanNative()&&<p><button type="button" onClick={askPermission}>{permission?'手机通知已允许':'启用手机通知栏和锁屏提醒'}</button>{permissionError&&<small role="alert">{permissionError}</small>}</p>}<div className="notebook-list">{notes.map(item=><NotebookEditor key={item.id} entry={item}/>)}</div></section>}</>;
}
