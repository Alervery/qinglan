import {createPortal} from 'react-dom';
import {thinkingPolicy} from './ai/thinkingPolicy.mjs';
import {loadThinking,saveThinking} from './ai/thinkingPreference';
import {useCallback,useEffect,useRef,useState,type ReactNode} from 'react';
import type {Chart} from './domain';
import type {IntentReading} from './intent';
import type {ActionRole} from './scoring/chartFacts';
import type {ScoreReport} from './scoring/runtime';
import {ScorePanel} from './scoring/ScorePanel';
import {purposeProfiles,effectivePurpose,type PurposeId,type PurposeVariant} from './scoring/purposes.mjs';
import {readLocalPurpose,readLocalDetail,useLocalPurpose,useLocalPurposeDetail} from './scoring/purposePreference';
import {PurposePicker} from './scoring/PurposePicker';
import {useTimeSettings} from './TimeSettings';
import {birthAiContext} from './birthReference';
import {basisOptions,type TimeOptions} from './timeBasis';
import {formatTime} from './engine';
import {runAiReading,aiReadingCacheContext} from './ai/runtime';
import {loadAiConversation,saveAiConversation,clearAiConversation,cachedAiReport} from './ai/storage';
import {getAiModelStatus} from './ai/client';
import type {AiMessage,AiReport,AiDisplayOptions,AiThinking,AiStreamEvent} from './ai/types';
import {useAiAnalysis} from './AiAnalysisContext';
import {AiSources} from './AiReportView';
import {AiAnswerText} from './AiAnswerText';
import {NativeModelSettings} from './mobile';
import './inquiry.css';
import './aiReading.css';
import './mobileChat.css';
import {CloudSuggestionButton} from './cloud/CloudSuggestions';
import {reportStreamPreview} from './ai/streamPreview';

function assistantText(content:string){try{const value=JSON.parse(content),r=value.report||value;return [r.judgment,r.summary,...(r.clarificationQuestions||[]),...(r.actions||[])].filter(Boolean).join('\n\n');}catch{return content;}}
const savedPurpose=()=>{try{const value=JSON.parse(localStorage.getItem('qinglan-ai-purpose-v1')||'null');if(value&&purposeProfiles.some(p=>p.id===value.purpose))return value as {purpose:PurposeId;variant:PurposeVariant};}catch{}return {purpose:readLocalPurpose(),variant:readLocalDetail()};};

