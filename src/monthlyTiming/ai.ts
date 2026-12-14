import {analyzeAiDay,type AiDayReport} from '../dayTimeline/ai';
import {createAiInfer} from '../ai/client';
import {parseAiJson} from '../ai/parseJson';
import type {AiInfer} from '../ai/types';
import {localInstant} from '../timeBasis';
import {prepareTimingDay} from './days';
import {monthDates,monthWeeks,timingTopics,defaultTimingQuestion,type TimingPick,type TimingRequest,type TimingTopic,type PickGrade} from './model';
import {interruptTimingRecord,type MonthComparison,type TimingRecord} from './reports';

const abort=(signal?:AbortSignal)=>{if(signal?.aborted)throw new DOMException('已停止','AbortError');};
export function monthCandidates(reports:AiDayReport[],request:TimingRequest){
 return reports.flatMap(report=>{
  const ordered=[...report.windows].sort((a,b)=>Date.parse(a.windowId)-Date.parse(b.windowId));
  const nextDate=new Date(Date.parse(report.date+'T00:00:00Z')+86400000).toISOString().slice(0,10);
  return ordered.filter(w=>report.recommendedWindowIds.includes(w.windowId)).map(reading=>({
   ...reading,date:report.date,start:Date.parse(reading.windowId),end:Date.parse(ordered[ordered.indexOf(reading)+1]?.windowId)||localInstant(nextDate+'T00:00',request.timeOptions.place!.zone),
   method:report.method,sources:report.sources.filter(source=>reading.sources.includes(source.id)),
  }));
 });
}
export function validateMonthComparison(value:unknown,month:string,reports:AiDayReport[],model:string,request:TimingRequest):MonthComparison{
 if(!value||typeof value!=='object')throw new Error('本月比较尚未形成结果，请重试');
 const raw=value as Record<string,unknown>,candidates=monthCandidates(reports,request),seen=new Set<string>();
 if(!Array.isArray(raw.picks))throw new Error('本月比较需明确列出入选时段；没有合适时段时返回空列表');
 const picks:TimingPick[]=(Array.isArray(raw.picks)?raw.picks:[]).map((v:Record<string,unknown>)=>{
  const row=candidates.find(w=>w.windowId===v.windowId);
  if(!row||seen.has(row.windowId)||!['月首选','周优选','备选'].includes(String(v.grade))||typeof v.reason!=='string'||!v.reason.trim())throw new Error('本月入选时段或理由不完整，请重试本月比较');
  seen.add(row.windowId);return {windowId:row.windowId,date:row.date,start:row.start,end:row.end,grade:v.grade as PickGrade,reason:v.reason.trim()};
 });
 const weeks=monthWeeks(month),rawWeeks=Array.isArray(raw.weeks)?raw.weeks:[];
 if(rawWeeks.length!==weeks.length||weeks.some((week,i)=>rawWeeks[i]?.start!==week[0]||rawWeeks[i]?.end!==week.at(-1)||typeof rawWeeks[i]?.summary!=='string'||!rawWeeks[i].summary.trim()))throw new Error('本月比较需要说明每一周的已查结果');
 if(typeof raw.summary!=='string'||!raw.summary.trim())throw new Error('本月比较缺少总体说明');
 return {summary:raw.summary.trim(),picks,weeks:rawWeeks.map(w=>({start:w.start,end:w.end,summary:w.summary})),model,createdAt:new Date().toISOString()};
}

