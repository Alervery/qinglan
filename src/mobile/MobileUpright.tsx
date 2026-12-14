import {useCallback,useEffect,useMemo,useSyncExternalStore,useState,useRef,type ReactNode} from 'react';
import type {Chart} from '../domain';
import {useAiAnalysis,useCurrentAiReport} from '../AiAnalysisContext';
import {AiPalaceReading} from '../AiReportView';
import type {useCloudAnalysis} from '../cloud/useAnalysis';
import {PalaceReading,buildPalaceReadings} from '../PalaceReading';
import type {AiDisplayOptions} from '../ai/types';
import {purposeGold,isPlanPrimaryGold} from '../purposeGold';
import type {PurposeId,PurposeVariant} from '../scoring/purposes.mjs';
import type {ActionRole} from '../scoring/chartFacts';
import type {ScoringSystem,QfdkPurpose} from '../scoring/systemPreference';
import {isQinglanNative,nativeRequest,subscribeNativeHeading} from './nativeBridge';
import {UprightCompassView,type UprightPose} from './upright';
import type {UprightFeedbackState} from './upright/model';
import {uprightTargets,type UprightObservation} from './uprightTargets';
import {localUprightFavorable,localUprightReadings,aiUprightReadings,uprightAiTargetName,type CompleteUprightReading} from './uprightReadings';

const preferenceKey='qinglan-upright-enabled-v1',preferenceEvent='qinglan-upright-preference';
const readEnabled=()=>{try{return localStorage.getItem(preferenceKey)!=='false';}catch{return true;}};
const subscribePreference=(notify:()=>void)=>{window.addEventListener(preferenceEvent,notify);window.addEventListener('storage',notify);return()=>{window.removeEventListener(preferenceEvent,notify);window.removeEventListener('storage',notify);};};
const changeEnabled=(value:boolean)=>{try{localStorage.setItem(preferenceKey,String(value));}catch{}window.dispatchEvent(new Event(preferenceEvent));};

export function UprightModeSetting(){
 const enabled=useSyncExternalStore(subscribePreference,readEnabled,()=>true);
 return <label className="app-label-toggle"><input type="checkbox" aria-label="竖持方位阅读" checked={enabled} onChange={event=>changeEnabled(event.target.checked)}/>竖起手机自动进入方位阅读</label>;
}
export function UprightModeToggle(){
 const enabled=useSyncExternalStore(subscribePreference,readEnabled,()=>true);
 return <button type="button" className="mobile-upright-toggle" aria-label="竖持阅读开关" aria-pressed={enabled} title={enabled?'已启用，竖起手机进入方位阅读':'点击启用竖持方位阅读'} onClick={()=>changeEnabled(!enabled)}><i aria-hidden="true"/>竖持</button>;
}
const subscribePose=(receive:(pose:UprightPose)=>void)=>subscribeNativeHeading(value=>receive({
 heading:value.uprightMagneticHeading??null,tilt:value.screenTilt??null,
 valid:!value.error&&value.accuracy>=2&&Number.isFinite(value.uprightMagneticHeading)&&Number.isFinite(value.screenTilt)
}));
const subscribeLights=(notify:()=>void)=>{window.addEventListener('qinglan-light-preference',notify);window.addEventListener('storage',notify);return()=>{window.removeEventListener('qinglan-light-preference',notify);window.removeEventListener('storage',notify);};};
const lightSnapshot=()=>JSON.stringify(['qinglan-mechanical-lights-v1','qinglan-ai-lights-v1','qinglan-purpose-gold-v1','qinglan-great-fortune-direction-v1'].map(k=>localStorage.getItem(k)));
const stopFeedback=()=>{if(isQinglanNative())void nativeRequest('direction.feedback.stop').catch(()=>{});};

