import {useEffect,useState} from 'react';
import type {ActionRole} from './scoring/chartFacts';
export const mechanicalRoleKey='qinglan-mechanical-role-confirmation-v1';
const changed='qinglan-mechanical-role-confirmation-change';
let fallback=false;
let readingActor:'client'|'master'='client';
const readingActorChanged='qinglan-mechanical-reading-actor';
export function publishMechanicalReadingActor(actor:'client'|'master'){
 if(readingActor===actor)return;readingActor=actor;window.dispatchEvent(new Event(readingActorChanged));
}
export function useMechanicalReadingActor(){
 const enabled=useMechanicalRoleConfirmation();
 const [actor,setActor]=useState(readingActor);
 useEffect(()=>{const sync=()=>setActor(readingActor);sync();window.addEventListener(readingActorChanged,sync);return()=>window.removeEventListener(readingActorChanged,sync);},[]);
 return mechanicalActor(enabled,actor);
}
export function readMechanicalRoleConfirmation(){try{return localStorage.getItem(mechanicalRoleKey)==='true';}catch{return fallback;}}
export function setMechanicalRoleConfirmation(enabled:boolean){
 fallback=enabled;try{localStorage.setItem(mechanicalRoleKey,String(enabled));}catch{}
 window.dispatchEvent(new Event(changed));
}
export function mechanicalActor(enabled:boolean,selected:ActionRole):'client'|'master'{return enabled&&selected==='master'?'master':'client';}
export function useMechanicalRoleConfirmation(){
 const [enabled,setEnabled]=useState(readMechanicalRoleConfirmation);
 useEffect(()=>{const sync=()=>setEnabled(readMechanicalRoleConfirmation());const storage=(e:StorageEvent)=>{if(e.key===mechanicalRoleKey||e.key===null)sync();};window.addEventListener(changed,sync);window.addEventListener('storage',storage);return()=>{window.removeEventListener(changed,sync);window.removeEventListener('storage',storage);};},[]);
 return enabled;
}
export function MechanicalRoleSettings(){
 const enabled=useMechanicalRoleConfirmation();
 return <div className="mechanical-role-settings"><label><input type="checkbox" aria-label="本地问事确认主客" checked={enabled} onChange={e=>setMechanicalRoleConfirmation(e.target.checked)}/>本地问事确认主客</label><p>默认关闭，本地目的按主动客方比较。开启后，可为本次问事选择主动或守待。AI问事始终根据具体问题判断主客。</p></div>;
}
