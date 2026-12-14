import {useCanvasPreferences} from '../canvasPreferences';
import {useSyncExternalStore} from 'react';
import {purposeProfiles,detailsFor,type PurposeId,type PurposeVariant} from './purposes.mjs';
export const purposePreferenceKey='qinglan-local-purpose-v1';
export const purposeDetailPreferenceKey='qinglan-local-wealth-detail-v1';
const changed='qinglan-local-purpose-change';
// Defaults are read-time fallbacks. Storage may contain a valid pre-migration category.
const detailKey=(purpose:PurposeId)=>purpose==='wealth'?purposeDetailPreferenceKey:'qinglan-local-detail-v23-'+purpose;
const valid=(value:unknown):value is PurposeId=>purposeProfiles.some(p=>p.id===value);
const validDetail=(v:unknown,p:PurposeId):v is PurposeVariant=>detailsFor(p).some(d=>d.id===v);
const unsaved=new Map<string,string>();
function read(key:string){
 if(unsaved.has(key))return unsaved.get(key);
 try{return localStorage.getItem(key);}catch{return null;}
}
function write(key:string,value:string){
 try{localStorage.setItem(key,value);unsaved.delete(key);return true;}
 catch{unsaved.set(key,value);return false;}
}
export function readLocalPurpose():PurposeId{
 const value=read(purposePreferenceKey);
 return value!=='debt'&&valid(value)?value:'wealth';
}
export function readLocalDetail(purpose:PurposeId=readLocalPurpose()):PurposeVariant{
 const value=read(detailKey(purpose));
 if(purpose==='wealth'&&read(purposePreferenceKey)==='debt')return 'debt';
 return validDetail(value,purpose)?value:'general';
}
function publish(){window.dispatchEvent(new Event(changed));}
export function setLocalPurpose(purpose:PurposeId){
 if(purpose==='debt')return setLocalRoute('wealth','debt');
 if(!valid(purpose))return;
 if(read(purposePreferenceKey)==='debt')write(purposeDetailPreferenceKey,'debt');
 write(purposePreferenceKey,purpose);
 publish();
}
export function setLocalDetail(purpose:PurposeId,value:PurposeVariant){
 if(!validDetail(value,purpose))return;
 if(purpose==='wealth'&&read(purposePreferenceKey)==='debt')return setLocalRoute(purpose,value);
 write(detailKey(purpose),value);
 publish();
}
export function setLocalRoute(purpose:PurposeId,variant:PurposeVariant){
 if(purpose==='debt'){purpose='wealth';variant='debt';}
 if(!valid(purpose)||!validDetail(variant,purpose))return;
 // Never persist a new category paired with a stale detail on a failed write.
 if(write(detailKey(purpose),variant))write(purposePreferenceKey,purpose);
 else unsaved.set(purposePreferenceKey,purpose);
 publish();
}
function subscribe(notify:()=>void){
 const storage=(event:StorageEvent)=>{
  const key=event.key;
  if(key===null)unsaved.clear();
  else if(key===purposePreferenceKey||key===purposeDetailPreferenceKey||key.startsWith('qinglan-local-detail-v23-'))unsaved.delete(key);
  else return;
  notify();
 };
 window.addEventListener(changed,notify);window.addEventListener('storage',storage);
 return()=>{window.removeEventListener(changed,notify);window.removeEventListener('storage',storage);};
}
export function useLocalPurpose(){
 const source=useCanvasPreferences();
 const readPurpose=()=>{
  if(!source.readOnly)return readLocalPurpose();
  const value=source.getItem(purposePreferenceKey);
  return value!=='debt'&&valid(value)?value:'wealth';
 };
 return [useSyncExternalStore(subscribe,readPurpose,()=> 'wealth' as PurposeId),setLocalPurpose] as const;
}
export function useLocalPurposeDetail(purpose:PurposeId){
 const source=useCanvasPreferences();
 const readDetail=()=>{
  if(!source.readOnly)return readLocalDetail(purpose);
  if(source.getItem(purposePreferenceKey)==='debt'&&purpose==='wealth')return 'debt';
  const value=source.getItem(detailKey(purpose));return validDetail(value,purpose)?value:'general';
 };
 return [useSyncExternalStore(subscribe,readDetail,()=> 'general' as PurposeVariant),(v:PurposeVariant)=>setLocalDetail(purpose,v)] as const;
}
