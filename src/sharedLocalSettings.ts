import type {PersonProfileData,TimeSettings} from './timeSettingsStore';
export type SharedSection='profile'|'settings';
export interface SharedRecord<T>{revision:number;updatedAt:string;value:T;}
export interface SharedSettings {version:1;profile:SharedRecord<PersonProfileData>|null;settings:SharedRecord<TimeSettings>|null;}
export const migrationBackupKey='qinglan-shared-migration-backup-v1';
export function backupBrowserSettings(storage:Storage){
 if(storage.getItem(migrationBackupKey))return;
 const profile=storage.getItem('qinglan-person-profile'),settings=storage.getItem('qinglan-time-settings-v1');
 storage.setItem(migrationBackupKey,JSON.stringify({profile,settings,savedAt:new Date().toISOString()}));
}
export function hasProfileData(profile:PersonProfileData){return !!(profile.birthMonth||profile.birthDate||profile.birthTime||profile.gender||profile.surname||profile.birthCity||profile.currentCity||profile.birthPlace||profile.residencePlace);}
import {isQinglanNative,nativeRequest} from './mobile/nativeBridge';
export class SharedSettingsClient {
 constructor(private request:typeof fetch=(...args)=>fetch(...args),private browserOnly=false){}
 private async call(body?:unknown):Promise<SharedSettings>{
  if(isQinglanNative())return nativeRequest<SharedSettings>(body?'localSettings.write':'localSettings.get',body as Record<string,unknown>|undefined,10000);
  if(this.browserOnly){
   const key='qinglan-cloud-device-settings-v1',record=JSON.parse(localStorage.getItem(key)||'null') as SharedSettings|null;
   const data:SharedSettings=record||{version:1,profile:null,settings:null},change=body as {operation:string;profile?:PersonProfileData;settings?:TimeSettings;section:SharedSection;revision:number;value:unknown}|undefined;
   if(!change)return data;
   const updatedAt=new Date().toISOString();
   if(change.operation==='bootstrap'){
    if(!data.profile&&change.profile)data.profile={revision:1,updatedAt,value:change.profile};
    if(!data.settings&&change.settings)data.settings={revision:1,updatedAt,value:change.settings};
   }else{
    const {section,revision}=change;
    if((data[section]?.revision||0)!==revision)throw Error('此设备的资料已更新，请重新载入');
    if(section==='settings')data.settings={revision:revision+1,updatedAt,value:change.value as TimeSettings};
    else data.profile={revision:revision+1,updatedAt,value:change.operation==='clearProfile'?{birthMonth:'',birthDate:'',birthTime:'',gender:'',surname:'',birthCity:'',currentCity:'',birthPlace:null,residencePlace:null,birthFold:'reject'}:change.value as PersonProfileData};
   }
   localStorage.setItem(key,JSON.stringify(data));return data;
  }
  let response:Response;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);
  try{response=await this.request('/api/local-settings',{method:body?'POST':'GET',cache:'no-store',signal:controller.signal,...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});}
  catch{throw new Error('无法连接本机资料服务，请通过桌面快捷方式打开青岚。');}
  finally{clearTimeout(timer);}
  let data;try{data=await response.json();}catch{throw new Error('本机资料服务暂不可用，请通过桌面快捷方式打开青岚。');}
  if(!response.ok)throw new Error(data.error||'本机共享服务暂不可用');
  if(data.version!==1)throw new Error('本机共享资料版本不支持');return data;
 }
 read(){return this.call();}
 bootstrap(profile:PersonProfileData|null,settings:TimeSettings|null){return this.call({operation:'bootstrap',...(profile&&hasProfileData(profile)?{profile}:{}),...(settings?{settings}:{})});}
 save(section:SharedSection,value:PersonProfileData|TimeSettings,revision:number){return this.call({operation:'save',section,value,revision});}
 clearProfile(revision:number){return this.call({operation:'clearProfile',revision});}
}
