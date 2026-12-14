import {useCallback,useEffect,useRef,useState} from 'react';
import type {Chart} from '../domain';
import {isQinglanNative,nativeRequest} from './nativeBridge';
import {captureMapCompass,type MapCompassCapture} from './captureMapCompass';
import {readMapState,relativeMapPosition,type MapCandidate,type MapState} from './mapGeometry';
import './mobile.css';
export interface MapPanelProps {chart:Chart;source:'ai'|'local';bestDirections?:number[];analysisKey?:string;layoutKey?:string;onCandidatesChange?:(places:MapCandidate[])=>void;captureCompass?:()=>Promise<string|MapCompassCapture>;}
export function MapPanel({chart,source,bestDirections=[],analysisKey='',layoutKey='',onCandidatesChange,captureCompass=captureMapCompass}:MapPanelProps){
 const [state,setState]=useState<MapState>(()=>readMapState()),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [mapOpen,setMapOpen]=useState(false),[refreshRequest,setRefreshRequest]=useState(0),published=useRef('');
 const version=[chart.fingerprint,chart.inputTime,source,analysisKey,bestDirections.join(','),layoutKey].join('|');
 const current=useRef(version);current.current=version;
 useEffect(()=>{onCandidatesChange?.(state.candidates);},[state.candidates,onCandidatesChange]);
 useEffect(()=>{const receive=(event:Event)=>{const value=(event as CustomEvent<MapState>).detail;if(!value||!Array.isArray(value.candidates))return;setState(value);setMapOpen(value.open===true);if(!value.open)published.current='';try{localStorage.setItem('qinglan-map-state-v1',JSON.stringify({...value,open:undefined,refreshRequested:undefined}));}catch{setError('本机地点暂时无法保存');}if(value.refreshRequested){window.dispatchEvent(new Event('qinglan-force-chart-refresh'));setRefreshRequest(value=>value+1);}};window.addEventListener('qinglan-map-change',receive);return()=>window.removeEventListener('qinglan-map-change',receive);},[]);
 const payload=useCallback(async()=>{const capture=await captureCompass();const place=chart.timeBasis?.place;return {source,bestDirections,...(typeof capture==='string'?{overlayDataUrl:capture}:capture),northOffsetDeg:180,chartTime:chart.inputTime,chartFingerprint:chart.fingerprint,timeZone:chart.timeBasis?.place?.zone||chart.timeZone,pivot:state.pivot,candidates:state.candidates,place:place?.latitude!==undefined?{name:place.name,latitude:place.latitude,longitude:place.longitude,coordinateSystem:'WGS84'}:undefined};},[chart,source,bestDirections,captureCompass,state.pivot,state.candidates]);
 const latestPayload=useRef(payload);latestPayload.current=payload;
 const load=async(method:'map.open'|'map.update',cancelled:()=>boolean=()=>false)=>{
  const key=current.current;
  const value=await latestPayload.current();
  if(cancelled())return;
  if(current.current!==key)throw Error('盘面正在变化，请在落位后打开地图');
  const reply=await nativeRequest<{updated?:boolean}>(method,value);
  if(cancelled()||reply?.updated===false)return;
  published.current=key;
  if(method==='map.open')setMapOpen(true);
 };
 const open=async()=>{
  if(busy)return;
  setBusy(true);setError('');
  try{await load('map.open');}
  catch(error){setError(error instanceof Error?error.message:'地图未能打开');}
  finally{setBusy(false);}
 };
 useEffect(()=>{
  if(!mapOpen||!isQinglanNative()||version===published.current)return;
  let stopped=false;
  const timer=setTimeout(()=>{
   if(version===published.current)return;
   void load('map.update',()=>stopped).catch(()=>{
    if(!stopped)setError('地图保留上次盘面，请点击“更新盘面”重试');
   });
  },140);
  return()=>{stopped=true;clearTimeout(timer);};
 },[version,mapOpen]);
 useEffect(()=>{
  if(!refreshRequest)return;
  let stopped=false;
  const refresh=async()=>{
   setBusy(true);setError('');
   for(let attempt=0;attempt<20&&!stopped;attempt++){
    await new Promise(resolve=>setTimeout(resolve,200));if(stopped)return;
    try{await load('map.open',()=>stopped);break;}
    catch(error){
     if(attempt===19&&!stopped)setError(error instanceof Error?error.message:'宫盘仍在准备，请落位后打开地图');
    }
   }
   if(!stopped)setBusy(false);
  };
  void refresh();
  return()=>{stopped=true;};
 },[refreshRequest]);
 return <section className="mobile-map-panel" aria-label="地图套盘"><div className="mobile-map-heading"><strong>地图套盘</strong><span>{source==='ai'?'AI 解读':'机械分析'}</span><button type="button" onClick={()=>void open()} disabled={busy||!isQinglanNative()}>{busy?'准备宫盘…':'打开地图'}</button></div>
 {!isQinglanNative()&&<p>地图套盘在青岚 Android App 中打开，可选立极点并把候选地点带入问答。</p>}
 {state.pivot&&<p>立极点：{state.pivot.latitude.toFixed(5)}，{state.pivot.longitude.toFixed(5)}。移动地图不改变此点。</p>}
 {!!state.candidates.length&&<ul>{state.candidates.map(item=>{let relative='';if(state.pivot){try{const result=relativeMapPosition(state.pivot,item);relative=` · ${result.direction} · 约${Math.round(result.distance)}米`;}catch{relative=' · 方位待核对';}}return <li key={item.id}>{item.name}{relative}<button type="button" aria-label={'移除'+item.name} onClick={()=>setState(value=>{const next={...value,candidates:value.candidates.filter(candidate=>candidate.id!==item.id)};localStorage.setItem('qinglan-map-state-v1',JSON.stringify(next));return next;})}>移除</button></li>;})}</ul>}
 {error&&<p role="alert">{error}</p>}
 </section>;
}