export function MobileUpright({enabled,covered=false,onAsk,chart,purpose,variant,actor,system,qfdkPurpose,remote,display,bestDirections,onModeChange,timeControls,settingsControls}:{
 covered?:boolean;onAsk?:()=>void;remote?:ReturnType<typeof useCloudAnalysis>;
 timeControls?:ReactNode;settingsControls?:ReactNode;enabled:boolean;chart:Chart;purpose:PurposeId;variant:PurposeVariant;actor:ActionRole;system:ScoringSystem;qfdkPurpose:QfdkPurpose;
 display:AiDisplayOptions;bestDirections:readonly number[];onModeChange?:(active:boolean)=>void;
}){
 const preference=useSyncExternalStore(subscribePreference,readEnabled,()=>true),analysis=useAiAnalysis(),report=useCurrentAiReport(chart);
 const [viewActive,setViewActive]=useState(false),requested=useRef('');
 const available=enabled&&preference&&isQinglanNative(),source=analysis.source;
 const lightState=useSyncExternalStore(subscribeLights,lightSnapshot,()=>''),lights=useMemo(()=>{try{const [local,ai,gold,directions]=JSON.parse(lightState),settings=JSON.parse((source==='ai'?ai:local)||'{}');return {red:source==='ai'?settings.red!==false:settings.avoid!==false,gold:source==='ai'?settings.gold!==false:gold!=='false',directions:source==='ai'?settings.directions!==false:directions!=='false'};}catch{return {red:true,gold:true,directions:true};}},[lightState,source]);
 const local=useMemo(()=>available&&viewActive&&source==='local'?(remote===undefined?buildPalaceReadings(chart,purpose,actor,variant,system,qfdkPurpose):remote?.readings||null):null,[available,viewActive,source,chart,purpose,actor,variant,system,qfdkPurpose,remote]);
 const focus=useMemo(()=>{
  const values:UprightObservation[]=[];
  if(available&&viewActive&&source==='local'){
   const plan=remote===undefined?purposeGold(chart,purpose,variant,system,qfdkPurpose):remote?.gold;
   if(!plan)return values;
   for(const item of plan.items)if(isPlanPrimaryGold(plan,item.name,item.binding,item.palace))values.push({palaceId:item.palace,name:(item.binding==='heaven'?'天盘 ':item.binding==='earth'?'地盘 ':'')+item.name,branch:item.branch});
  }else if(source==='ai'&&report)for(const item of report.highlights.focus)values.push({palaceId:item.palaceId,name:uprightAiTargetName(item),branch:item.branch});
  return values;
 },[available,viewActive,source,chart,purpose,variant,system,qfdkPurpose,report,remote]);
 const favorable=useMemo(()=>!available?[]:source==='local'?localUprightFavorable(chart,actor):(report?.highlights.favorable||[]).map(item=>({palaceId:item.palaceId,name:uprightAiTargetName({...item,branch:undefined}),branch:item.branch})),[available,source,chart,actor,report]);
 const readings=useMemo(()=>!available||!viewActive||source==='local'&&!local?new Map<number,CompleteUprightReading>():source==='local'?localUprightReadings(chart,local!,purpose,variant,actor,favorable,focus):aiUprightReadings(chart,report,display,purpose,variant),[available,viewActive,source,local,chart,purpose,variant,actor,favorable,focus,report,display]);
 const danger=useMemo(()=>!lights.red?[]:source==='ai'?(report?.palaces||[]):[...readings].map(([palaceId,r])=>({palaceId,grade:r.grade})),[source,lights.red,report,readings]);
 const targets=useMemo(()=>uprightTargets(chart,source,lights.gold&&lights.directions?bestDirections:[],lights.gold?focus:[],{danger}),[chart,source,bestDirections,focus,lights,danger]);
 const renderReading=useCallback((palace:Chart['palaces'][number])=>source==='ai'?<AiPalaceReading chart={chart} palaceId={palace.id}/>:local?.get(palace.id)?<PalaceReading chart={chart} purpose={purpose} reading={local.get(palace.id)!}/>:null,[source,chart,local,purpose]);
 const modeChanged=useCallback((active:boolean)=>{setViewActive(active);onModeChange?.(active);if(!active)stopFeedback();},[onModeChange]);
 const feedbackChanged=useCallback((state:UprightFeedbackState)=>{if(!isQinglanNative())return;if(state.tone==='none'||!state.sound&&!state.haptic)stopFeedback();else void nativeRequest('direction.feedback',{...state}).catch(()=>{});},[]);
 useEffect(()=>()=>{onModeChange?.(false);stopFeedback();},[onModeChange]);
 const requestKey=chart.fingerprint+'|'+purpose+'|'+variant;
 useEffect(()=>{if(covered||!viewActive||source!=='ai'||report||analysis.request.busy||requested.current===requestKey)return;requested.current=requestKey;window.dispatchEvent(new CustomEvent('qinglan-ai-read-current',{detail:{automatic:true}}));},[covered,viewActive,source,report,requestKey,analysis.request.busy]);
 const aiStatus=source==='ai'&&!report?<div className="upright-ai-status" role="status">{analysis.request.busy?`AI正在解读中…${analysis.request.progress?' '+analysis.request.progress:''}`:analysis.request.error||'当前盘待解读，点击下方按钮开始。'}{!analysis.request.busy&&<button type="button" onClick={()=>window.dispatchEvent(new Event('qinglan-ai-read-current'))}>解读当前盘</button>}</div>:null;
 return <UprightCompassView covered={covered} onAsk={onAsk} timeControls={timeControls} settingsControls={settingsControls} aiStatus={aiStatus} enabled={available} chart={chart} source={source} targets={targets} subscribePose={subscribePose} readings={readings} renderReading={renderReading} onEnabledChange={changeEnabled} onSourceChange={analysis.setSource} onModeChange={modeChanged} onFeedbackStateChange={feedbackChanged}/>;
}
