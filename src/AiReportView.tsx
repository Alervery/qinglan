import {useState} from 'react';
import type {Chart} from './domain';
import type {AiReport,AiFinding} from './ai/types';
import {AnalysisSourceSwitch,useAiAnalysis,useCurrentAiReport} from './AiAnalysisContext';
import {buildAiChartFacts} from './ai/facts';
import {formatTime} from './engine';
import {AiAnswerText} from './AiAnswerText';
import './aiReading.css';

export function aiTone(grade:string|null){return grade?.includes('吉')?'good':grade?.includes('凶')?'bad':'neutral';}
export function AiSources({report,ids,showMethod=false}:{report:AiReport;ids?:string[];showMethod?:boolean}){
 const sources=ids?.length?report.sources.filter(source=>ids.includes(source.id)):report.sources;
 if(!sources.length)return null;
 return <details className="ai-report-sources"><summary>查看资料出处</summary>{showMethod&&report.method&&<p>本次采用的取法：{report.method}</p>}{sources.map(source=><article key={source.id}><b>{source.title}</b><small>{source.author} · {source.location}</small><p>{source.excerpt}</p></article>)}</details>;
}
export function AiSummary({chart,report,onFocus}:{chart:Chart;report:AiReport;onFocus?:(id:number)=>void}){
 return <div className="ai-report-summary" data-testid="ai-report-summary" data-ai-report={report.id}>
  <div className="ai-report-heading"><span>AI · {report.purpose}</span><span className="ai-report-score" data-tone={aiTone(report.grade)}>{report.score===null?'待补充':`${report.score} 分`}{report.grade?` · ${report.grade}`:''}</span></div>
  <p className="ai-report-judgment">{report.judgment}</p><AiAnswerText text={report.summary}/>
  <p className="ai-report-best"><b>最佳方位（AI）：</b>{report.bestDirections.length?report.bestDirections.map((id,i)=>{const palace=chart.palaces.find(p=>p.id===id),reading=report.palaces.find(p=>p.palaceId===id);return <span key={id}>{i?'、':''}<button type="button" onClick={()=>onFocus?.(id)}>{palace?.direction} · {palace?.name}</button>{reading?.grade?` · ${reading.grade}`:''}</span>;}):'本次没有推荐方位'}</p>
  {report.actions.length>0&&<ul>{report.actions.map((action,i)=><li key={i}>{action}</li>)}</ul>}
  <AiSources report={report} showMethod/>
 </div>;
}
export function AiWaiting({chart}:{chart:Chart}){
 const {report,request}=useAiAnalysis();return <p className="ai-waiting" role="status">{request.busy?`AI正在解读中…${request.progress?' '+request.progress:''}`:request.error?request.error:report&&report.chartFingerprint!==chart.fingerprint?`上一份 AI 解读基于 ${formatTime(report.chartTime)}。当前盘尚未完成 AI 解读，旧光效已收起。`:'当前盘尚未完成 AI 解读。可在下方实时解读中点击“解读当前盘”，或向青岚提问。'}</p>;
}
function FindingList({items,report,chart,onFocus}:{items:AiFinding[];report:AiReport;chart:Chart;onFocus:(id:number)=>void}){
 return items.length?<ul className="ai-finding-list">{items.map((item,i)=><li key={item.name+'-'+item.palaceId+'-'+i}><b>{item.name}</b>{item.palaceId!==null&&<button type="button" onClick={()=>onFocus(item.palaceId!)}> · {chart.palaces.find(p=>p.id===item.palaceId)?.name}</button>}<p>{item.interpretation}</p><details><summary>成立条件与资料</summary>{item.conditions.map((condition,n)=><p key={n}>{condition}</p>)}<AiSources report={report} ids={item.sources}/></details></li>)}</ul>:<p className="ai-waiting">这份 AI 报告没有列出此类项目。</p>;
}
export function AiEventCollection({chart,mobile,onFocus,base=false}:{chart:Chart;mobile:boolean;base?:boolean;onFocus:(id:number)=>void}){
 const report=useCurrentAiReport(chart),[tab,setTab]=useState('analysis'),[open,setOpen]=useState(!mobile);
 const tabs=[['analysis','分析与建议'],['pattern','格局'],['marker','标识'],['member','星门神'],['all','全部']];
 return <section className="chart-event-collection ai-event-collection" data-testid="chart-event-collection" data-collection-tab={tab} data-analysis-source="ai" data-chart-fingerprint={chart.fingerprint} data-expanded={open}>
  <header className="event-collection-header"><div className="event-collection-tabs" role="group" aria-label="格局内容">{tabs.map(([key,label])=><button type="button" key={key} aria-pressed={tab===key} onClick={()=>{setTab(key);setOpen(true);}}>{label}</button>)}</div><div className="event-collection-header-actions"><span className="ai-source-label">AI</span><AnalysisSourceSwitch compact/><button type="button" aria-label={open?'收起AI结果':'展开AI结果'} aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{open?'⌃':'⌄'}</button></div></header>
  {open&&<div className="ai-event-body">{base?<p className="ai-waiting">本位底图用于固定位置对照。切换到实时盘或变化演示后，再查看实际盘面解读。</p>:!report?<AiWaiting chart={chart}/>:<>
   {(tab==='analysis'||tab==='all')&&<AiSummary chart={chart} report={report} onFocus={onFocus}/>}
   {(tab==='pattern'||tab==='all')&&<FindingList items={report.patterns} report={report} chart={chart} onFocus={onFocus}/>}
   {(tab==='marker'||tab==='all')&&<FindingList items={report.markers} report={report} chart={chart} onFocus={onFocus}/>}
   {(tab==='member'||tab==='all')&&<ul className="ai-finding-list">{(['focus','favorable','unfavorable'] as const).flatMap(kind=>report.highlights[kind].map((item,i)=><li key={kind+i}><button type="button" onClick={()=>onFocus(item.palaceId)}>{item.name} · {chart.palaces.find(p=>p.id===item.palaceId)?.name}</button><small>{kind==='focus'?'重点（AI）':kind==='favorable'?'有利（AI）':'限制（AI）'}</small><p>{item.reason}</p></li>))}</ul>}
  </>}</div>}
 </section>;
}
export function AiPalaceReading({chart,palaceId}:{chart:Chart;palaceId:number}){
 const report=useCurrentAiReport(chart),reading=report?.palaces.find(p=>p.palaceId===palaceId);
 const facts=buildAiChartFacts(chart,report?.display).palaces.find(p=>p.id===palaceId);
 return <div className="palace-reading ai-palace-reading" data-analysis-source="ai"><div className="palace-score-line"><span><b data-tone={aiTone(reading?.grade??null)}>{reading?.grade||'待解读'}</b> · AI</span>{reading&&<strong>{reading.score===null?'待补充':reading.score+' 分'}</strong>}</div>
  {facts&&<dl className="palace-dimensions">{facts.dimensions.map(field=><div key={field.name}><dt>{field.name}</dt><dd>{field.value}</dd></div>)}</dl>}
  {reading?<><b>{reading.judgment}</b><p>{reading.analysis}</p><AiSources report={report!} ids={reading.sources}/></>:<AiWaiting chart={chart}/>}
 </div>;
}
