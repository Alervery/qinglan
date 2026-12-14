import {useEffect,useRef,useState} from 'react';
import {emptyTimingRecord,readTimingRecord,saveTimingRecord,interruptTimingRecord,type TimingRecord} from './reports';
import {runTimingAnalysis} from './ai';
import {timingTopics,type TimingTopic} from './model';

const topics=Object.keys(timingTopics) as TimingTopic[];
type Job={key:string;abort:AbortController;record:TimingRecord};
type Options=Pick<Parameters<typeof runTimingAnalysis>[0],'month'|'topic'|'details'|'request'|'scope'>;
const storageMessage='本机未能保存这次进度。分析已停止，请先导出本页报告，再检查可用空间。';

export function useTimingRecords(keys:Record<TimingTopic,string>,topic:TimingTopic){
 const key=keys[topic],context=JSON.stringify(keys);
 const [stored,setStored]=useState<Map<string,TimingRecord>>(new Map());
 const [busy,setBusy]=useState(false),[progress,setProgress]=useState(''),[storageError,setStorageError]=useState('');
 const [version,refresh]=useState(0);
 const job=useRef<Job|null>(null);
 const records=Object.fromEntries(topics.map(id=>[id,stored.get(keys[id])||emptyTimingRecord()])) as Record<TimingTopic,TimingRecord>;
 const ready=stored.has(key);
 const update=(id:string,value:TimingRecord)=>setStored(prev=>new Map(prev).set(id,value));

 function cancelJob(){
  const active=job.current;if(!active)return;
  job.current=null;active.abort.abort();
  // A durable 'running' row also becomes interrupted on recovery after process death.
  update(active.key,interruptTimingRecord(active.record));
  setBusy(false);setProgress('');
 }
 useEffect(()=>()=>{job.current?.abort.abort();job.current=null;},[]);
 useEffect(()=>{cancelJob();},[key]);
 useEffect(()=>{
  let active=true;
  setStorageError('');
  void Promise.all(topics.map(async id=>[keys[id],await readTimingRecord(keys[id])] as const)).then(rows=>{
   if(active&&!job.current)setStored(new Map(rows));
  },()=>{if(active)setStorageError('无法读取已存进度，已暂停分析，避免重复调用模型。');});
  const changed=()=>{if(!job.current&&active)refresh(n=>n+1);};
  const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('qinglan-timing'):null;
  if(channel)channel.onmessage=changed;
  return()=>{active=false;channel?.close();};
 },[context,version]);

 async function run(options:Options){
  if(!ready||job.current)return;
  const active={key,abort:new AbortController(),record:records[topic]};
  job.current=active;setBusy(true);setStorageError('');
  const perform=async()=>{
   if(job.current!==active)return;
   const fresh=await readTimingRecord(key);
   if(job.current!==active)return;
   active.record=fresh;update(key,fresh);
   await runTimingAnalysis({...options,previous:fresh,signal:active.abort.signal,
    onProgress:message=>{if(job.current===active)setProgress(message);},
    onUpdate:async value=>{
     if(job.current!==active)return;
     const previous=active.record;active.record=value;
     try{await saveTimingRecord(key,value,previous);}
     catch{if(job.current===active){setStorageError(storageMessage);cancelJob();}return;}
     if(job.current===active)update(key,value);
    }});
   if(typeof BroadcastChannel==='function'){
    const channel=new BroadcastChannel('qinglan-timing');channel.postMessage('refresh');channel.close();
   }
  };
  try{
   // Re-read after acquiring the lock. Two windows must not pay for the same day twice.
   if(navigator.locks)await navigator.locks.request('qinglan-calendar:'+options.month+':'+topic,{ifAvailable:true},async lock=>{
    if(lock)await perform();
    else if(job.current===active)setStorageError('另一窗口正在分析本月的同一事项，完成后会自动刷新。');
   });
   else await perform();
  }catch{if(job.current===active)setStorageError('本机进度暂时无法读取，未继续调用模型。');}
  finally{if(job.current===active){job.current=null;setBusy(false);setProgress('');}}
 }
 return {records,ready,busy,progress,storageError,cancelJob,run,reload:()=>refresh(n=>n+1)};
}