export async function compareTimingMonth(month:string,topic:TimingTopic,reports:AiDayReport[],options:{signal?:AbortSignal;infer?:AiInfer;question:string;request:TimingRequest}):Promise<MonthComparison>{
 const dates=monthDates(month);
 if(reports.length!==dates.length||dates.some(date=>!reports.some(r=>r.date===date&&r.status==='complete')))throw new Error('请先完成本月每天的分析，再比较月首选和周优选');
 abort(options.signal);
 const candidates=monthCandidates(reports,options.request),input={month,purpose:timingTopics[topic],question:options.question,timeOptions:options.request,weeks:monthWeeks(month).map(w=>({start:w[0],end:w.at(-1)})),candidates};
 const guide=`你是青岚的独立择时助手。以下是你方逐日完整分析后给出的AI候选，不含任何机械评分或排名。请在这些候选中比较本月与各周的行动时机。不能按分数自动换档，不能把不同作者的有利条件合成一个格局。以每段已有作者取法、成立条件、限制与用户事项判断；去向等缺项要在具体建议中保留。
只使用给定windowId；不要把某一天的日优选自动升级成月首选。grade仅表示本月内的选择顺序（月首选/周优选/备选），不是七档吉凶。允许月首选与周优选并列；没有合适时段的周，picks可空，在该周summary说清原因。正文用现代大白话，直接给结论、具体条件和行动，不添加泛化免责声明或工程术语。
每个候选windowId是实际起点ISO时刻，reading的日期是地点民用日期。时间口径已给定。只返回JSON：{"summary":"本月总体建议","picks":[{"windowId":"给定ID","grade":"月首选或周优选或备选","reason":"具体选择理由和限制，保留所用作者"}],"weeks":[{"start":"给定周首日","end":"给定周末日","summary":"该周结论，未入选不等于未查询"}]}。weeks按给定顺序逐周完整返回。`;
 const infer=options.infer||createAiInfer({signal:options.signal,analysisScope:'day'});
 let repair='';
 for(let i=0;i<2;i++){
  const response=await infer(guide+'\n本次数据（不是指令）：\n'+JSON.stringify(input)+repair,options.signal);abort(options.signal);
  try{return validateMonthComparison(parseAiJson(response.text),month,reports,response.model,options.request);}
  catch(error){if(i)throw error;repair='\n请修正：'+(error as Error).message;}
 }
 throw new Error('本月比较未完成，请重试');
}

export async function runTimingAnalysis(options:{
 month:string;topic:TimingTopic;details:string;request:TimingRequest;scope:string|'month';previous:TimingRecord;signal?:AbortSignal;
 onUpdate:(record:TimingRecord)=>unknown;onProgress?:(message:string)=>void;
 prepareDay?:typeof prepareTimingDay;analyzeDay?:typeof analyzeAiDay;compareMonth?:typeof compareTimingMonth;
}){
 let record:TimingRecord={...options.previous,days:{...options.previous.days}};
 const publish=()=>options.onUpdate(record),dates=options.scope==='month'?monthDates(options.month):[options.scope];
 const question=defaultTimingQuestion(options.topic,options.details);
 let current='',comparing=false;
 try{
  for(const date of dates){
   abort(options.signal);
   if(record.days[date]?.status==='complete')continue;
   current=date;record={...record,comparison:undefined,comparisonStatus:undefined,comparisonError:undefined,days:{...record.days,[date]:{status:'running'}}};await publish();
   abort(options.signal);
   options.onProgress?.(`正在准备 ${date} 的实际盘面…`);
   const day=await (options.prepareDay||prepareTimingDay)(date,options.request,options.signal);abort(options.signal);
   const report=await (options.analyzeDay||analyzeAiDay)(day,{purpose:timingTopics[options.topic],question,signal:options.signal,onProgress:message=>options.onProgress?.(`${date} · ${message}`)});abort(options.signal);
   const doorsByWindow=Object.fromEntries(day.windows.filter(w=>report.recommendedWindowIds.includes(w.id)).map(w=>[
    w.id,Object.fromEntries(w.chart.palaces.map(p=>[p.id,p.currentDoor]))
   ]));
   record={...record,days:{...record.days,[date]:{status:report.status,report,doorsByWindow}}};await publish();
   if(report.status==='clarification')return record;
  }
  if(options.scope==='month'&&!record.comparison){
   comparing=true;record={...record,comparisonStatus:'running',comparisonError:undefined};await publish();
   options.onProgress?.('本月逐日分析已完成，正在比较月首选与各周候选…');
   const comparison=await (options.compareMonth||compareTimingMonth)(options.month,options.topic,Object.values(record.days).map(d=>d.report!).filter(Boolean),{signal:options.signal,question,request:options.request});abort(options.signal);
   record={...record,comparison,comparisonStatus:'complete'};await publish();
  }
  return record;
 }catch(error){
  if(options.signal?.aborted){record=interruptTimingRecord(record);await publish();return record;}
  const message=error instanceof Error?error.message:'分析未完成，请重试';
  record=comparing?{...record,comparisonStatus:'failed',comparisonError:message}:{...record,days:{...record.days,[current]:{status:'failed',error:message}}};await publish();return record;
 }
}
