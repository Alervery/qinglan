import {useEffect,useSyncExternalStore} from 'react';
import {isQinglanNative,subscribeNativeHeading,type NativeHeading} from './mobile/nativeBridge';

type DirectionMode='follow'|'locked'|'manual';
let settings:{mode:DirectionMode;manual:number}|undefined;
let reading:NativeHeading|null=null;
const settingsListeners=new Set<()=>void>(),readingListeners=new Set<()=>void>();
function getSettings(){if(!settings){try{const raw=JSON.parse(localStorage.getItem('qinglan-native-compass-v1')||'{}');settings={mode:['follow','locked','manual'].includes(raw.mode)?raw.mode:'follow',manual:Number.isFinite(raw.manual)?raw.manual:0};}catch{settings={mode:'follow',manual:0};}}return settings;}
function change(patch:Partial<ReturnType<typeof getSettings>>){settings={...getSettings(),...patch};try{localStorage.setItem('qinglan-native-compass-v1',JSON.stringify(settings));}catch{}settingsListeners.forEach(notify=>notify());}
const subscribeSettings=(notify:()=>void)=>{settingsListeners.add(notify);return()=>{settingsListeners.delete(notify);};};
const subscribeReading=(notify:()=>void)=>{readingListeners.add(notify);return()=>{readingListeners.delete(notify);};};
/** Always mounted beside the canvas; opening and closing Settings never owns the sensor stream. */
export function NativeCompassDriver({onHeading}:{onHeading:(heading:number|null)=>void}){
 const state=useSyncExternalStore(subscribeSettings,getSettings,getSettings);
 useEffect(()=>{
  if(!isQinglanNative())return;
  if(state.mode==='manual'){onHeading(state.manual);return;}
  if(state.mode==='locked'){if(reading&&Number.isFinite(reading.magneticHeading))onHeading(reading.magneticHeading);return;}
  let last=0;
  return subscribeNativeHeading(value=>{if(!value.error&&Number.isFinite(value.magneticHeading))onHeading(value.magneticHeading);const now=performance.now();if(value.error||now-last>160){last=now;reading=value;readingListeners.forEach(notify=>notify());}});
 },[state,onHeading]);
 useEffect(()=>()=>onHeading(null),[onHeading]);
 return null;
}
export function NativeCompassControl(){
 const state=useSyncExternalStore(subscribeSettings,getSettings,getSettings),value=useSyncExternalStore(subscribeReading,()=>reading,()=>null);
 return <section className="native-compass-control"><label>方向模式<select aria-label="罗盘方向模式" value={state.mode} onChange={e=>change({mode:e.target.value as DirectionMode})}><option value="follow">自动跟随</option><option value="locked">锁定当前方向</option><option value="manual">手动对向</option></select></label>{state.mode==='manual'&&<label>磁北角度<input aria-label="手动对向角度" type="number" min="0" max="359.9" step="0.1" value={state.manual} onChange={e=>change({manual:((Number(e.target.value)%360)+360)%360})}/></label>}<p>{state.mode==='locked'?'方向已锁定':state.mode==='manual'?'手动参考':value&&!value.error?`磁北 ${value.magneticHeading.toFixed(1)}°`:'正在读取方向'}{value?.trueHeading!==null&&value?.trueHeading!==undefined?` · 真北 ${value.trueHeading.toFixed(1)}°`:''}{value&&!value.error&&value.accuracy<2?' · 磁场精度较低，请远离金属后校准':''}</p>{value?.error&&<p role="alert">{value.error}</p>}<details><summary>方向与校准</summary><p>平放手机，远离磁铁和金属。精度较低时缓慢画8字，再检查方向。罗盘测磁北；地图按真北对齐，二者分别标明。</p></details></section>;
}
