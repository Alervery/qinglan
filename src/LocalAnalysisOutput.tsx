import {useScoringSystem,useQfdkPurpose} from './scoring/systemPreference';
import {useEffect,useMemo,useState} from 'react';
import type {Chart} from './domain';
import type {ActionRole} from './scoring/chartFacts';
import {scoreCurrentChart,type ScoreReport} from './scoring/runtime';
import {useLocalPurpose,useLocalPurposeDetail} from './scoring/purposePreference';
import {effectivePurpose} from './scoring/purposes.mjs';
import {buildPalaceReadings} from './PalaceReading';
import {buildFocusReading} from './scoring/focusReading';
import {palaceVerdict} from './scoring/verdict';
import {ScoreBreakdown} from './ScoreBreakdown';
import {formatTime} from './engine';
import type {TimeOptions} from './timeBasis';
import {cloudEdition,cloudOrigin,cloudRequest,cloudAnalysisInput} from './cloud/client';
import {useCloudAnalysis} from './cloud/useAnalysis';
export function LocalAnalysisOutput({chart,actor,base,report,revision,onFocus,onReplay}:{chart:Chart;actor:ActionRole;base:boolean;report?:ScoreReport|null;revision:number;onFocus:(id:number)=>void;onReplay?:(ms:number,options?:TimeOptions)=>void}){
 const system=useScoringSystem(),qfdkPurpose=useQfdkPurpose();
 const [purpose]=useLocalPurpose(),[variant]=useLocalPurposeDetail(purpose),name=effectivePurpose(purpose,variant).name;
 const fromCloud=cloudEdition&&!!cloudOrigin(chart),selection={system,qfdkPurpose,purpose,variant,actor};
 const cloud=useCloudAnalysis(chart,{purpose,variant,actor,system,qfdkPurpose},!base);
 const current=useMemo(()=>base||chart.timeBasis?.scene==='birth'?[]:fromCloud?[...(cloud?.readings.values()||[])]:[...buildPalaceReadings(chart,purpose,actor,variant,system,qfdkPurpose).values()],[chart,purpose,actor,variant,base,revision,system,qfdkPurpose,fromCloud,cloud]);
 const range=report?.scope==='range'&&(report.system||'comprehensive-beta')===system&&(system!=='qfdk'||report.qfdkPurpose===qfdkPurpose)&&report.purpose===purpose&&report.variant===variant?report:null;
 const [limit,setLimit]=useState(24),[exportBusy,setExportBusy]=useState(false),[exportError,setExportError]=useState('');
 useEffect(()=>setLimit(24),[range?.start,range?.end,purpose,variant]);
 const lead=range?buildFocusReading(range.directions.filter(r=>r.start===range.start),purpose,variant).lead:current.length?buildFocusReading(current.map(r=>({facts:r.facts,calculation:r.score})),purpose,variant).lead:'';
 const exportReport=async()=>{
  if(base||chart.timeBasis?.scene==='birth'||exportBusy)return;
  setExportBusy(true);setExportError('');
  try{
   const value=range?.directionCount!==undefined?await cloudRequest<ScoreReport>('range-export',{...selection,start:Date.parse(range.start),end:Date.parse(range.end),dayPolicy:range.dayPolicy,timeOptions:range.timeOptions}):
    range||(fromCloud?await cloudRequest<ScoreReport>('score',cloudAnalysisInput(chart,selection)):scoreCurrentChart(chart,actor,purpose,variant,undefined,selection));
   const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));a.href=url;a.download='qinglan-score-'+value.start.slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch(e){setExportError(e instanceof Error?e.message:String(e));}
  finally{setExportBusy(false);}
 };
 return <div className="local-analysis-output" data-testid="local-analysis-output" data-purpose={purpose} data-variant={variant} data-analysis-revision={revision} data-fingerprint={chart.fingerprint}>
 <div className="local-analysis-heading"><b>{name}</b><span>{actor==='master'?'守待':'主动'} · {range?'所选日期 · '+range.windows+'个时段':'当前盘'}{revision?' · 已更新':''}</span>{!base&&chart.timeBasis?.scene!=='birth'&&<button type="button" disabled={exportBusy} onClick={()=>void exportReport()}>{exportBusy?'正在导出…':'导出明细'}</button>}</div>
 {exportError&&<p role="alert">{exportError}</p>}
 {range?.directionCount!==undefined&&<p>先显示排序靠前的 {range.directions.length} 项，共 {range.directionCount} 项。可导出全部明细。</p>}
 {base?<p>本位底图保留固定位置；切换实时模式或变化演示后，按本局解读。</p>:chart.timeBasis?.scene==='birth'?<p>出生盘不套本次问事评分；切换问事盘后显示本地解读。</p>:<>
 <p className="local-analysis-lead">{lead}</p>
 {range?<><p>以下是所选日期的结果；画布与金光仍按当前时刻显示，打开对应时盘后一起更新。</p><ol>{range.directions.slice(0,limit).map(r=><li key={r.id}><button className="local-palace-link" onClick={()=>onReplay?.(Date.parse(r.start),range.timeOptions)}>{r.direction} · {formatTime(r.start,range.timeOptions?.place?.zone||chart.timeZone)}</button><span>{palaceVerdict(r.calculation,r.facts.actor).label}</span><ScoreBreakdown facts={r.facts} score={r.calculation}/><p>{r.facts.star}、{r.facts.door}、{r.facts.deity}，天{r.facts.sky}加地{r.facts.earth}。{r.calculation.assessment?.effects.filter(e=>e.kind==='conditionalRestriction').map(e=>e.reason).join('；')}</p></li>)}</ol>{limit<range.directions.length&&<button type="button" className="local-more-times" onClick={()=>setLimit(v=>v+24)}>更多时辰与方位</button>}</>:<ol>{current.map(r=><li key={r.facts.id} data-analysis-palace={r.facts.id}><div className="local-palace-heading"><button className="local-palace-link" type="button" onClick={()=>onFocus(r.facts.id)}>{r.facts.direction} · {r.facts.door}</button><span data-tone={r.verdict.tone}>{r.verdict.label}</span><ScoreBreakdown facts={r.facts} score={r.score}/></div><p>{r.summary}</p></li>)}</ol>}
 </>}
 </div>;
}
