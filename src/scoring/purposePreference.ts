import {useSyncExternalStore} from 'react';
import {purposeProfiles,detailsFor,type PurposeId,type PurposeVariant} from './purposes.mjs';
export const purposePreferenceKey='qinglan-local-purpose-v1';
export const purposeDetailPreferenceKey='qinglan-local-wealth-detail-v1';
const changed='qinglan-local-purpose-change';
try{if(localStorage.getItem('qinglan-default-wealth-20261030')!=='1'){localStorage.setItem(purposePreferenceKey,'wealth');localStorage.setItem(purposeDetailPreferenceKey,'general');localStorage.setItem('qinglan-ai-purpose-v1',JSON.stringify({purpose:'wealth',variant:'general'}));localStorage.setItem('qinglan-qfdk-purpose-v1','财运');localStorage.setItem('qinglan-default-wealth-20261030','1');}}catch{}
let fallback:PurposeId='wealth';
let unsaved:PurposeId|null=null;
let detailFallback:PurposeVariant='general',unsavedDetail:PurposeVariant|null=null;
const validDetail=(v:unknown,purpose:PurposeId='wealth'):v is PurposeVariant=>detailsFor(purpose).some(d=>d.id===v);
const detailMemory=new Map<PurposeId,PurposeVariant>();
const unsavedDetails=new Map<PurposeId,PurposeVariant>();
const detailKey=(p:PurposeId)=>p==='wealth'?purposeDetailPreferenceKey:'qinglan-local-detail-v23-'+p;
const valid=(value:unknown):value is PurposeId=>purposeProfiles.some(p=>p.id===value);
export function readLocalPurpose():PurposeId{
 if(unsaved)return unsaved;
 try{const value=localStorage.getItem(purposePreferenceKey);return value==='debt'?'wealth':valid(value)?value:fallback;}catch{return fallback;}
}
export function setLocalPurpose(value:PurposeId){
 if(!valid(value))return;
 if(value==='debt'){setLocalDetail('wealth','debt');value='wealth';}
 fallback=value;
 try{localStorage.setItem(purposePreferenceKey,value);unsaved=null;}catch{unsaved=value;}
 window.dispatchEvent(new Event(changed));
}
export function readLocalDetail(purpose:PurposeId=readLocalPurpose()):PurposeVariant{
 if(purpose!=='wealth'){
  if(unsavedDetails.has(purpose))return unsavedDetails.get(purpose)!;
  try{const v=localStorage.getItem(detailKey(purpose));return validDetail(v,purpose)?v:detailMemory.get(purpose)||'general';}catch{return detailMemory.get(purpose)||'general';}
 }
 if(unsavedDetail)return unsavedDetail;
 try{const v=localStorage.getItem(purposeDetailPreferenceKey);if(validDetail(v))return v;if(localStorage.getItem(purposePreferenceKey)==='debt')return 'debt';return detailFallback;}catch{return detailFallback;}
}
export function setLocalDetail(purpose:PurposeId,value:PurposeVariant){
 if(!validDetail(value,purpose))return;
 if(purpose!=='wealth'){
  detailMemory.set(purpose,value);
  try{localStorage.setItem(detailKey(purpose),value);unsavedDetails.delete(purpose);}catch{unsavedDetails.set(purpose,value);}
  window.dispatchEvent(new Event(changed));return;
 }
 detailFallback=value;
 try{localStorage.setItem(purposeDetailPreferenceKey,value);unsavedDetail=null;}catch{unsavedDetail=value;}
 window.dispatchEvent(new Event(changed));
}
/** Category changes can select a detail belonging to another scoring purpose. */
export function setLocalRoute(purpose:PurposeId,variant:PurposeVariant){
 if(purpose==='debt'){purpose='wealth';variant='debt';}
 if(!valid(purpose)||!validDetail(variant,purpose))return;
 fallback=purpose;
 try{localStorage.setItem(purposePreferenceKey,purpose);unsaved=null;}catch{unsaved=purpose;}
 if(purpose==='wealth'){
  detailFallback=variant;try{localStorage.setItem(purposeDetailPreferenceKey,variant);unsavedDetail=null;}catch{unsavedDetail=variant;}
 }else{
  detailMemory.set(purpose,variant);try{localStorage.setItem(detailKey(purpose),variant);unsavedDetails.delete(purpose);}catch{unsavedDetails.set(purpose,variant);}
 }
 window.dispatchEvent(new Event(changed));
}
function subscribe(notify:()=>void){
 const storage=(e:StorageEvent)=>{if(e.key===purposePreferenceKey||e.key===null){fallback='wealth';unsaved=null;}if(e.key===purposeDetailPreferenceKey||e.key===null){detailFallback='general';unsavedDetail=null;}if(e.key?.startsWith('qinglan-local-detail-v23-')||e.key===null){detailMemory.clear();unsavedDetails.clear();}if(e.key===purposePreferenceKey||e.key===purposeDetailPreferenceKey||e.key?.startsWith('qinglan-local-detail-v23-')||e.key===null)notify();};
 window.addEventListener(changed,notify);window.addEventListener('storage',storage);
 return()=>{window.removeEventListener(changed,notify);window.removeEventListener('storage',storage);};
}
export function useLocalPurpose(){return [useSyncExternalStore(subscribe,readLocalPurpose,()=> 'wealth' as PurposeId),setLocalPurpose] as const;}
export function useLocalPurposeDetail(purpose:PurposeId){return [useSyncExternalStore(subscribe,()=>readLocalDetail(purpose),()=> 'general' as PurposeVariant),(v:PurposeVariant)=>setLocalDetail(purpose,v)] as const;}
