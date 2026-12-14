import {useCanvasPreferences,type CanvasPreferences} from '../canvasPreferences';
import {useSyncExternalStore} from 'react';
export const scoringSystems=[{id:'qfdk',name:'qfdk 开源评分'},{id:'ocean',name:'ocean 开源评分'}] as const;
export type ScoringSystem=typeof scoringSystems[number]['id']|'comprehensive-beta';
export const scoringSystemKey='qinglan-scoring-system-v1';
const changed='qinglan-scoring-system-change';
let fallback:ScoringSystem='qfdk';
export function readScoringSystem(source?:CanvasPreferences):ScoringSystem{try{const v=(source??localStorage).getItem(scoringSystemKey);return scoringSystems.find(s=>s.id===v)?.id||fallback;}catch{return fallback;}}
export function setScoringSystem(v:ScoringSystem){if(!scoringSystems.some(s=>s.id===v))return;fallback=v;try{localStorage.setItem(scoringSystemKey,v);}catch{}window.dispatchEvent(new Event(changed));}
function subscribe(notify:()=>void){const storage=(e:StorageEvent)=>{if(e.key===scoringSystemKey||e.key===null){fallback='qfdk';notify();}};window.addEventListener(changed,notify);window.addEventListener('storage',storage);return()=>{window.removeEventListener(changed,notify);window.removeEventListener('storage',storage);};}
export function useScoringSystem(){const source=useCanvasPreferences();return useSyncExternalStore(subscribe,()=>readScoringSystem(source),()=> 'qfdk' as ScoringSystem);}
export const qfdkPurposes=['综合','事业','财运','婚姻','健康','学业','出行','失物'] as const;
export type QfdkPurpose=typeof qfdkPurposes[number];
const purposeKey='qinglan-qfdk-purpose-v1',purposeChanged='qinglan-qfdk-purpose-change';
let purposeFallback:QfdkPurpose='财运';
export function readQfdkPurpose(source?:CanvasPreferences):QfdkPurpose{try{const v=(source??localStorage).getItem(purposeKey);return qfdkPurposes.find(p=>p===v)||purposeFallback;}catch{return purposeFallback;}}
export function setQfdkPurpose(v:QfdkPurpose){if(!qfdkPurposes.includes(v))return;purposeFallback=v;try{localStorage.setItem(purposeKey,v);}catch{}window.dispatchEvent(new Event(purposeChanged));}
export function useQfdkPurpose(){const source=useCanvasPreferences();return useSyncExternalStore(notify=>{const storage=(e:StorageEvent)=>{if(e.key===purposeKey||e.key===null){purposeFallback='财运';notify();}};window.addEventListener(purposeChanged,notify);window.addEventListener('storage',storage);return()=>{window.removeEventListener(purposeChanged,notify);window.removeEventListener('storage',storage);};},()=>readQfdkPurpose(source),()=> '财运' as QfdkPurpose);}
