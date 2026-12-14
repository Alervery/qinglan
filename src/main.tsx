import {CloudRecovery,cloudRetryEvent,shouldRetry} from './cloud/recovery';
import './initializeUserDefaults';
import {version} from '../package.json';
import {useChartHistory} from './chartHistory';
import {DesktopWidget,isDesktopWidget} from './DesktopWidget';
import {AiAnalysisProvider,AnalysisSourceSwitch,useAiAnalysis,useCurrentAiReport} from './AiAnalysisContext';
import {useScoringSystem,useQfdkPurpose} from './scoring/systemPreference';
import {ScoringSettings} from './scoring/ScoringSettings';
import {PurposePicker} from './scoring/PurposePicker';
import {useMechanicalReadingActor} from './mechanicalRolePreferences';
import {buildFocusReading} from './scoring/focusReading';
import {useLocalPurpose,useLocalPurposeDetail} from './scoring/purposePreference';
import {PalaceReading,buildPalaceReadings} from './PalaceReading';
import {MechanicalRoleSettings} from './mechanicalRolePreferences';
import {TimeProvider,useTimeSettings,TimeControls,TimeSetup,configuredChart,editionConfiguredChart,editionChart} from './TimeSettings';
import {ChartTimeControls} from './ChartTimeControls';
import {questionDayPolicyKey,readQuestionDayPolicy} from './questionDayPolicy';
import {basisLabel,basisOptions} from './timeBasis';
import {canvasDisplayUrl,resolveCanvasDisplay} from './canvasDisplayMode';
import {termMatcher} from './searchMatching';
import React,{useCallback,useEffect,useState,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {CalendarDays,Compass,Grid2X2,BookOpen,LibraryBig,History,Layers,Settings2,Search,ChevronLeft,ChevronRight,ArrowUpRight,Clock3,Play,Bookmark,Download,Maximize2,Minus,Plus,X,Leaf,Sparkles,Check,Info,ChevronDown,Pin} from 'lucide-react';
import {computeChart,formatTime,chartDiff,assess,type Assessment} from './engine';
import {useLiveChart} from './useLiveChart';
import {supportsDemoInstant,rangeMinDate,rangeMaxDate} from './dayTimeline/dateRange';
import {palaceOrder,palaces,rules} from './knowledge';
import {previews,lookup,teachingPreview,type TermPreview} from './knowledgeBase/readerIndex';
import type {TermSelection} from './TermDetail';
import type {Chart,Mode,ChartPalace} from './domain';
import sources from '../data/source-index.json';
import './style.css';
import './knowledgeLibrary.css';
import DictionaryPage from './DictionaryPage';
import {PalaceCanvas} from './PalaceCanvas';
import {Notebook} from './notebook/Notebook';
import {NotebookAlerts} from './notebook/NotebookAlerts';
import {IntentChat} from './IntentChat';
import {readIntent,highlightRole,type IntentProfile,type IntentField} from './intent';
import './desktopWorkbench.css';
import {defaultNav,mergeNavigationOrder,initialLibraryPage} from './knowledgeNavigation';
import './mobileFlow.css';
import {cloudEdition,cloudOrigin} from './cloud/client';
import {CloudGate,CloudConnectionButton} from './cloud/CloudGate';
import {CloudSuggestions,CloudSuggestionButton} from './cloud/CloudSuggestions';
import {useCloudAnalysis} from './cloud/useAnalysis';
import type {ChartInput} from './cloud/compute';
const KnowledgeLibrary=React.lazy(()=>import('./KnowledgeLibrary').then(module=>({default:module.KnowledgeLibrary})));
const TermDetail=React.lazy(()=>import('./TermDetail'));
const readingFallback=<p role="status">正在读取资料…</p>;
function loadNav(){try{return mergeNavigationOrder(JSON.parse(localStorage.getItem('qinglan-nav-order')||'null'));}catch{return [...defaultNav];}}
const names:Record<Mode,string>={live:'实时盘',manual:'手动盘',fixed:'固定回放'};
const TimingCalendar=React.lazy(()=>import('./monthlyTiming/TimingCalendar'));
import {downloadBlob} from './fileDownload';
import {reportRecordError} from './recordStore';
function saveFile(data:unknown,name:string){
 const value=typeof data==='string'?data:JSON.stringify(data,null,2);
 void downloadBlob(new Blob([value],{type:'application/json'}),name).catch(error=>reportRecordError(error.message));
}
function App({initialChart}:{initialChart?:Chart}){
 const timing=useTimeSettings();
 const [navOrder,setNavOrder]=useState(loadNav);const navDrag=useRef<string|null>(null);
 const [mobile,setMobile]=useState(()=>resolveCanvasDisplay(location.search,matchMedia('(max-width:700px)').matches,matchMedia('(pointer:coarse)').matches)==='mobile');
 const [notebookOpen,setNotebookOpen]=useState(false);const [board,setChart]=useState(()=>initialChart??(timing.pending?computeChart(Date.now()):configuredChart(Date.now(),readQuestionDayPolicy(),timing.settings,timing.profile)));const [now,setNow]=useState(Date.now());const [mode,setMode]=useState<Mode>('live');const [page,setPage]=useState(()=>initialLibraryPage(location.search,navOrder[0],mobile));const [view,setView]=useState('本局');const [query,setQuery]=useState('');const [layer,setLayer]=useState('全部');const [zoom,setZoom]=useState(1);const [changed,setChanged]=useState<number[]>([]);const [question,setQuestion]=useState('概览');const [selected,setSelected]=useState<TermSelection|null>(null);const [report,setReport]=useState<Assessment|null>(null);const [policy,setPolicy]=useState<'23'|'00'>(readQuestionDayPolicy);const [zone,setZone]=useState('Asia/Shanghai');const [toast,setToast]=useState('');const [fixedCard,setFixedCard]=useState(false);const [focus,setFocus]=useState<number|null>(null);const [error,setError]=useState('');
 const [knowledgeEntryId,setKnowledgeEntryId]=useState<string|undefined>(()=>new URLSearchParams(location.search).get('entry')||undefined);
 useEffect(()=>{try{localStorage.setItem(questionDayPolicyKey,policy);}catch{}},[policy]);
 const calendarReturnScroll=useRef(0);
 const navigatePage=(next:string)=>{const entering=next==='日历择时'&&page!=='日历择时',leaving=page==='日历择时'&&next!=='日历择时';if(entering)calendarReturnScroll.current=page==='无限画布'?window.scrollY:0;setPage(next);if(entering||leaving)requestAnimationFrame(()=>window.scrollTo(0,leaving&&next==='无限画布'?calendarReturnScroll.current:0));};
 useEffect(()=>{
  if(page!=='盘面')return;
  setNow(Date.now());
  if(mode!=='live')return;
  const timer=setInterval(()=>{if(!document.hidden)setNow(Date.now());},1000);
  return()=>clearInterval(timer);
 },[page,mode]);
 useEffect(()=>{const url=new URL(location.href);if(page==='知识库'||page==='词典'||page==='日历择时')url.searchParams.set('section',page==='日历择时'?'calendar':page==='知识库'?'knowledge':'dictionary');else if(!(mobile&&page==='无限画布'&&url.searchParams.get('section')==='calendar'))url.searchParams.delete('section');if(page!=='日历择时'&&url.hash==='#timing-selected-chart')url.hash='';if(page==='知识库'&&knowledgeEntryId)url.searchParams.set('entry',knowledgeEntryId);else url.searchParams.delete('entry');if(url.href!==location.href)window.history.replaceState(window.history.state,'',url.href);},[page,knowledgeEntryId,mobile]);
 const openKnowledge=useCallback((id?:string)=>{setSelected(null);setReport(null);setFixedCard(false);setKnowledgeEntryId(id);setPage('知识库');},[]);
 const openCanvasLibrary=useCallback(()=>openKnowledge(),[openKnowledge]);
 const boardSearch=React.useMemo(()=>{
  if(page!=='盘面'||!query)return [];
  const match=termMatcher(query);
  return previews.filter(term=>match(term)!==null).slice(0,15);
 },[page,query]);
 const reorderNav=(target:string)=>{const from=navDrag.current;if(!from||from===target)return;const next=navOrder.filter(n=>n!==from);next.splice(next.indexOf(target),0,from);setNavOrder(next);try{localStorage.setItem('qinglan-nav-order',JSON.stringify(next));}catch{}navDrag.current=null;setToast('功能顺序已保存，刷新后显示顶部功能');};
 const [purpose,setPurpose]=useState<IntentProfile|null>(null);
 const glow=(p:ChartPalace|undefined,name:string,field:IntentField)=>{const role=p?highlightRole(intentReading,p.id,name,field):null;return role?'intent-glow intent-'+role:'';};
 const focusPurpose=(id:number)=>{setFocus(id);document.querySelector(`[data-palace="${id}"]`)?.scrollIntoView({behavior:'smooth',block:'center',inline:'center'});};
 const prev=useRef(board),manualJob=useRef(0);
 const dialog=useRef<HTMLDialogElement>(null),opener=useRef<HTMLElement|null>(null);
 const {value:liveChart,update:refreshLive}=useLiveChart({
  seed:board,key:policy+'|'+timing.key,enabled:!timing.pending,fixedTime:timing.settings.scene==='birth',
  calculate:(ms,signal)=>editionConfiguredChart(ms,policy,timing.settings,timing.profile,signal),
  onChange:next=>{
   if(mode==='live'){setChanged(chartDiff(prev.current,next));prev.current=next;setError('');}
  },
  onError:e=>setError(e instanceof Error?e.message:String(e))
 });
 const chart=mode==='live'?liveChart:board;
 const intentReading=purpose?readIntent(chart,purpose):null;
 useEffect(()=>{
  const job=++manualJob.current;
  if(timing.pending||mode!=='manual')return;
  const abort=new AbortController();
  void Promise.resolve().then(()=>editionConfiguredChart(Date.parse(prev.current.inputTime),policy,timing.settings,timing.profile,abort.signal)).then(next=>{
   if(job!==manualJob.current||abort.signal.aborted)return;
   setChanged(chartDiff(prev.current,next));prev.current=next;setChart(next);setError('');
  },error=>{if(!abort.signal.aborted&&job===manualJob.current)setError(error instanceof Error?error.message:String(error));});
  return()=>abort.abort();
 },[policy,timing.key,timing.pending]);
 useEffect(()=>{if(selected||report){dialog.current?.showModal();}else if(dialog.current?.open){dialog.current.close();opener.current?.focus();}},[selected,report]);
 useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(''),3000);return()=>clearTimeout(t);},[toast]);
 const runTime=async(calculate:()=>Chart|Promise<Chart>,nextMode:Mode)=>{
  const job=++manualJob.current;
  try{const value=calculate(),next=value instanceof Promise?await value:value;if(job!==manualJob.current)return;
   setMode(nextMode);setChanged(chartDiff(prev.current,next));prev.current=next;setChart(next);setError('');
  }catch(e){if(job===manualJob.current)setError(e instanceof Error?e.message:String(e));}
 };
 const setTime=(ms:number,nextMode:Mode)=>supportsDemoInstant(ms)&&void runTime(()=>editionConfiguredChart(ms,policy,timing.settings,timing.profile),nextMode);
 const pickChart=(input:ChartInput,nextMode:Mode)=>void runTime(()=>editionChart(input),nextMode);
 const live=()=>{manualJob.current++;setMode('live');refreshLive();setToast('已返回实时 · 页面会自动换盘');};
 const selectDictionaryTerm=useCallback((term:TermPreview)=>{
  opener.current=document.activeElement as HTMLElement;
  setSelected({term,chart});
 },[chart]);
 const open=(name:string,palace?:ChartPalace,role?:string,system?:string)=>{const term=lookup(name,system);if(!term){setToast('此词尚未建立解释');return;}opener.current=document.activeElement as HTMLElement;setSelected({term,chart,palace,role});};
 const tag=(name:string,p?:ChartPalace,role='本局',cls='',system?:string)=>{const term=lookup(name,system);return <button key={name+role} className={`tag ${cls} ${query&&name.includes(query)?'found':''} ${glow(p,name,role==='本局八神'?'deity':role==='天盘干'?'heaven':role==='规则结果'?'rule':'earth')} `} title={term?.brief||name} onClick={()=>open(name,p,role,system)}>{name}</button>;};
 useEffect(()=>{
  const refresh=()=>refreshLive();
  window.addEventListener('qinglan-return-live',refresh);
  return()=>window.removeEventListener('qinglan-return-live',refresh);
 },[refreshLive]);
 const freezeReport=async(current=false)=>{if(current&&timing.pending){setToast(timing.pending);return;}try{const snap=current?await editionConfiguredChart(Date.now(),policy,timing.settings,timing.profile):chart;setReport(assess(snap,question));setSelected(null);opener.current=document.activeElement as HTMLElement;}catch(e){setToast(e instanceof Error?e.message:String(e));}};
 const saved=useChartHistory(setToast);
 useEffect(()=>{
  const notice=(e:Event)=>setToast((e as CustomEvent<string>).detail);
  window.addEventListener('qinglan-storage-error',notice);
  return()=>window.removeEventListener('qinglan-storage-error',notice);
 },[]);
 const history=saved.entries;
 const keep=(a:Assessment)=>void saved.change(a);
 const replay=(a:Assessment)=>{
  manualJob.current++;
  setMode('fixed');
  setChart(a.chart);
  prev.current=a.chart;
  setPage('盘面');
  setChanged([]);
 };
 const exportLegacy=async()=>{
  try{
   const original=await saved.original();
   if(original)saveFile(original,'qinglan-history-original.json');
   else setToast('这个浏览器没有旧版历史备份。');
  }catch{setToast('原始备份暂时无法读取。');}
 };
 const countdown=Math.max(0,Math.ceil((Date.parse(chart.nextRelevantBoundary)-now)/1000));const countdownText=`${String(Math.floor(countdown/3600)).padStart(2,'0')}:${String(Math.floor(countdown%3600/60)).padStart(2,'0')}:${String(countdown%60).padStart(2,'0')}`;
 const overview=assess(chart,question);const matched=chart.results.filter(r=>r.status==='matched');
 const [readingPurpose]=useLocalPurpose();
 const [readingVariant]=useLocalPurposeDetail(readingPurpose);
 const readingActor=useMechanicalReadingActor();
 const scoringSystem=useScoringSystem(),qfdkPurpose=useQfdkPurpose();
 const fromCloud=cloudEdition&&!!cloudOrigin(chart)&&chart.timeBasis?.scene!=='birth';
 const remoteReading=useCloudAnalysis(chart,{purpose:readingPurpose,variant:readingVariant,actor:readingActor,system:scoringSystem,qfdkPurpose});
 const palaceReadings=React.useMemo(()=>fromCloud?(remoteReading?.readings||new Map()):buildPalaceReadings(chart,readingPurpose,readingActor,readingVariant,scoringSystem,qfdkPurpose),[chart,readingPurpose,readingActor,readingVariant,scoringSystem,qfdkPurpose,fromCloud,remoteReading]);
 const analysisState=useAiAnalysis(),aiReport=useCurrentAiReport(chart);
 const purposeFocus=React.useMemo(()=>buildFocusReading([...palaceReadings.values()].map(r=>({facts:r.facts,calculation:r.score})),readingPurpose,readingVariant),[palaceReadings,readingPurpose,readingVariant]);
 const palaceCard=(p:ChartPalace)=>{const restrictions=p.results.filter(r=>r.status==='matched');return <article key={p.id} className={`palace element-${p.element} ${p.id===5?'center':''} ${changed.includes(p.id)?'changed':''} ${focus===p.id?'focused':''} ${intentReading?.palaces.find(x=>x.palaceId===p.id)?.highlights.some(h=>h.role==='key'||h.role==='caution')?'intent-linked':''} ${intentReading?.candidates.some(x=>x.palaceId===p.id)?'intent-candidate':''}`} data-palace={p.id}>
 <div className="palace-head"><div><span className="trigram">{p.trigram||'⊙'}</span><button onClick={()=>open(p.name,p,'固定本宫')} className="palace-name">{p.name}</button><span className="element">{p.element}</span></div><button className="direction" onClick={()=>setFocus(focus===p.id?null:p.id)} title="聚焦此宫">{p.direction}<span aria-hidden="true">{({1:'↓',2:'↗',3:'←',4:'↖',5:'·',6:'↘',7:'→',8:'↙',9:'↑'} as Record<number,string>)[p.id]}</span></button></div>
 {p.id===5?<><div className="center-mark">☯</div><h3>中宫 · 五</h3><p>天禽随天芮 → {chart.palaces.find(q=>q.residentStem)?.name||'待核'}</p><div className="center-tags">{tag('天禽',p,'本位星')}{tag(p.earth,p,'本局地盘')}{tag('寄宫',p,'预设')}</div><small>中宫地盘定位 · 八方评分见各宫</small></>:<>
 {(view==='学习'||layer==='固定')&&<div className="fixed-row">本位 {tag(p.star,p,'本位星')}{tag(p.door,p,'本位门')}</div>}
 {(layer==='全部'||layer==='本局')&&<><div className="star-line"><button className={`star ${glow(p,p.currentStar,'currentStar')}`} title={lookup(p.currentStar)?.brief} onClick={()=>open(p.currentStar,p,'本局星')}>{p.currentStar}</button><button className={`door ${['开门','休门','生门'].includes(p.currentDoor)?'gentle':''} ${glow(p,p.currentDoor,'currentDoor')}`} onClick={()=>open(p.currentDoor,p,'本局门')}>{p.currentDoor}</button></div><div className="deity-line">{tag(p.deity,p,'本局八神','god','八神')}<span>原宫 {palaces.find(x=>x.id===p.origin)?.name}{p.residentStem?' · 禽芮同宫':''}</span></div><div className="stem-row"><div><small>天盘</small>{tag(p.heaven,p,'天盘干','stem')}{p.residentStem&&<span className="resident">寄 {tag(p.residentStem,p,'天禽寄干')}</span>}</div><div><small>地盘</small>{tag(p.earth,p,'地盘干','stem earth')}</div></div></>}
 {(layer==='全部'||layer==='状态')&&<div className="status-row">{(purpose?restrictions:restrictions.slice(0,3)).map(r=>tag(r.name,p,'规则结果','condition'))}{p.voidBranches.length>0&&<button className="tag caution" onClick={()=>open('旬空',p,'支级状态')}>{p.voidBranches.join('')}空</button>}{p.horse&&tag('时马',p,'时支驿马','condition')}{restrictions.length===0&&<span className="quiet">暂无已触发条件</span>}</div>}
 {(layer==='全部'||layer==='固定')&&<div className="mountains"><span>二十四山</span>{p.mountains.map(n=>tag(n,p,'固定山向','','二十四山'))}</div>}
 {layer==='扩展'&&<div className="pending-layer"><Info size={18}/><p>月将 · 建除 · 十二天将</p><small>这项择方规则尚未开放。</small><button onClick={()=>open('天三门',p,'扩展择方')}>查看说明 ↗</button></div>}
 {palaceReadings.get(p.id)&&<PalaceReading reading={palaceReadings.get(p.id)!} purpose={readingPurpose} chart={chart}/>}
 </> }</article>;};

 return <div className="app-shell"><aside className="sidebar"><a className="brand" href="#" onClick={e=>{e.preventDefault();setPage('盘面');}}><span className="brand-mark">☯</span><div>青岚<small>QINGLAN</small></div></a><div className="side-caption">我的奇门书房</div><nav>{navOrder.map(label=>[label,({盘面:Grid2X2,无限画布:Compass,日历择时:CalendarDays,词典:BookOpen,知识库:LibraryBig,历史:History,来源:Layers,设置:Settings2} as Record<string,typeof Grid2X2>)[label]]).map(([label,Icon])=><button key={String(label)} draggable title="拖动排序；顶部功能作为刷新后首页" onDragStart={e=>{navDrag.current=String(label);e.dataTransfer.setData('text/plain',String(label));}} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();reorderNav(String(label));}} onDragEnd={()=>{navDrag.current=null;}} className={page===label?'active':''} onClick={()=>{navigatePage(String(label));setQuery('');}}>{React.createElement(Icon as typeof Grid2X2,{size:19})}{String(label)}{label==='历史'&&history.length>0&&<i>{history.length}</i>}</button>)}</nav><div className="sidebar-bottom"><span className="side-leaf"><Leaf size={24}/></span><p>观时，知方。<br/>循理，随心。</p><small>传统知识 · 当代学习</small><div className="version">公开版 <span>v{version}</span></div></div></aside>
 <main><header className="topbar"><div className="breadcrumb">我的书房 <ChevronRight size={13}/> <b>{page==='盘面'?'九宫知识盘':page}</b></div><div className="top-status"><a className="top-mobile-link" href={canvasDisplayUrl(location.href,'mobile')} target="_blank" rel="noopener noreferrer" aria-label="在新标签页打开手机版">打开手机版 <ArrowUpRight size={14}/></a><span className="live-dot"/> 本地计算 <span className="avatar">岚</span></div></header>
 {page!=='无限画布'&&page!=='知识库'&&page!=='日历择时'&&<section className="intro"><div className="intro-copy"><div className="eyebrow"><span/> QINGLAN · 奇门知识书房</div><h1>一方清宁，<br/>九宫有序。</h1><p>和青岚一起，读懂时盘里的每一个名字。</p><div className="intro-footer"><span><Leaf size={13}/> 时家转盘 · 拆补定局</span><button onClick={()=>setPage('来源')}>了解本盘口径 <ArrowUpRight size={14}/></button></div></div><img src="/assets/bindai-taoist-banner-v1.svg" alt="青岚公开版：山岚与罗盘几何示意"/><span className="illustration-caption">青岚 / 你的奇门学习伙伴</span></section>}
 <div hidden={page!=='无限画布'}>{timing.pending?<TimeSetup/>:<PalaceCanvas phoneReading={mobile} onDisplay={setMobile} chart={liveChart} workbenchActive={page==='无限画布'} questionPolicy={policy} onOpenLibrary={openCanvasLibrary} cloudProblem={cloudEdition?error:undefined}/>}</div>
 {page==='日历择时'&&<React.Suspense fallback={<p role="status">正在打开日历择时…</p>}><TimingCalendar dayPolicy={policy} onReturn={()=>navigatePage('无限画布')} onSettings={()=>navigatePage('设置')}/></React.Suspense>}
 {page==='盘面'&&timing.pending&&mode!=='fixed'&&<TimeSetup/>}{page==='盘面'&&(!timing.pending||mode==='fixed')&&<><TimeControls chart={chart}/>{mode==='fixed'&&<p className="time-pending">固定回放：保留所存盘的原始时间与口径。上方设置仅用于新起局。<button onClick={live}>按当前设置新起局</button></p>}<section className="time-panel" data-fixed-birth={timing.settings.scene==='birth'&&mode!=='fixed'}><div className="time-main"><div className="mode-badge"><span className={mode==='live'?'live-dot':'still-dot'}/>{mode!=='fixed'&&timing.settings.scene==='birth'?'出生资料固定盘':names[mode]}<ChevronDown size={12}/></div><div><ChartTimeControls chart={chart} live={mode==='live'&&timing.settings.scene!=='birth'} onBeforeChange={solar=>{if(mode==='fixed'){const options=basisOptions(chart.timeBasis)||{solar,place:timing.settings.scene==='birth'?timing.profile.birthPlace:timing.settings.questionPlace,scene:timing.settings.scene,reference:timing.settings.reference};pickChart({ms:Date.parse(chart.inputTime),policy:chart.dayPolicy as '23'|'00',options:{...options,solar}},'fixed');}}}/><small>{zone} 显示 · {basisLabel(chart.timeBasis)} · {chart.dayPolicy==='23'?'子初':'子正'}换日</small></div></div><div className="time-controls"><button aria-label="上一时辰" disabled={!supportsDemoInstant(Date.parse(chart.inputTime)-7200000)} onClick={()=>setTime(Date.parse(chart.inputTime)-7200000,'manual')}><ChevronLeft size={17}/></button><input aria-label="手动排盘时间（北京时间）" type="datetime-local" value={new Date(Date.parse(chart.inputTime)+28800000).toISOString().slice(0,16)} min={rangeMinDate+'T00:00'} max={rangeMaxDate+'T23:59'} onChange={e=>{if(e.target.value)setTime(Date.parse(e.target.value+'+08:00'),'manual');}}/><button aria-label="下一时辰" disabled={!supportsDemoInstant(Date.parse(chart.inputTime)+7200000)} onClick={()=>setTime(Date.parse(chart.inputTime)+7200000,'manual')}><ChevronRight size={17}/></button><button className="return-live" onClick={live}><Play size={13}/>{mode==='live'?'正在实时':'返回实时'}</button></div><div className="boundary"><Clock3 size={14}/><span>{mode==='live'?'下次边界':'当前盘下一边界'} <b>{formatTime(chart.nextRelevantBoundary,zone).slice(-5)}</b></span><em>{mode==='live'?countdownText:'已固定'}</em></div></section>{error&&<p className="error">{error}</p>}
 <div className="time-audit"><span><Clock3 size={12}/>设备当前时间 {formatTime(now,zone,true)}</span><span>最近计算 {formatTime(chart.calculatedAt,zone,true)}</span><span className="engine-chip">时家转盘 · 拆补法</span></div><div className="chart-info"><div className="pillar-list">{chart.pillars.map((p,i)=><span key={i}><small>{['年柱','月柱','日柱','时柱'][i]}</small><b>{p}</b></span>)}</div><div className="chart-ju"><span>{chart.term}</span><span>{chart.yuan}</span><b>{chart.yang?'阳遁':'阴遁'}{chart.ju}局</b><span>旬首 {chart.xun} · 遁{chart.xunStem}</span><span>值符 {chart.chiefStar}</span><span>值使 {chart.chiefDoor}</span></div><button className="text-button" onClick={()=>{setPage('来源');}}>推导过程 <ArrowUpRight size={13}/></button></div>
 <IntentChat chart={chart} profile={purpose} reading={intentReading} zone={zone} onProfile={p=>{setPurpose(p);if(p){setView('问题');setLayer('全部');}}} onFocus={focusPurpose} onReplay={(ms,options)=>{pickChart({ms,policy,options},'fixed');}}/><section className="board-section"><div className="board-heading"><div><h2>九宫详解 <span>南在上 · 北在下</span></h2><p className="purpose-focus-lead" title={analysisState.source==='ai'?'AI 解读':purposeFocus.source}>{analysisState.source==='ai'?(aiReport?.judgment||'当前盘等待 AI 解读'):purposeFocus.lead}</p></div><div className="board-actions"><AnalysisSourceSwitch/><button onClick={()=>keep(assess(chart,question))}><Bookmark size={15}/>保存此盘</button><button aria-label="全屏盘面" onClick={()=>{const el=document.querySelector('.board-section');if(document.fullscreenElement)void document.exitFullscreen();else void el?.requestFullscreen();}}><Maximize2 size={16}/></button></div></div>
 <div className="toolbar"><div className="segmented">{['本局','学习','问题'].map(v=><button key={v} className={view===v?'selected':''} onClick={()=>setView(v)}>{v==='本局'?'只看本局':v==='学习'?'学习全量':'问题相关'}</button>)}</div><div className="filters"><PurposePicker purpose={readingPurpose} variant={readingVariant} label="九宫解读事项" detailLabel="九宫具体做什么"/><select aria-label="盘层筛选" value={layer} onChange={e=>setLayer(e.target.value)}>{['全部','本局','固定','状态','扩展'].map(l=><option key={l} value={l}>{l==='全部'?'全部盘层':l+'层'}</option>)}</select><label className="search-mini"><Search size={14}/><input placeholder="找一个词…" aria-label="搜索盘面词条" value={query} onChange={e=>setQuery(e.target.value)}/></label><button aria-label="缩小字体" onClick={()=>setZoom(Math.max(.85,zoom-.1))}><Minus size={14}/></button><span>{Math.round(zoom*100)}%</span><button aria-label="放大字体" onClick={()=>setZoom(Math.min(1.5,zoom+.1))}><Plus size={14}/></button></div></div>
 {query&&<div className="search-results">{boardSearch.map(t=><button key={t.id} onClick={()=>{opener.current=document.activeElement as HTMLElement;setSelected({term:t,chart});}}>{t.name}<small>{t.system}</small></button>)}</div>}
 {view==='问题'&&<div className="view-note">{purpose?`目的：${purpose.name}。点亮的是本局动态落点；原宫与固定本位不会跟着改名。`:question==='概览'?'尚未选择事项，显示时盘概览。':'当前事项：'+question+'。未核实取用规则不作方向筛选。'}</div>}
 {purpose&&<div className="purpose-legend"><span>✦ 取用与支持</span><span>◇ 限制或关注</span><span>◎ 条件候选宫</span></div>}<div className="board-scroll"><div className="board" style={{fontSize:zoom+'em'}}>{palaceOrder.map(id=>palaceCard(chart.palaces.find(p=>p.id===id)!))}</div></div>
 {focus&&<div className="focus-panel"><b>{chart.palaces.find(p=>p.id===focus)?.name} · 单宫聚焦</b><button onClick={()=>setFocus(null)}><X size={15}/></button><p>{chart.trace[3]}</p><p>{chart.trace[4]}</p>{chart.palaces.find(p=>p.id===focus)?.results.filter(r=>r.status==='matched').map(r=><p key={r.ruleId}>{r.name}：{r.conditions[0].input}。{r.conditions[0].reason}</p>)}</div>}
 <div className="board-legend"><span><i className="legend-square"/> 固定本位</span><span><i className="legend-square mint"/> 本局落宫</span><span><i className="legend-square peach"/> 条件匹配</span><span className="chart-id">{chart.chartId}</span></div></section>
 
 <div className="engine-status"><span><Info size={14}/> 时家转盘 · 拆补法</span><button onClick={()=>setPage('来源')}>查看规则与来源 ↗</button></div> <section className="analysis-panel"><div className="analysis-title"><span className="mini-avatar"><img src="/assets/qinglan-icon.png" alt=""/></span><div><h2>青岚的读盘笔记 <span>条件与证据</span></h2><p>先看事实，再看关系。每一条都可以回到盘面。</p></div><select aria-label="分析事项" value={question} onChange={e=>setQuestion(e.target.value)}>{['概览','一般筹划','沟通协商','工作学习','出行','低调准备'].map(q=><option key={q}>{q}</option>)}</select></div><div className="analysis-body"><div><span className="note-label">本盘概览</span><h3>{matched.length>0?'条件并见，逐项读懂。':'从基础关系开始读盘。'}</h3><p>{overview.notes[0]}</p><div className="evidence-tags">{matched.slice(0,5).map((r,i)=><button key={r.ruleId+i} onClick={()=>{setFocus(r.palaceId);open(r.name,chart.palaces.find(p=>p.id===r.palaceId),'规则结果');}}>{r.name} · {palaces.find(p=>p.id===r.palaceId)?.name}<ArrowUpRight size={11}/></button>)}</div></div><div className="note-limit"><Info size={17}/><p>扩展择方与个人年命暂未开放，以下按当前时盘条件显示。</p><span>当前未叠加出生资料</span></div></div><div className="analysis-buttons"><button onClick={()=>freezeReport(false)}>分析当前所选盘 <ArrowUpRight size={14}/></button><button className="primary" onClick={()=>freezeReport(true)}><Sparkles size={14}/>按当前时间分析</button></div></section>
 </>}
 {(page==='知识库'||page==='词典')&&<nav className="library-mobile-links" aria-label="书房阅读导航"><button onClick={()=>setPage('无限画布')}>返回宫盘</button><button aria-current={page==='知识库'?'page':undefined} onClick={()=>openKnowledge()}>知识库</button><button aria-current={page==='词典'?'page':undefined} onClick={()=>{setPage('词典');setQuery('');}}>词典</button></nav>}
 {page==='知识库'&&<React.Suspense fallback={readingFallback}>
  <KnowledgeLibrary initialEntryId={knowledgeEntryId} onEntryChange={setKnowledgeEntryId} onOpenDictionary={(name,system)=>{
   setPage('词典');setQuery(name);
   const term=teachingPreview(name,system);if(term)setSelected({term,chart});
  }}/>
 </React.Suspense>}
 {page==='词典'&&<DictionaryPage query={query} setQuery={setQuery} openKnowledge={openKnowledge} onSelect={selectDictionaryTerm}/>}
 {page==='历史'&&<section className="content-panel"><h2>时盘收藏 <span>只保存在本机</span></h2><p>已保存的报告与盘面保持固定，实时换盘或调整校时设置不会改写旧记录。旧盘若没有校时记录，按原来的北京时间重看。</p>{saved.notice&&<p role="status">{saved.notice} <button onClick={exportLegacy}>导出原始备份</button></p>}{history.length===0?<div className="empty"><Bookmark size={35}/><h3>收下一刻，慢慢读。</h3><p>在盘面点击“保存此盘”，这里就会留下一张时盘。</p><button className="primary" onClick={()=>setPage('盘面')}>去看当前盘</button></div>:history.map(a=><div className="history-row" key={a.id}><div><h3>{formatTime(a.chart.inputTime)} · {a.question}</h3><p>{basisLabel(a.chart.timeBasis)} · {a.chart.yang?'阳遁':'阴遁'}{a.chart.ju}局 · {a.chart.pillars.join(' ')} · {a.chart.rulesVersion}</p></div><button onClick={()=>void saved.read(a.id,replay)}>固定回放</button><button onClick={()=>void saved.read(a.id,setReport)}>查看报告</button><button aria-label="导出此盘" onClick={()=>void saved.read(a.id,record=>saveFile(record,'qinglan-'+a.chart.chartId+'.json'))}><Download size={17}/></button><button aria-label="删除此盘" onClick={()=>void saved.change(a.id)}><X size={17}/></button></div>)}</section>}
 {page==='来源'&&<section className="content-panel"><h2>来源与推导 <span>可追溯，才可学习</span></h2><div className="preset-card"><h3>当前预设</h3><p>时家转盘 / 拆补定局 / 中五寄坤 / 天禽随天芮 / 八神值符、螣蛇、太阴、六合、白虎、玄武、九地、九天</p><b>时家转盘 · 拆补法</b></div><h3>这一盘怎样得到</h3><ol className="trace">{chart.trace.map((t,i)=><li key={i}>{t}</li>)}</ol><h3>资料索引</h3>{sources.map(s=><div className="source-row" key={s.id}><h4>{s.url?<a href={s.url} target="_blank" rel="noreferrer">{s.title} ↗</a>:s.title}</h4><p>{s.status}</p><small>读取日期 {s.accessed}</small></div>)}<h3>规则清单</h3><p>{rules.filter(r=>r.status==='verified').length} 项已启用宫位条件；{rules.filter(r=>r.status==='pending').length} 项暂未开放规则。</p><div className="rule-list">{rules.map(r=><div key={r.id}><b>{r.name}</b><span>{r.condition}</span><em>{r.status==='verified'?'已启用':'暂未开放'}</em></div>)}</div></section>}
 {page==='设置'&&<section className="content-panel settings"><h2>书房设置</h2><CloudConnectionButton/><ScoringSettings/><MechanicalRoleSettings/><TimeControls chart={chart} includeProfile/><label>显示时区<select aria-label="显示时区" value={zone} onChange={e=>setZone(e.target.value)}><option>Asia/Shanghai</option><option>UTC</option><option>Asia/Tokyo</option><option>America/New_York</option></select></label><p>显示时区只影响界面时间展示；手动输入时间按北京时间处理。</p><label>换日时间<select aria-label="换日口径" value={policy} onChange={e=>{const p=e.target.value as '23'|'00';setPolicy(p);}}><option value="23">子初 · 23:00 换日</option><option value="00">子正 · 00:00 换日</option></select></label><label>其他门派<button disabled>飞盘 / 置闰 · 尚未实现</button></label><h3>示例盘</h3><p>冬至固定示例盘，供查看排盘结构。</p><button className="primary" onClick={()=>{setTime(Date.parse('2026-12-22T00:00:00+08:00'),'fixed');setPage('盘面');}}>打开冬至示例盘</button><h3>本机数据</h3><button onClick={()=>void saved.exportAll(rows=>saveFile(rows,'qinglan-history.json'))}>导出历史记录</button><p>离线构建后，排盘与词典不需要密钥、账号或大模型。</p></section>}
 <footer><span>青岚 QINGLAN <i>·</i> 一起把知识读得清楚。</span><span>传统奇门术数排盘与学习工具</span></footer></main>
 <dialog ref={dialog} className="detail-dialog" onCancel={e=>{if(fixedCard){e.preventDefault();return;}setSelected(null);setReport(null);}}><div className="dialog-top"><span>{report?'时盘分析 · 固定报告':'知识词条'}</span><div>{selected&&<button aria-label="固定解释卡" className={fixedCard?'pinned':''} onClick={()=>setFixedCard(!fixedCard)}><Pin size={16}/></button>}<button aria-label="关闭解释卡" onClick={()=>{setSelected(null);setReport(null);setFixedCard(false);}}><X size={19}/></button></div></div>
 {selected&&<React.Suspense fallback={readingFallback}>
  <TermDetail selected={selected} currentChartId={chart.chartId} openKnowledge={openKnowledge} onSelect={setSelected}/>
 </React.Suspense>}
 {report&&<div className="dialog-content"><div className="eyebrow">{report.chart.yang?'阳遁':'阴遁'}{report.chart.ju}局 · {report.question}</div><h2>留住这一刻的思考。</h2><p>{formatTime(report.chart.inputTime)} · Asia/Shanghai</p><div className="report-notes">{report.notes.map((n,i)=><p key={i}><span>0{i+1}</span>{n}</p>)}</div><h3>成立条件与证据</h3>{report.chart.results.filter(r=>r.status==='matched').map((r,i)=><div className="report-result" key={r.ruleId+i}><b>{r.name} · {palaces.find(p=>p.id===r.palaceId)?.name}</b><p>{r.conditions[0].input} · {r.conditions[0].reason}</p><code>{r.ruleId}</code></div>)}<h3>未知与限制</h3>{report.chart.warnings.map((w,i)=><p key={i}>{w}</p>)}<p>当前报告仅基于本盘规则条件，未叠加个人出生资料。</p><div className="dialog-actions"><button className="primary" onClick={()=>keep(report)}><Bookmark size={15}/>保存报告</button><button onClick={()=>saveFile(report,'qinglan-report.json')}><Download size={15}/>导出 JSON</button></div><small className="block snapshot-reference">关联此盘 {report.chart.chartId}</small></div>}
 </dialog><Notebook placeReady={!!timing.settings.questionPlace} mobile={mobile} open={notebookOpen} onOpen={setNotebookOpen}/><NotebookAlerts chart={chart} mobile={mobile}/>{toast&&<div className="toast" role="status"><Check size={17}/>{toast}</div>}</div>;
}
function CloudStart(){
 const timing=useTimeSettings();
 const [first,setFirst]=useState<Chart|null>(null),[error,setError]=useState(''),[attempt,retry]=useState(0);
 useEffect(()=>{if(first||!error)return;const again=(e:Event)=>{if(shouldRetry(e,'chart'))retry(n=>n+1);};window.addEventListener(cloudRetryEvent,again);return()=>window.removeEventListener(cloudRetryEvent,again);},[first,error]);
 useEffect(()=>{
  if(first||!timing.sharedReady||timing.pending)return;
  const c=new AbortController();
  setError('');
  void Promise.resolve().then(()=>editionConfiguredChart(Date.now(),readQuestionDayPolicy(),timing.settings,timing.profile,c.signal)).then(chart=>{if(!c.signal.aborted)setFirst(chart);},e=>{if(!c.signal.aborted)setError(e instanceof Error?e.message:String(e));});
  return()=>c.abort();
 },[first,timing.key,timing.pending,timing.sharedReady,attempt]);
 if(first)return <App initialChart={first}/>;
 if(timing.pending&&timing.sharedReady)return <TimeSetup/>;
 return <main className="cloud-connect">{error?<><p role="alert">{error}</p><button type="button" onClick={()=>retry(n=>n+1)}>重新起盘</button><CloudConnectionButton/><CloudSuggestionButton/></>:<p role="status">正在从云端读取盘面…</p>}</main>;
}
createRoot(document.getElementById('root')!).render(<TimeProvider passive={isDesktopWidget&&!cloudEdition}><AiAnalysisProvider>{cloudEdition?<CloudGate><CloudRecovery/><CloudStart/><CloudSuggestions/></CloudGate>:isDesktopWidget?<DesktopWidget/>:<App/>}</AiAnalysisProvider></TimeProvider>);

