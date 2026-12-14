import {commitRecords,migrateRecords,readRecords,reportRecordError} from '../recordStore';
import {packChart,unpackChart,type ChartWire} from '../chartWire';
import type {Chart} from '../domain';
import type {AiMessage,AiReport,AiSettings} from './types';

export const settingsKey='qinglan.ai.settings.v1';
const conversationKey='qinglan.ai.conversation.v1';
export const defaultAiSettings:AiSettings={provider:'custom',baseUrl:'',model:'',protocol:'chat'};
function storage(){try{return typeof localStorage!=='undefined'?localStorage:null;}catch{return null;}}
let unsavedSettings:AiSettings|undefined;
export function loadAiSettings():AiSettings{if(unsavedSettings)return {...unsavedSettings};try{const s=JSON.parse(storage()?.getItem(settingsKey)||'null');if(s&&['configured','openai','deepseek','custom'].includes(s.provider)&&['chat','responses','anthropic'].includes(s.protocol))return {provider:s.provider,baseUrl:String(s.baseUrl||''),model:String(s.model||''),protocol:s.protocol,hasKey:s.hasKey===true};}catch{}return {...defaultAiSettings};}
export function rememberAiSettings(s:AiSettings){
 // Only non-secret display information goes into browser storage.
 const safe={provider:s.provider,baseUrl:s.baseUrl,model:s.model,protocol:s.protocol,hasKey:s.hasKey};
 const value=JSON.stringify(safe),store=storage();
 try{
  if(!store){unsavedSettings=safe;return;}
  if(store.getItem(settingsKey)!==value)store.setItem(settingsKey,value);
  unsavedSettings=undefined;
 }catch{
  unsavedSettings=safe;
  reportRecordError('当前模型名称只能在此页面暂存，请检查本机剩余空间。');
 }
}
export interface AiConversation {messages:AiMessage[];report:AiReport|null;chart?:Chart;}
type SavedConversation=Omit<AiConversation,'chart'>&{chart?:Chart|ChartWire};
const reportCacheKey='qinglan.ai.reports.v1',limit=40;
type CachedReport={report:AiReport;purpose:string;question:string;context?:string};
let conversation:AiConversation={messages:[],report:null};
const cached=new Map<string,CachedReport>();
let ready:Promise<void>|undefined;
const reportKey=(value:CachedReport)=>JSON.stringify([value.report.chartFingerprint,value.purpose,value.question,value.context]);
function accept(value:CachedReport){
 return value?.report?.version==='qinglan-ai-v1'&&value.report.status==='complete'&&typeof value.purpose==='string'&&typeof value.question==='string';
}
function parseConversation(v?:SavedConversation):AiConversation{
 if(!v||!Array.isArray(v.messages))return {messages:[],report:null};
 const messages=v.messages.filter(m=>m&&['user','assistant'].includes(m.role)&&typeof m.content==='string');
 return {messages,report:v.report?.version==='qinglan-ai-v1'?v.report:null,...(v.chart?.fingerprint?{chart:unpackChart(v.chart)}:{})};
}
async function restore(){
 await Promise.all([
  migrateRecords('conversations',conversationKey,(store,value)=>{
   const saved=parseConversation(value as SavedConversation);
   store.put(saved,'current');
  }),
  migrateRecords('reports',reportCacheKey,(store,rows)=>{
   if(!Array.isArray(rows))return;
   const records=new Map<string,CachedReport>();
   for(const row of rows.slice(-limit))if(accept(row))records.set(reportKey(row),row);
   for(const [id,v] of records)store.put(v,id);
   store.put([...records.keys()],'order');
  })
 ]);
 const [saved,reports]=await Promise.all([
  readRecords<SavedConversation|undefined>('conversations',s=>s.get('current')),
  readRecords<(CachedReport|string[])[]>('reports',s=>s.getAll())
 ]);
 conversation=parseConversation(saved);
 const values=new Map(reports.filter((r):r is CachedReport=>!Array.isArray(r)&&accept(r)).map(r=>[reportKey(r),r]));
 for(const key of reports.find(Array.isArray)??[])if(values.has(key))cached.set(key,values.get(key)!);
}
export function prepareAiRecords(){
 if(typeof indexedDB==='undefined')return Promise.resolve();
 return ready??=restore().catch(()=>{
  ready=undefined;
  try{conversation=parseConversation(JSON.parse(storage()?.getItem(conversationKey)||'null'));}catch{/* Keep the current in-memory conversation. */}
  reportRecordError('本机对话暂时无法读取。已有记录会保留，请检查本机存储。');
  throw Error('无法读取本机对话');
 });
}
export function loadAiConversation(){return conversation;}
function storageFailure(){reportRecordError('本机写入失败，最新内容仅在本页保留。请在关闭前复制需要的内容。');}
export async function saveAiConversation(value:AiConversation){
 conversation=value;
 if(typeof indexedDB==='undefined'){storageFailure();return;}
 try{
  await prepareAiRecords();
  conversation=value;
  const saved:SavedConversation={...value,chart:value.chart?packChart(value.chart):undefined};
  await commitRecords(['conversations'],tx=>tx.objectStore('conversations').put(saved,'current'));
 }catch{storageFailure();}
}
export function clearAiConversation(){
 conversation={messages:[],report:null};
 if(typeof indexedDB==='undefined')return;
 void prepareAiRecords().then(()=>commitRecords(['conversations'],tx=>tx.objectStore('conversations').delete('current'))).catch(storageFailure);
}
export async function rememberAiReport(report:AiReport,purpose:string,question:string,context?:string){
 const value={report,purpose,question,context},key=reportKey(value);
 if(typeof indexedDB!=='undefined')await prepareAiRecords().catch(()=>{});
 cached.delete(key);cached.set(key,value);
 if(cached.size>limit)cached.delete(cached.keys().next().value!);
 if(typeof indexedDB==='undefined'||!ready)return;
 await commitRecords(['reports'],tx=>{
  const store=tx.objectStore('reports'),query=store.get('order');
  query.onsuccess=()=>{
   const keys:string[]=(query.result||[]).filter((item:string)=>item!==key);
   keys.push(key);
   if(keys.length>limit)store.delete(keys.shift()!);
   store.put(value,key);
   store.put(keys,'order');
  };
 }).catch(storageFailure);
}
export function cachedAiReport(chart:Chart|string,purpose:string,question?:string,context?:string):AiReport|null{
 const fingerprint=typeof chart==='string'?chart:chart.fingerprint;
 if(question!==undefined&&context!==undefined)return cached.get(JSON.stringify([fingerprint,purpose,question,context]))?.report||null;
 let last:AiReport|null=null;
 for(const value of cached.values())if(value.report.chartFingerprint===fingerprint&&value.purpose===purpose&&(question===undefined||value.question===question)&&(context===undefined||value.context===context))last=value.report;
 return last;
}
export function clearAiReportCache(){
 cached.clear();
 if(typeof indexedDB==='undefined')return;
 void prepareAiRecords().then(()=>{cached.clear();return commitRecords(['reports'],tx=>tx.objectStore('reports').clear());}).catch(storageFailure);
}
