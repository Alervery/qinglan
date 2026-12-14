import {AiAnswerText} from './AiAnswerText';
import {useEffect,useMemo,useRef,useState} from 'react';
import type {Chart} from './domain';
import {useTimeSettings} from './TimeSettings';
import {zoneWall,validPlace,type TimeOptions} from './timeBasis';
import {useScoringSystem,useQfdkPurpose,scoringSystems} from './scoring/systemPreference';
import {useLocalPurpose,useLocalPurposeDetail} from './scoring/purposePreference';
import {effectivePurpose} from './scoring/purposes.mjs';
import type {ActionRole} from './scoring/chartFacts';
import {useAiAnalysis} from './AiAnalysisContext';
import {useDayTimeline} from './dayTimeline/useDayTimeline';
import {type DayRequest} from './dayTimeline/model';
import {aiWindowReading,analyzeAiDay,clearAiDayCache,normalizeAiDayDisplay,type AiDayReport} from './dayTimeline/ai';
import {cloudEdition} from './cloud/client';
import {prepareTimingDay} from './monthlyTiming/days';
import type {TimelinePreview,TimelineWindow} from './cloud/compute';
import {palaces} from './knowledge';
import type {AiDisplayOptions} from './ai/types';
import './DayTimeline.css';
import {DayAnalysisDrawer} from './DayAnalysisDrawer';
import {DayDateRange} from './DayDateRange';
import {inclusiveRangeDays,supportsTimelineDate,rangeMinDate,rangeMaxDate} from './dayTimeline/dateRange';

