import type {Chart} from './domain';
import type {CanvasDesign} from './canvasModel';
import type {AiReport} from './ai/types';

/** Only display preferences travel with the projection. No API credentials or profile. */
export const projectionPreferenceKeys=[
 'qinglan-canvas-type','qinglan-square-type','qinglan-canvas-emoji','qinglan-zodiac-labels','qinglan-stem-titles',
 'qinglan-canvas-palette','qinglan-solid-fill','qinglan-solid-color','qinglan-life-reference','qinglan-life-stem',
 'qinglan-local-purpose-v1','qinglan-local-wealth-detail-v1','qinglan-scoring-system-v1','qinglan-qfdk-purpose-v1',
 'qinglan-mechanical-lights-v1','qinglan-purpose-gold-v1','qinglan-purpose-gold-motion-v1','qinglan-great-fortune-direction-v1',
 'qinglan-ai-lights-v1',
] as const;
export interface DesktopProjectionSession {
 version:1;chart:Chart;design:CanvasDesign;mode:'base'|'teach'|'demo'|'live';live:boolean;actor:'client'|'master';
 preferences:Record<string,string|null>;analysis:{source:'local'|'ai';report:AiReport|null};
}
export function projectionPreferences(storage:Storage){
 const keys=[...projectionPreferenceKeys,...Object.keys(storage).filter(key=>key.startsWith('qinglan-local-detail-v23-'))];
 return Object.fromEntries(keys.map(key=>[key,storage.getItem(key)]));
}
export function applyProjectionPreferences(storage:Storage,session:DesktopProjectionSession){
 for(const [key,value] of Object.entries(session.preferences)){
  if(!projectionPreferenceKeys.some(allowed=>allowed===key)&&!key.startsWith('qinglan-local-detail-v23-'))continue;
  if(value===null)storage.removeItem(key);else storage.setItem(key,value);
 }
}
export function needsProjectionBackground(state:{ownerKind?:string;ownerSeenAt?:number;session?:DesktopProjectionSession;projection?:{nextBoundary?:string}},now=Date.now()){
 if(!state.session)return false;
 return state.ownerKind==='background'||!state.ownerSeenAt||now-state.ownerSeenAt>=6000||state.session.live&&now>Date.parse(state.projection?.nextBoundary||'')+10000;
}