export function CompassAppDock({chart,actionRole,onActionRole,onReading,onReplay,onLocalAnalysis,liveMode=true,locations,display,base=false,mobile=false,upright=false,mobileOpen=false,onMobileOpen,analysisContent}:{chart:Chart;actionRole:ActionRole;onActionRole:(v:ActionRole)=>void;onReading:(r:IntentReading|null)=>void;onReplay:(ms:number,options?:TimeOptions,original?:Chart)=>void;onLocalAnalysis?:(r:ScoreReport|'current'|null)=>void;liveMode?:boolean;locations?:unknown;display?:AiDisplayOptions;base?:boolean;mobile?:boolean;upright?:boolean;mobileOpen?:boolean;onMobileOpen?:(open:boolean)=>void;analysisContent?:ReactNode}){
 const {birth}=useTimeSettings(),analysis=useAiAnalysis();
 const [initialConversation]=useState(loadAiConversation),[initialPurpose]=useState(savedPurpose);
 const [purpose,setPurpose]=useState<PurposeId>(initialPurpose.purpose),[variant,setVariant]=useState<PurposeVariant>(initialPurpose.variant);
 const [localPurpose]=useLocalPurpose();
 const [localVariant]=useLocalPurposeDetail(localPurpose);
 const changeAiPurpose=(next:PurposeId,detail:PurposeVariant)=>{setPurpose(next);setVariant(detail);};
 const [kind,setKind]=useState<'live'|'chat'>(initialConversation.messages.length?'chat':'live'),[auto,setAuto]=useState(!mobile);
 const [messages,setMessages]=useState<AiMessage[]>(initialConversation.messages),[chatChart,setChatChart]=useState<Chart|null>(initialConversation.chart||null);
 const [chatReport,setChatReport]=useState<AiReport|null>(initialConversation.report);
 const inputKey=JSON.stringify([birth.key,locations,display]),chatInputKey=useRef(inputKey);
 const [mobileTools,setMobileTools]=useState(false);
 const [mobileVisited,setMobileVisited]=useState(mobileOpen);
 useEffect(()=>{if(mobileOpen)setMobileVisited(true);},[mobileOpen]);
 useEffect(()=>{if(upright)setKind('chat');},[upright]);
 const [thinking,setThinking]=useState<AiThinking>('medium');
 const [reasoning,setReasoning]=useState(''),[streamText,setStreamText]=useState(''),[pendingQuestion,setPendingQuestion]=useState('');
 const [draft,setDraft]=useState(''),[busy,setBusy]=useState(false),[progress,setProgress]=useState(''),[error,setError]=useState(''),[model,setModel]=useState('');
 const thinkingChoices=thinkingPolicy(model).values;
 useEffect(()=>{setThinking(loadThinking(model)||'medium');},[model]);
 const abort=useRef<AbortController|null>(null),serial=useRef(0),latest=useRef(chart),thread=useRef<HTMLDivElement>(null);
 latest.current=chart;
 const receiveLocalReport=useCallback((report:ScoreReport|'current'|null)=>onLocalAnalysis?.(report),[onLocalAnalysis]);
 useEffect(()=>onReading(null),[onReading]);
 useEffect(()=>{let alive=true;getAiModelStatus().then(value=>{if(alive)setModel(value.model||'待配置模型');}).catch(()=>{if(alive)setModel('待配置模型');});return()=>{alive=false;};},[]);
 useEffect(()=>{try{localStorage.setItem('qinglan-ai-purpose-v1',JSON.stringify({purpose,variant}));}catch{}},[purpose,variant]);
 useEffect(()=>{const saved=initialConversation;if(saved.report&&saved.chart&&saved.report.status==='complete')analysis.publish(saved.report,saved.chart);},[analysis.publish]);
 useEffect(()=>()=>abort.current?.abort(),[]);
 useEffect(()=>{thread.current?.scrollTo({top:thread.current.scrollHeight,behavior:'instant'});},[messages,progress,streamText]);
 const stop=useCallback(()=>{serial.current++;abort.current?.abort();setBusy(false);setProgress('');},[]);
 const selectionKey=JSON.stringify([kind,kind==='live'?chart.fingerprint:null,purpose,variant,base]);
 useEffect(()=>{stop();if(kind==='live')analysis.clear();},[selectionKey,stop,analysis.clear]);
 const run=useCallback(async(question:string,target:Chart,mode:'live'|'chat',force=false)=>{
  if(base&&(mode==='live'||!chatChart)){setError('本位底图用于位置对照，请先切换实时盘，或继续之前已绑定的问事盘。');return;}
  abort.current?.abort();const controller=new AbortController(),id=++serial.current;abort.current=controller;
  analysis.clear();setReasoning('');setStreamText('');setPendingQuestion(mode==='chat'?question:'');setBusy(true);setError('');setProgress('正在读取盘面和有关资料…');
  const purposeName=effectivePurpose(purpose,variant).name;
  let partial='',thought='',lastPaint=0;
  const onStream=(event:AiStreamEvent)=>{if(id!==serial.current||controller.signal.aborted)return;
   if(event.type==='start'){partial='';setStreamText('');return;}
   if(event.type==='text')partial+=event.text||'';else thought+=event.text||'';
   if(performance.now()-lastPaint>60){lastPaint=performance.now();setReasoning(thought);setStreamText(reportStreamPreview(partial));}
  };
  try{
   const result=await runAiReading({chart:target,question,purpose:purposeName,mode,history:mode==='chat'?messages:[],birthReference:birthAiContext(birth),locations,display,force,signal:controller.signal,thinking,onStream,onProgress:text=>{if(id===serial.current)setProgress(text);},getChart:async request=>(await import('./chartMethods')).generateMethodChart({kind:request.family,author:request.author||(/余|\bA\b/i.test(request.method||'')?'A':'B'),instant:request.time?Date.parse(request.time):Date.parse(target.inputTime),dayPolicy:target.dayPolicy as '23'|'00',timeOptions:basisOptions(target.timeBasis)})});
   if(id!==serial.current||controller.signal.aborted)return;
   setReasoning(thought);setStreamText('');setPendingQuestion('');
   if(thought&&result.messages.length)result.messages[result.messages.length-1].reasoning=thought;
   if(mode==='chat'){setReasoning('');chatInputKey.current=inputKey;setMessages(result.messages);setChatChart(target);setChatReport(result.report);saveAiConversation({messages:result.messages,chart:target,report:result.report});}
   if(result.report.status==='complete'&&(mode==='chat'||latest.current.fingerprint===target.fingerprint))analysis.publish(result.report,target);else if(result.report.status==='clarification')analysis.clear();
   if(result.report.status==='clarification'&&mode==='live'){setChatReport(result.report);setChatChart(target);setMessages(result.messages);setKind('chat');setAuto(false);saveAiConversation({messages:result.messages,chart:target,report:result.report});}
   setModel(result.model);
  }catch(e){if(id===serial.current&&!controller.signal.aborted)setError(e instanceof Error?e.message:'AI 暂时没有完成解读，请重试。');}
  finally{if(id===serial.current){setBusy(false);setProgress('');}}
 },[purpose,variant,messages,birth,locations,display,base,chatChart,analysis.publish,thinking]);
 const previousInput=useRef(inputKey);
 useEffect(()=>{if(previousInput.current===inputKey)return;previousInput.current=inputKey;stop();analysis.clear();},[inputKey,kind,stop,analysis.clear]);
 useEffect(()=>{const refresh=()=>{stop();analysis.clear();chatInputKey.current='';getAiModelStatus().then(value=>setModel(value.model||'待配置模型')).catch(()=>setModel('待配置模型'));};window.addEventListener('qinglan-ai-model-settings',refresh);return()=>window.removeEventListener('qinglan-ai-model-settings',refresh);},[stop,analysis.clear]);
 const liveQuestion=`请根据当前盘面和知识库，分析现在主动进行“${effectivePurpose(purpose,variant).name}”的条件。给出分析与建议、最佳方位、重点、格局、标识和各方位评分。`;
 const runRef=useRef(run);runRef.current=run;
 useEffect(()=>analysis.setRequest({busy,progress,error}),[busy,progress,error,analysis.setRequest]);
 useEffect(()=>{const read=(event:Event)=>{if(mobile&&!auto&&(event as CustomEvent).detail?.automatic)return;if(!busy)void runRef.current(liveQuestion,latest.current,'live');};window.addEventListener('qinglan-ai-read-current',read);return()=>window.removeEventListener('qinglan-ai-read-current',read);},[busy,liveQuestion,mobile,auto]);
 useEffect(()=>{
  if(analysis.source!=='ai')return;
  if(kind==='chat'&&chatReport?.status==='complete'&&chatReport.chartFingerprint===chart.fingerprint)return;
  const cached=cachedAiReport(chart,effectivePurpose(purpose,variant).name,liveQuestion,aiReadingCacheContext({birthReference:birthAiContext(birth),locations,display,thinking}));
  if(cached){analysis.publish(cached,chart);return;}
  if(kind!=='live')return;
  analysis.clear();
  if(!auto||!liveMode)return;
  const timer=setTimeout(()=>void runRef.current(liveQuestion,chart,'live'),250);return()=>clearTimeout(timer);
 },[chart.fingerprint,purpose,variant,auto,kind,analysis.source,analysis.publish,liveMode,inputKey,model,thinking]);
 const sessionOptions=(<div className="ai-session-options"><label>思考<select aria-label="思考档位" value={thinkingChoices.length?thinking:''} disabled={busy||!thinkingChoices.length} onChange={e=>{const value=e.target.value as AiThinking;setThinking(value);saveThinking(model,value);}}>{thinkingChoices.length?thinkingChoices.map(value=><option key={value} value={value}>{{none:'关闭',low:'轻量',medium:'标准',high:'深入',xhigh:'更深入',max:'最高'}[value]} · {value}</option>):<option value="">服务默认</option>}</select></label>{!thinkingChoices.length&&<small>当前模型沿用服务默认档位</small>}<NativeModelSettings/></div>);

 const streamingPanel=(busy||reasoning||streamText)?<div className="ai-stream" aria-busy={busy}>{reasoning&&<details className="ai-thinking"><summary><span>{busy?'正在思考':'思考完成'}</span><small>{reasoning.trim().split('\n').filter(Boolean).at(-1)}</small></summary><div>{reasoning}</div></details>}{streamText&&<div className="ai-stream-answer"><AiAnswerText text={streamText}/></div>}{busy&&<div className="ai-stream-progress" role="status">{progress}</div>}</div>:null;
 const submit=()=>{const text=draft.trim();if(!text||busy)return;setDraft('');void run(text,chatChart||chart,'chat');};
 const mobileStrip=(<div className="mobile-inquiry-strip" data-canvas-control><div className="mobile-purpose-fields" role="group" aria-label="本次用事目的"><PurposePicker purpose={analysis.source==='ai'?purpose:localPurpose} variant={analysis.source==='ai'?variant:localVariant} label="底栏分析事项" detailLabel="底栏具体做什么" scope={analysis.source==='ai'?'ai':'local'} onChange={analysis.source==='ai'?changeAiPurpose:undefined}/></div><button type="button" aria-expanded={mobileOpen&&analysis.source==='local'} onClick={()=>{analysis.setSource('local');onMobileOpen?.(true);}}>分析</button><button type="button" className="mobile-ask-button" aria-expanded={mobileOpen&&analysis.source==='ai'} onClick={()=>{analysis.setSource('ai');setKind('chat');onMobileOpen?.(true);}}>问青岚{busy?'…':' ↗'}</button><CloudSuggestionButton/></div>);
 const newConversation=()=>{stop();setMessages([]);setChatChart(null);setChatReport(null);setReasoning('');setStreamText('');setPendingQuestion('');clearAiConversation();setMobileTools(false);};
 if(mobile&&!mobileOpen&&!mobileVisited)return <div className="app-chat-dock inquiry-dock" data-inquiry-mode={analysis.source} data-mobile-compact="true" data-mobile-open="false">{mobileStrip}</div>;
 if(mobile&&analysis.source==='ai'){const sheet=<div className="app-chat-dock inquiry-dock mobile-chat-sheet" data-chat-theme={upright?'upright':'flat'} data-inquiry-mode="ai" data-mobile-compact="true" data-mobile-open={mobileOpen}>
  {mobileStrip}
  <section className="inquiry-content" role="dialog" aria-label="青岚问事" aria-modal="false">
   <header className="mobile-chat-header"><div><b>青岚</b><small>{kind==='live'?'当前盘解读':'聊聊眼前的事'}</small></div><button type="button" aria-label="问事功能与设置" aria-expanded={mobileTools} onClick={()=>setMobileTools(v=>!v)}>＋</button><button type="button" aria-label="收起问事面板" onClick={()=>{setMobileTools(false);onMobileOpen?.(false);}}>×</button></header>
   {mobileTools&&<div className="mobile-chat-tools" aria-label="问事功能与设置">
    <div className="ai-chat-modes"><button type="button" aria-pressed={kind==='chat'} onClick={()=>setKind('chat')}>互动问答</button><button type="button" aria-pressed={kind==='live'} onClick={()=>setKind('live')}>实时解读</button><button type="button" onClick={newConversation}>新对话</button><button type="button" onClick={()=>{setMobileTools(false);if(upright)onMobileOpen?.(false);analysis.setSource('local');}}>切回本地分析</button></div>
    <PurposePicker purpose={purpose} variant={variant} label="AI问答目的" detailLabel="AI问答具体目的" scope="ai" onChange={changeAiPurpose}/>
    {sessionOptions}
    {liveMode&&<label className="mobile-chat-auto"><input type="checkbox" checked={auto} onChange={e=>{setAuto(e.target.checked);if(!e.target.checked)stop();}}/>随实际换盘自动更新</label>}
    {kind==='chat'&&<details className="mobile-chat-analysis"><summary>查看盘面分析</summary>{analysisContent}</details>}
   </div>}
   <div className="mobile-chat-body" ref={thread}>
    {kind==='chat'?<>
     {chatChart&&chatChart.fingerprint!==chart.fingerprint&&<div className="ai-chat-snapshot">继续讨论 {formatTime(chatChart.inputTime)} 的盘面。<button type="button" onClick={()=>{stop();setChatChart(chart);setMessages(previous=>[...previous,{role:'user',content:`从这一步改用 ${formatTime(chart.inputTime)} 的当前盘，保留之前已确认的实际情况。`}]);}}>改用当前盘</button><button type="button" onClick={()=>onReplay(Date.parse(chatChart.inputTime),basisOptions(chatChart.timeBasis),chatChart)}>查看原盘</button></div>}
     {messages.map((message,i)=><div key={i} className="ai-chat-message" data-role={message.role}>{message.reasoning&&<details className="ai-thinking"><summary><span>思考过程</span></summary><div>{message.reasoning}</div></details>}{message.role==='assistant'?<AiAnswerText text={assistantText(message.content)}/>:message.content}</div>)}
     {!messages.length&&!busy&&!streamText&&<div className="mobile-chat-welcome"><span>青岚 · 问事</span><h3>有什么想聊的？</h3><p>把想做的事和眼前的情况告诉我。</p><button type="button" onClick={()=>setDraft('我准备主动联系客户谈合作，现在应该怎样开口？')}>聊聊怎样推进合作 ↗</button></div>}
     {pendingQuestion&&<div className="ai-chat-message" data-role="user">{pendingQuestion}</div>}
    </>:analysisContent}
    {streamingPanel}
    {base&&<p className="ai-report-status">当前为固定本位底图；切换实时盘后可解读实际落点。</p>}
    {error&&<p className="ai-report-error" role="alert">{error}</p>}
    {chatReport&&<AiSources report={chatReport}/>}
   </div>
   <footer className="mobile-chat-composer">
    {kind==='chat'?<form className="inquiry-ai-form" onSubmit={e=>{e.preventDefault();submit();}}><textarea aria-label="向青岚提问" placeholder="向青岚提问…" value={draft} maxLength={12000} rows={2} onChange={e=>setDraft(e.target.value)}/>{busy?<button type="button" aria-label="停止生成" onClick={stop}>■</button>:<button className="inquiry-ai-submit" aria-label="发送问题" disabled={!draft.trim()}>↑</button>}</form>:<div className="mobile-chat-live-actions"><button type="button" disabled={base||busy} onClick={()=>{setMobileTools(false);void run(liveQuestion,chart,'live');}}>解读当前盘</button>{busy?<button type="button" onClick={stop}>停止生成</button>:<button type="button" onClick={()=>setKind('chat')}>继续追问</button>}</div>}
    <small>当前盘 · {formatTime((chatChart&&kind==='chat'?chatChart:chart).inputTime)}</small>
   </footer>
  </section>
 </div>;return upright&&mobileOpen?createPortal(sheet,document.body):sheet;}
 return <div className="app-chat-dock inquiry-dock" data-inquiry-mode={analysis.source} data-mobile-compact={mobile} data-mobile-open={mobileOpen}>
  {mobile&&mobileStrip}
  <div className="inquiry-content">
  {mobile&&<div className="mobile-inquiry-heading"><b>{analysis.source==='ai'?'青岚问事':'分析与建议'}</b><button type="button" aria-label="收起问事面板" onClick={()=>onMobileOpen?.(false)}>收起</button></div>}
  <div className="inquiry-bar"><div className="inquiry-tabs" role="tablist" aria-label="分析方式">
   <button id="inquiry-local-tab" role="tab" aria-selected={analysis.source==='local'} aria-controls="inquiry-local-panel" onClick={()=>analysis.setSource('local')}>{analysis.source==='ai'?'切回本地分析':'本地分析'}</button>
   <button id="inquiry-ai-tab" role="tab" aria-selected={analysis.source==='ai'} aria-controls="inquiry-ai-panel" onClick={()=>analysis.setSource('ai')}>✧ AI 解读</button>
  </div><div role="tabpanel" id="inquiry-local-panel" aria-labelledby="inquiry-local-tab" hidden={analysis.source!=='local'}><ScorePanel chart={chart} actor={actionRole} onActor={onActionRole} onReport={receiveLocalReport}/></div>
  {analysis.source==='ai'&&<div className="ai-chat-panel" role="tabpanel" id="inquiry-ai-panel" aria-labelledby="inquiry-ai-tab">
   <div className="ai-chat-modes"><button type="button" aria-pressed={kind==='live'} onClick={()=>setKind('live')}>实时解读</button><button type="button" aria-pressed={kind==='chat'} onClick={()=>{setKind('chat');if(chatReport?.status==='complete'&&chatChart&&chatInputKey.current===inputKey)analysis.publish(chatReport,chatChart);}}>互动问答</button><small>{model||'正在读取模型配置'}</small><div className="ai-chat-toolbar"><button type="button" onClick={()=>{stop();setMessages([]);setChatChart(null);setChatReport(null);setReasoning('');setStreamText('');setPendingQuestion('');clearAiConversation();}}>新对话</button>{busy&&<button type="button" onClick={stop}>停止</button>}</div></div>
   {kind==='live'?<div className="ai-live-controls"><PurposePicker purpose={purpose} variant={variant} label="AI基本目的" detailLabel="AI具体目的" scope="ai" onChange={changeAiPurpose}/><span className="ai-source-label">主动 · 客方</span><button className="inquiry-local-submit" type="button" disabled={busy||base} onClick={()=>void run(liveQuestion,chart,'live')}>{busy?'正在解读…':'解读当前盘'}</button>{liveMode&&<label><input type="checkbox" checked={auto} onChange={e=>{setAuto(e.target.checked);if(!e.target.checked)stop();}}/>随实际换盘自动更新</label>}</div>:<>
    <div className="ai-chat-purpose"><PurposePicker purpose={purpose} variant={variant} label="AI问答目的" detailLabel="AI问答具体目的" scope="ai" onChange={changeAiPurpose}/></div>
    {chatChart&&chatChart.fingerprint!==chart.fingerprint&&<div className="ai-chat-snapshot">继续讨论 {formatTime(chatChart.inputTime)} 的盘面。<button type="button" onClick={()=>{stop();setChatChart(chart);setMessages(previous=>[...previous,{role:'user',content:`从这一步改用 ${formatTime(chart.inputTime)} 的当前盘，保留之前已确认的实际情况。`}]);}}>改用当前盘</button><button type="button" onClick={()=>onReplay(Date.parse(chatChart.inputTime),basisOptions(chatChart.timeBasis),chatChart)}>查看原盘</button></div>}
    {messages.length>0&&<div ref={thread} className="ai-chat-thread" aria-label="AI对话记录">{messages.map((message,i)=><div key={i} className="ai-chat-message" data-role={message.role}>{message.reasoning&&<details className="ai-thinking"><summary><span>思考过程</span><small>{message.reasoning.trim().split('\n').filter(Boolean).at(-1)}</small></summary><div>{message.reasoning}</div></details>}{message.role==='assistant'?<AiAnswerText text={assistantText(message.content)}/>:message.content}</div>)}</div>}

    {!messages.length&&!busy&&<div className="ai-chat-welcome"><span>青岚 · 问事</span><h3>把眼前的事，说给青岚。</h3><p>说清你想做什么、已有的条件，以及最想知道的一点。</p><button type="button" onClick={()=>setDraft('我准备主动联系客户谈合作，现在应该怎样开口？')}>如何推进一次合作 ↗</button></div>}
    {pendingQuestion&&<div className="ai-chat-message" data-role="user">{pendingQuestion}</div>}

    {streamingPanel}
    {sessionOptions}
    <form className="inquiry-ai-form" onSubmit={e=>{e.preventDefault();submit();}}><textarea aria-label="向青岚提问" placeholder="例如：我要去外地租住一年，预算三千，想比较这几个区域……" value={draft} maxLength={12000} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();submit();}}}/><button className="inquiry-ai-submit" disabled={busy||!draft.trim()}>{busy?'解读中…':'发送 ↗'}</button></form>
    {chatReport&&<AiSources report={chatReport}/>}
   </>}
   {kind==='live'&&streamingPanel}
   {base&&<p className="ai-report-status">当前为固定本位底图；切换实时盘后可解读实际落点。</p>}{error&&<p className="ai-report-error" role="alert">{error}</p>}
   {kind==='live'&&sessionOptions}
  </div>}
  </div>{mobile&&analysisContent}<div className="inquiry-footnote"><span>当前盘 · {formatTime(chart.inputTime,chart.timeBasis?.place?.zone||chart.timeZone)}</span><span>{analysis.source==='ai'?'分数、档位与重点由 AI 判断':'本机计算'}</span><details className="inquiry-help"><summary aria-label="问事使用说明">?</summary><div><b>按你的问题读盘</b><p>实时解读默认主动客方。只有实际换盘、目的或重要条件变化才重新分析，读秒和转动手机不会调用模型。</p><p>互动问答保留问题与盘面，可以继续补充、比较房源或询问细节。AI 会在缺少重要条件时追问。</p><p>切换后，分析、格局、标识和九宫详解一起更新，切回本地分析直接查看已保存的本地结果。</p><p>排盘与知识检索可在手机上完成。联网调用你配置的模型；命主资料仅按已计算内容提供。</p></div></details></div>
  </div>
 </div>;
}
