import {useEffect,useMemo,useRef,useState} from 'react';
import {birthReference} from './birthReference';
import {readPersonProfile,readTimeSettings,resolveTimeInput,profileKey,emptyPersonProfile,type PersonProfileData,type TimeSettings} from './timeSettingsStore';
import {backupBrowserSettings,hasProfileData,SharedSettingsClient,type SharedSettings} from './sharedLocalSettings';
import {cloudEdition} from './cloud/client';
import {nativeAiAvailable} from './ai/client';
const settingsKey='qinglan-time-settings-v1';
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
export function useSharedTimeSettings(){
 const [profile,setProfileState]=useState(readPersonProfile),[settings,setSettingsState]=useState(readTimeSettings);
 const [sharedReady,setSharedReady]=useState(false),[sharedBusy,setSharedBusy]=useState(false),[sharedStatus,setSharedStatus]=useState('正在读取本机统一资料…'),[storageError,setStorageError]=useState('');
 const [client]=useState(()=>new SharedSettingsClient(undefined,cloudEdition&&!nativeAiAvailable()));
 const remote=useRef<SharedSettings|null>(null),ready=useRef(false),profileDirty=useRef(false),profileGeneration=useRef(0),profileRevision=useRef(0),settingsRevision=useRef(0);
 const profileNow=useRef(profile),settingsNow=useRef(settings),savingProfile=useRef(false),settingsPending=useRef(0),settingsConflict=useRef(false),settingsQueue=useRef(Promise.resolve());
 const initial=useRef({profile,settings});
 const cache=(key:string,value:unknown)=>{try{backupBrowserSettings(localStorage);const text=JSON.stringify(value);if(localStorage.getItem(key)!==text)localStorage.setItem(key,text);return true;}catch{setStorageError('本机资料仍有效，但此浏览器缓存未能保存。');return false;}};
 const accept=(incoming:SharedSettings,force=false)=>{
  const old=remote.current;
  // A slow earlier read must not roll back a newer successful save.
  const data:SharedSettings={version:1,profile:(old?.profile?.revision||0)>(incoming.profile?.revision||0)?old!.profile:incoming.profile,settings:(old?.settings?.revision||0)>(incoming.settings?.revision||0)?old!.settings:incoming.settings};remote.current=data;
  if(data.profile&&(!profileDirty.current||force||same(profileNow.current,data.profile.value))){
   cache(profileKey,data.profile.value);
   if(!same(profileNow.current,data.profile.value)){profileNow.current=data.profile.value;setProfileState(data.profile.value);}
   profileRevision.current=data.profile.revision;profileDirty.current=false;
  }
  if(data.settings&&((!settingsPending.current&&!settingsConflict.current)||force)){
   cache(settingsKey,data.settings.value);
   if(!same(settingsNow.current,data.settings.value)){settingsNow.current=data.settings.value;setSettingsState(data.settings.value);}
   settingsRevision.current=data.settings.revision;settingsConflict.current=false;
  }
  const conflict=settingsConflict.current||profileDirty.current&&(data.profile?.revision||0)!==profileRevision.current;
  setSharedStatus(conflict?'本机资料已在其他窗口更新；当前输入保留，可点击“载入本机资料”后再修改。':profileDirty.current?'本机共享已连接；当前个人资料修改尚未保存。':data.profile||data.settings?'本机资料已同步，Edge与内置浏览器共用。':'本机共享已连接；在原浏览器刷新一次即可迁移已保存资料。');
 };
 useEffect(()=>{
  let active=true,reading=false;
  const pull=async()=>{
   if(reading||savingProfile.current)return;reading=true;
   try{
    let data:SharedSettings;
    if(!ready.current){
     let localProfile:PersonProfileData|null=null,localSettings:TimeSettings|null=null;
     try{if(localStorage.getItem(profileKey)&&hasProfileData(initial.current.profile))localProfile=initial.current.profile;if(localStorage.getItem(settingsKey))localSettings=initial.current.settings;backupBrowserSettings(localStorage);}catch{/* A failed extra backup must not block migrating data already read; original cache stays untouched. */}
     data=await client.bootstrap(localProfile,localSettings);
    }else data=await client.read();
    if(active){accept(data);ready.current=true;setSharedReady(true);if(!settingsConflict.current)setStorageError('');}
   }catch(e){if(active){setSharedStatus((e as Error).message+' 当前资料仍保留在此浏览器。');setSharedReady(true);}}
   finally{reading=false;}
  };
  void pull();const focus=()=>void pull(),timer=window.setInterval(()=>{if(document.visibilityState==='visible')void pull();},2000);
  window.addEventListener('focus',focus);window.addEventListener('storage',focus);
  return()=>{active=false;clearInterval(timer);window.removeEventListener('focus',focus);window.removeEventListener('storage',focus);};
 },[client]);
 const setProfile=(value:PersonProfileData)=>{
  if(!profileDirty.current)profileRevision.current=remote.current?.profile?.revision||0;
  profileDirty.current=true;profileGeneration.current++;profileNow.current=value;setProfileState(value);
 };
 const saveProfile=async(value:PersonProfileData,clear=false)=>{
  if(savingProfile.current)throw new Error('资料正在保存，请稍候。');
  const generation=profileGeneration.current,revision=profileDirty.current?profileRevision.current:remote.current?.profile?.revision||0;
  profileDirty.current=true;savingProfile.current=true;setSharedBusy(true);const cached=cache(profileKey,value);
  try{
   const data=clear?await client.clearProfile(revision):await client.save('profile',value,revision);
   if(generation===profileGeneration.current){profileDirty.current=false;profileNow.current=value;setProfileState(value);}
   profileRevision.current=data.profile!.revision;accept(data);setStorageError('');
   return generation===profileGeneration.current?'已保存到本机，其他浏览器会自动同步。':'上一份资料已保存；当前还有未保存修改。';
  }catch(e){setSharedStatus((e as Error).message);throw new Error((cached?'资料已保留在此浏览器；':'当前输入仍在页面，尚未保存，请勿关闭；')+(e as Error).message);}
  finally{savingProfile.current=false;setSharedBusy(settingsPending.current>0);}
 };
 const setSettings=(value:TimeSettings)=>{
  if(!sharedReady){setStorageError('正在读取本机资料，请稍后修改。');return;}
  if(!settingsPending.current&&!settingsConflict.current)settingsRevision.current=remote.current?.settings?.revision||0;
  settingsNow.current=value;setSettingsState(value);cache(settingsKey,value);settingsPending.current++;setSharedBusy(true);
  settingsQueue.current=settingsQueue.current.then(async()=>{
   try{
    if(settingsConflict.current)throw new Error('请先载入本机已保存资料，再修改设置；当前选择仍保留。');
    const data=await client.save('settings',value,settingsRevision.current);settingsRevision.current=data.settings!.revision;accept(data);setStorageError('');
   }catch(e){settingsConflict.current=true;setStorageError((e as Error).message);setSharedStatus((e as Error).message);}
   finally{settingsPending.current--;setSharedBusy(savingProfile.current||settingsPending.current>0);}
  });
 };
 const reloadShared=async()=>{
  if(savingProfile.current)return;
  try{await settingsQueue.current;accept(await client.read(),true);setStorageError('');}
  catch(e){setSharedStatus((e as Error).message);throw e;}
 };
 const clearProfile=async()=>{const result=await saveProfile({...emptyPersonProfile},true);return result;};
 let pending='';try{resolveTimeInput(Date.now(),settings,profile);}catch(e){pending=(e as Error).message;}
 const birth=useMemo(()=>birthReference(profile,settings.birthSolar,settings.birthDayPolicy),[profile.birthDate,profile.birthTime,profile.birthPlace,profile.birthFold,profile.gender,settings.birthSolar,settings.birthDayPolicy]);
 const key=JSON.stringify([settings,profile.birthDate,profile.birthTime,profile.birthPlace,profile.birthFold]);
 return {profile,setProfile,saveProfile,clearProfile,birth,settings,setSettings,pending,key,storageError,sharedReady,sharedBusy,sharedStatus,reloadShared};
}
