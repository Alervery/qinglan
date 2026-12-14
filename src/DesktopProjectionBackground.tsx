import {useMemo} from 'react';
import {useLiveChart} from './useLiveChart';
import {computeChart} from './engine';
import {basisOptions} from './timeBasis';
import {AiAnalysisProvider} from './AiAnalysisContext';
import {PalaceCanvas} from './PalaceCanvas';
import {snapshotPreferences,PreferenceContext} from './canvasPreferences';
import type {DesktopProjectionSession} from './desktopProjectionSession';

/** Reuse the original renderer while its PC tab is closed or asleep. */
export default function DesktopProjectionBackground({session,revision}:{session:DesktopProjectionSession;revision:number}){
 const {value:chart}=useLiveChart({
  seed:session.chart,key:String(revision),enabled:session.live,fixedTime:false,
  calculate:ms=>computeChart(ms,session.chart.dayPolicy==='00'?'00':'23',Date.now(),undefined,basisOptions(session.chart.timeBasis))
 });
 const settings=useMemo(()=>snapshotPreferences(session.preferences),[session]);
 return <div className="desk-background-source" aria-hidden="true" inert>
  <PreferenceContext.Provider value={settings}>
  <AiAnalysisProvider initial={{...session.analysis,chart:session.chart}}>
   <PalaceCanvas chart={session.live?chart:session.chart} projectionSession={session} projectionRevision={revision}/>
  </AiAnalysisProvider>
  </PreferenceContext.Provider>
 </div>;
}