export interface DayTimelineProps {
 chart:Chart;mode?:'live'|'preview'|'fixed'|'base'|'teach'|'demo';actor?:ActionRole;timeOptions?:TimeOptions;display?:AiDisplayOptions;
 onSelectTime:(ms:number,options:TimeOptions)=>void;onReturnLive?:()=>void;
 placement?:'rail'|'strip';
 onAnalysis?:(value:{mechanical:TimelinePreview;ai:AiDayReport[]})=>void;
}
export function DayTimeline({chart,mode='live',actor='client',timeOptions:provided,display,onSelectTime,onReturnLive,onAnalysis,placement='rail'}:DayTimelineProps){
 const {settings,profile}=useTimeSettings(),system=useScoringSystem(),qfdkPurpose=useQfdkPurpose(),[purpose]=useLocalPurpose(),[variant]=useLocalPurposeDetail(purpose),analysis=useAiAnalysis();
 const scene=provided?.scene||chart.timeBasis?.scene||settings.scene;
 const zone=provided?.place?.zone||chart.timeBasis?.place?.zone||(scene==='birth'?profile.birthPlace?.zone:settings.questionPlace?.zone)||'Asia/Shanghai',chartDate=zoneWall(Date.parse(chart.inputTime),zone).slice(0,10);
 const inRange=supportsTimelineDate(chartDate),initialDate=inRange?chartDate:chartDate<rangeMinDate?rangeMinDate:rangeMaxDate;
 const [date,setDate]=useState(initialDate),[endDate,setEndDate]=useState(initialDate),[open,setOpen]=useState(false),[question,setQuestion]=useState('');
 const days=inclusiveRangeDays(date,endDate);
 const selectDates=(start:string,end:string)=>{setDate(start);setEndDate(end);};
 const [aiReports,setAiReports]=useState<AiDayReport[]>([]),[aiBusy,setAiBusy]=useState(false),[aiError,setAiError]=useState(''),[progress,setProgress]=useState('');
 const timelineAnchor=useRef<HTMLElement>(null);
 const controller=useRef<AbortController|null>(null),serial=useRef(0);
 useEffect(()=>{if(inRange&&(chartDate<date||chartDate>endDate))selectDates(chartDate,chartDate);},[chartDate]);
 const timeOptions=useMemo<TimeOptions>(()=>{const basis=provided||chart.timeBasis;return basis?{solar:basis.solar,place:basis.place,scene:basis.scene,reference:basis.reference}:{solar:scene==='birth'?settings.birthSolar:settings.questionSolar,place:scene==='birth'?profile.birthPlace:settings.questionPlace,scene,reference:settings.reference};},[JSON.stringify(provided),JSON.stringify(chart.timeBasis),scene,settings.birthSolar,settings.questionSolar,profile.birthPlace,settings.questionPlace,settings.reference]);
 const unavailable=!inRange||mode==='base'||mode==='teach'||scene==='birth';
 const request=useMemo<DayRequest|null>(()=>unavailable||!validPlace(timeOptions.place)?null:{date,days,timeOptions,dayPolicy:chart.dayPolicy==='00'?'00':'23',purpose,variant,actor,system,qfdkPurpose},[date,days,JSON.stringify(timeOptions),chart.dayPolicy,purpose,variant,actor,system,qfdkPurpose,unavailable]);
 const state=useDayTimeline(request),data=state.data;
 const cancelAi=()=>{serial.current++;controller.current?.abort();controller.current=null;setAiBusy(false);setProgress('');};
 const normalizedDisplay=normalizeAiDayDisplay(display);
 const contextKey=JSON.stringify([state.key,question,normalizedDisplay]);
 useEffect(()=>{cancelAi();setAiReports([]);setAiError('');},[contextKey]);
 useEffect(()=>{if(analysis.source==='local')cancelAi();},[analysis.source]);
 useEffect(()=>{const changed=()=>{cancelAi();clearAiDayCache();setAiReports([]);setAiError('');};window.addEventListener('qinglan-ai-model-settings',changed);window.addEventListener('qinglan-ai-thinking-settings',changed);return()=>{window.removeEventListener('qinglan-ai-model-settings',changed);window.removeEventListener('qinglan-ai-thinking-settings',changed);};},[]);
 useEffect(()=>()=>{serial.current++;controller.current?.abort();},[]);
 const currentDay=data?.days.find(d=>d.date===chartDate)||data?.days.find(d=>d.date===date),currentMs=Date.parse(chart.inputTime),selected=currentDay?.windows.find(w=>currentMs>=w.start&&currentMs<w.end);
 const aiDay=aiReports.find(r=>r.date===(currentDay?.date||date))||null,isAi=analysis.source==='ai';
 const goal=effectivePurpose(purpose,variant).name;
 const select=(window:TimelineWindow)=>onSelectTime(window.start,timeOptions);
 const stepTarget=(delta:-1|1)=>{
  const windows=currentDay?.windows;if(!windows?.length)return null;
  const index=selected?windows.findIndex(w=>w.id===selected.id):-1,next=windows[(index<0?(delta>0?-1:windows.length):index)+delta];
  const target=next?.start??(delta<0?windows[0].start-1:windows.at(-1)!.end);
  return supportsTimelineDate(zoneWall(target,zone).slice(0,10))?target:null;
 };
 const previous=stepTarget(-1),following=stepTarget(1);
 const runAi=async()=>{
  if(!data||aiBusy)return;cancelAi();analysis.clear();const token=++serial.current,abort=new AbortController();controller.current=abort;setAiBusy(true);setAiError('');
  try{
   const args={purpose:goal,question:question.trim()||goal+'：比较这一天各时段，给出适合推进的时机与限制。',display:normalizedDisplay,signal:abort.signal,onProgress:setProgress};
   const reports:AiDayReport[]=[];
   for(const day of data.days){
    const full=await prepareTimingDay(day.date,data.request,abort.signal);
    reports.push(await analyzeAiDay(full,args));
   }
   if(token!==serial.current)return;setAiReports(reports);analysis.clear();analysis.setSource('ai');onAnalysis?.({mechanical:data,ai:reports});
  }
  catch(error){if(token===serial.current&&!(error instanceof DOMException&&error.name==='AbortError'))setAiError(error instanceof Error?error.message:'日分析未完成，请重试');}
  finally{if(token===serial.current){setAiBusy(false);setProgress('');controller.current=null;}}
 };
 const featured=(window:TimelineWindow)=>isAi?!!aiDay?.recommendedWindowIds.includes(window.id):window.featured;
 return <aside ref={timelineAnchor} className="day-timeline" data-placement={placement} data-canvas-control aria-label="当日时辰时间轴" onPointerDown={event=>event.stopPropagation()}>
  <div className="day-axis"><button type="button" className="day-axis-cap" aria-label="查看日期与日分析" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>日</button>
   <button type="button" className="day-axis-step" aria-label="预览上一时辰" disabled={previous===null} onClick={()=>previous!==null&&onSelectTime(previous,timeOptions)}>⌃</button>
   <ol aria-label={(currentDay?.date||date)+'的实际时段'}>{currentDay?.windows.map(window=>{const ai=aiWindowReading(aiDay,window),label=isAi?(ai?.grade||'待AI分析'):window.grade;return <li key={window.id}><button type="button" aria-current={selected?.id===window.id?'time':undefined} data-featured={featured(window)?'true':undefined} data-source={isAi?'ai':'local'} className="day-axis-hour" title={`${window.hour}时 · ${window.clockLabel}\n${isAi?'AI':'机械'} · ${label}${isAi?ai?.judgment?' · '+ai.judgment:'':' · '+window.bestPalaces.map(id=>palaces.find(p=>p.id===id)?.direction).join('、')}`} aria-label={`${window.clockLabel} ${window.hour}时${featured(window)?' 优选':''}`} onClick={()=>select(window)}><span>{window.hour[1]}</span>{featured(window)&&<i aria-label={isAi?'AI优选':'机械优选'}>✧</i>}</button></li>;})}</ol>
   {state.busy&&<span className="day-axis-wait" aria-label="正在准备当日时辰">·</span>}
   <button type="button" className="day-axis-step" aria-label="预览下一时辰" disabled={following===null} onClick={()=>following!==null&&onSelectTime(following,timeOptions)}>⌄</button>
   <button type="button" className="day-axis-now" aria-label="回到现在" disabled={!onReturnLive} onClick={onReturnLive}>今</button>
  </div>
  {open&&<DayAnalysisDrawer anchor={timelineAnchor} inline={placement==='strip'}><header><div><small>一日观时</small><h3>把合适的时段，先看清。</h3></div><button type="button" aria-label="关闭日分析" onClick={()=>setOpen(false)}>×</button></header>
   <div className="day-analysis-scroll" tabIndex={0} aria-label="日分析正文">
   {inRange&&<DayDateRange start={date} end={endDate} onChange={selectDates}/>}
   <div className="day-analysis-options"><button type="button" onClick={()=>{const today=zoneWall(Date.now(),zone).slice(0,10);selectDates(today,today);onReturnLive?.();}}>今天</button><div role="group" aria-label="日分析来源"><button type="button" aria-pressed={!isAi} onClick={()=>analysis.setSource('local')}>机械</button><button type="button" aria-pressed={isAi} onClick={()=>analysis.setSource('ai')}>AI</button></div></div>
   <p className="day-analysis-purpose">{goal} · {isAi?'AI独立判断':scoringSystems.find(s=>s.id===system)?.name}{system==='qfdk'&&!isAi?' · '+qfdkPurpose:''}<span>{timeOptions.solar?'真太阳时':'北京时间'} · {timeOptions.place?.name||'地点待选'}</span></p>
   {!inRange&&<p role="status">原盘保留。时间轴支持 {rangeMinDate} 至 {rangeMaxDate}，可回到今天继续。</p>}{inRange&&unavailable&&<p role="status">请切换到真实时间的问事盘，再查看行动时段。</p>}{!unavailable&&!validPlace(timeOptions.place)&&<p role="status">先确认本次起局地点，才能准备当天时辰。</p>}
   {state.busy&&<p role="status">{cloudEdition?'正在从云端读取当日时段…':'正在本机准备当日盘面…'}</p>}{state.error&&<p role="alert">{state.error}</p>}
   {isAi&&<div className="day-ai-question"><textarea aria-label="日分析事项" placeholder="这天准备做什么？也可以补充目标、地点和行动阶段。" value={question} onChange={event=>setQuestion(event.target.value)}/><button type="button" disabled={!data||aiBusy} onClick={()=>void runAi()}>{aiBusy?'正在比较…':days>1?`AI分析这${days}天`:'AI分析这一天'}</button>{aiBusy&&<button type="button" onClick={cancelAi}>停止</button>}<small>点击分析才调用模型；查看时辰不重复请求。</small>{progress&&<p role="status">{progress}</p>}{aiError&&<p role="alert">{aiError}</p>}</div>}
   {data?.days.map(day=>{const report=aiReports.find(r=>r.date===day.date),recommendations=isAi?report?.recommendedWindowIds||[]:day.featuredIds;return <div className="day-analysis-date" key={day.date}><h4>{day.date}<span>{day.windows.length}段实际盘面</span></h4>{isAi&&!report?<p>当天盘面已备好。点击上方按钮，让AI独立比较。</p>:<>{report&&<div className="day-ai-overview"><b>{report.score===null?'待补资料':report.score+'分'}{report.grade?' · '+report.grade:''} · {report.judgment}</b><AiAnswerText text={report.summary}/>{report.clarificationQuestions.map(q=><p key={q}>{q}</p>)}</div>}{!recommendations.length&&<p>本日没有给出优先时段，可先处理条件，再考虑其他日期。</p>}<ol>{day.windows.filter(window=>recommendations.includes(window.id)).map(window=>{const reading=report?.windows.find(w=>w.windowId===window.id);return <li key={window.id}><button type="button" onClick={()=>{select(window);}}><span className="day-choice-mark">✧</span><span><strong>{window.clockLabel} <em>{window.hour}时</em></strong><small>{isAi?reading?.grade:window.grade}{isAi?reading?.judgment?' · '+reading.judgment:'':' · '+window.bestPalaces.map(id=>palaces.find(p=>p.id===id)?.direction).join('、')}</small></span><span>看盘 ›</span></button>{reading?.analysis&&<p>{reading.analysis}</p>}</li>;})}</ol>{report&&<details><summary>逐时详解与出处</summary>{report.windows.map(reading=>{const window=day.windows.find(w=>w.id===reading.windowId)!;return <article key={reading.windowId}><b>{window.clockLabel} · {window.hour} · {reading.score===null?'待补资料':reading.score+'分'}{reading.grade?' · '+reading.grade:''}</b><p>{reading.judgment}。{reading.analysis}</p></article>;})}<p>{report.method}</p>{report.sources.map(source=><article key={source.id}><b>{source.title} · {source.author}</b><small>{source.location}</small><p>{source.excerpt}</p></article>)}</details>}</>}</div>;})}
   <details className="day-analysis-help"><summary>如何读这条时间轴</summary><p>每个落点对应一段实际盘面。遇交节、换日或真太阳时调整时，同一时辰会分段显示；时间标签按所选地点的日常钟表时间显示。</p><p>本地分析沿用当前评分体系的整日排序和最佳方位，标出前三个时段，第三名并列的一并显示。AI 优选与分数评价由 AI 独立给出。</p><p>点击时段可预览该盘，“今”返回当前时间。调整日期、地点或事项后会重新计算。</p></details>
   </div>
  </DayAnalysisDrawer>}
 </aside>;
}
