import {useCallback,useEffect,useRef,useState} from 'react';
import type {Chart} from '../domain';
import {isQinglanNative,nativeRequest} from './nativeBridge';
import {captureMapCompass,type MapCompassCapture} from './captureMapCompass';
import {readMapState,relativeMapPosition,type MapCandidate,type MapState} from './mapGeometry';
import './mobile.css';
export interface MapPanelProps {chart:Chart;source:'ai'|'local';bestDirections?:number[];analysisKey?:string;onCandidatesChange?:(places:MapCandidate[])=>void;captureCompass?:()=>Promise<string|MapCompassCapture>;}
export function MapPanel({chart,source,bestDirections=[],analysisKey='',onCandidatesChange,captureCompass=captureMapCompass}:MapPanelProps){
 const [state,setState]=useState<MapState>(()=>readMapState()),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [mapOpen,setMapOpen]=useState(false),[refreshRequest,setRefreshRequest]=useState(0),updateSerial=useRef(0);
 useEffect(()=>{onCandidatesChange?.(state.candidates);},[state.candidates,onCandidatesChange]);
 useEffect(()=>{const receive=(event:Event)=>{const value=(event as CustomEvent<MapState>).detail;if(!value||!Array.isArray(value.candidates))return;setState(value);setMapOpen(value.open===true);localStorage.setItem('qinglan-map-state-v1',JSON.stringify({...value,open:undefined,refreshRequested:undefined}));if(value.refreshRequested){window.dispatchEvent(new Event('qinglan-force-chart-refresh'));setRefreshRequest(value=>value+1);}};window.addEventListener('qinglan-map-change',receive);return()=>window.removeEventListener('qinglan-map-change',receive);},[]);
 const payload=useCallback(async()=>{const capture=await captureCompass();const place=chart.timeBasis?.place;return {source,bestDirections,...(typeof capture==='string'?{overlayDataUrl:capture}:capture),northOffsetDeg:180,chartTime:chart.inputTime,chartFingerprint:chart.fingerprint,timeZone:chart.timeBasis?.place?.zone||chart.timeZone,pivot:state.pivot,candidates:state.candidates,place:place?.latitude!==undefined?{name:place.name,latitude:place.latitude,longitude:place.longitude,coordinateSystem:'WGS84'}:undefined};},[chart,source,bestDirections,captureCompass,state.pivot,state.candidates]);
 const latestPayload=useRef(payload);latestPayload.current=payload;
 const open=async()=>{setBusy(true);setError('');try{await nativeRequest('map.open',await latestPayload.current());setMapOpen(true);}catch(error){setError(error instanceof Error?error.message:'地图未能打开');}finally{setBusy(false);}};
 const bestKey=bestDirections.join(',');
 useEffect(()=>{if(!mapOpen||!isQinglanNative())return;const serial=++updateSerial.current;let stopped=false;const update=async()=>{try{const value=await latestPayload.current();if(!stopped&&serial===updateSerial.current)await nativeRequest('map.update',value);}catch{/* Native map retains its explicitly dated snapshot; the update button returns to the full board. */}};const timer=setTimeout(()=>void update(),100);return()=>{stopped=true;clearTimeout(timer);};},[chart.fingerprint,source,bestKey,analysisKey,mapOpen]);
 useEffect(()=>{if(!refreshRequest)return;let stopped=false;const refresh=async()=>{setBusy(true);setError('');for(let attempt=0;attempt<20&&!stopped;attempt++){await new Promise(resolve=>setTimeout(resolve,200));try{const value=await latestPayload.current();if(stopped)return;await nativeRequest('map.open',value);setMapOpen(true);setBusy(false);return;}catch(error){if(attempt===19){setError(error instanceof Error?error.message:'宫盘仍在准备，请落位后打开地图');setBusy(false);}}}};void refresh();return()=>{stopped=true;};},[refreshRequest]);
 return <section className="mobile-map-panel" aria-label="地图套盘"><div className="mobile-map-heading"><strong>地图套盘</strong><span>{source==='ai'?'AI 解读':'机械分析'}</span><button type="button" onClick={()=>void open()} disabled={busy||!isQinglanNative()}>{busy?'准备宫盘…':'打开地图'}</button></div>
 {!isQinglanNative()&&<p>地图套盘在青岚 Android App 中打开，可选立极点并把候选地点带入问答。</p>}
 {state.pivot&&<p>立极点：{state.pivot.latitude.toFixed(5)}，{state.pivot.longitude.toFixed(5)}。移动地图不改变此点。</p>}
 {!!state.candidates.length&&<ul>{state.candidates.map(item=>{let relative='';if(state.pivot){try{const result=relativeMapPosition(state.pivot,item);relative=` · ${result.direction} · 约${Math.round(result.distance)}米`;}catch{relative=' · 方位待核对';}}return <li key={item.id}>{item.name}{relative}<button type="button" aria-label={'移除'+item.name} onClick={()=>setState(value=>{const next={...value,candidates:value.candidates.filter(candidate=>candidate.id!==item.id)};localStorage.setItem('qinglan-map-state-v1',JSON.stringify(next));return next;})}>移除</button></li>;})}</ul>}
 {error&&<p role="alert">{error}</p>}
 </section>;
}
