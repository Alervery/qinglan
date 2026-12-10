import type {Chart} from '../domain';
import type {AiMessage,AiReport,AiSettings} from './types';

const settingsKey='qinglan.ai.settings.v1',conversationKey='qinglan.ai.conversation.v1';
export const defaultAiSettings:AiSettings={provider:'custom',baseUrl:'',model:'',protocol:'chat'};
function storage(){try{return typeof localStorage!=='undefined'?localStorage:null;}catch{return null;}}
export function loadAiSettings():AiSettings{try{const s=JSON.parse(storage()?.getItem(settingsKey)||'null');if(s&&['configured','openai','deepseek','custom'].includes(s.provider)&&['chat','responses','anthropic'].includes(s.protocol))return {provider:s.provider,baseUrl:String(s.baseUrl||''),model:String(s.model||''),protocol:s.protocol,hasKey:s.hasKey===true};}catch{}return {...defaultAiSettings};}
export function rememberAiSettings(s:AiSettings){const value=JSON.stringify({provider:s.provider,baseUrl:s.baseUrl,model:s.model,protocol:s.protocol,hasKey:s.hasKey});storage()?.setItem(settingsKey,value);}
export interface AiConversation {messages:AiMessage[];report:AiReport|null;chart?:Chart;}
export function loadAiConversation():AiConversation{try{const v=JSON.parse(storage()?.getItem(conversationKey)||'null');if(v&&Array.isArray(v.messages))return {messages:v.messages.filter((m:AiMessage)=>['user','assistant'].includes(m.role)&&typeof m.content==='string'),report:v.report?.version==='qinglan-ai-v1'?v.report:null,...(v.chart?.fingerprint?{chart:v.chart}:{})};}catch{}return {messages:[],report:null};}
export function saveAiConversation(value:AiConversation){try{storage()?.setItem(conversationKey,JSON.stringify(value));}catch{}}
export function clearAiConversation(){storage()?.removeItem(conversationKey);}
const reportCacheKey='qinglan.ai.reports.v1';
type CachedReport={report:AiReport;purpose:string;question:string;context?:string};
const cached=new Map<string,CachedReport>();
let loaded=false;
function cacheKey(value:CachedReport){return JSON.stringify([value.report.chartFingerprint,value.purpose,value.question,value.context]);}
function loadReports(){if(loaded)return;loaded=true;try{const rows=JSON.parse(storage()?.getItem(reportCacheKey)||'[]');if(Array.isArray(rows))for(const value of rows.slice(-40)){if(value?.report?.version==='qinglan-ai-v1'&&value.report.status==='complete'&&typeof value.purpose==='string'&&typeof value.question==='string')cached.set(cacheKey(value),value);}}catch{}}
function saveReports(){try{storage()?.setItem(reportCacheKey,JSON.stringify([...cached.values()]));}catch{}}
export function rememberAiReport(report:AiReport,purpose:string,question:string,context?:string){loadReports();const value={report,purpose,question,context},key=cacheKey(value);cached.delete(key);cached.set(key,value);while(cached.size>40)cached.delete(cached.keys().next().value!);saveReports();}
export function cachedAiReport(chart:Chart|string,purpose:string,question?:string,context?:string):AiReport|null{loadReports();const fingerprint=typeof chart==='string'?chart:chart.fingerprint;return [...cached.values()].reverse().find(x=>x.report.chartFingerprint===fingerprint&&x.purpose===purpose&&(question===undefined||x.question===question)&&(context===undefined||x.context===context))?.report||null;}
export function clearAiReportCache(){loaded=true;cached.clear();storage()?.removeItem(reportCacheKey);}
