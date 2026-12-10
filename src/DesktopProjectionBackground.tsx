import {useEffect,useState} from 'react';
import {AiAnalysisProvider} from './AiAnalysisContext';
import {PalaceCanvas} from './PalaceCanvas';
import {applyProjectionPreferences,type DesktopProjectionSession} from './desktopProjectionSession';

/** Reuse the original renderer while its PC tab is closed or asleep. */
export default function DesktopProjectionBackground({session,revision}:{session:DesktopProjectionSession;revision:number}){
 const [ready,setReady]=useState(false);
 useEffect(()=>{
  applyProjectionPreferences(localStorage,session);
  localStorage.setItem('qinglan-solid-skin-applied-v1','1');
  localStorage.setItem('qinglan-solid-white-default-v1','1');
  setReady(true);
 },[session]);
 return <div className="desk-background-source" aria-hidden="true" inert>
  {ready&&<AiAnalysisProvider initial={{...session.analysis,chart:session.chart}}>
   <PalaceCanvas chart={session.chart} projectionSession={session} projectionRevision={revision}/>
  </AiAnalysisProvider>}
 </div>;
}
