import {readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs';
import path from 'node:path';
import {localSettingsDirectory} from './local-settings.mjs';

export function createDesktopWidgetStore(directory=localSettingsDirectory(),now=Date.now){
 const stateFile=path.join(directory,'desktop-projection-state.json'),imageFile=path.join(directory,'desktop-projection-image.json'),sessionFile=path.join(directory,'desktop-projection-session.json');
 const read=()=>{try{return JSON.parse(readFileSync(stateFile,'utf8'));}catch(error){if(error.code!=='ENOENT')throw error;return {config:{heading:null,locked:true,opacity:.9},revision:0};}};
 const write=(file,value)=>{mkdirSync(directory,{recursive:true});const temporary=file+'.'+process.pid+'.tmp';writeFileSync(temporary,JSON.stringify(value));renameSync(temporary,file);};
 return {
  read(after,afterSession){const state=read();if(state.revision&&String(state.revision)!==String(after)){try{state.projection=JSON.parse(readFileSync(imageFile,'utf8'));}catch{}}if(state.sessionRevision&&String(state.sessionRevision)!==String(afterSession)){try{state.session=JSON.parse(readFileSync(sessionFile,'utf8'));}catch{}}return state;},
  heartbeat(value){
   const state=read(),sourceId=value.sourceId;
   if(typeof sourceId!=='string'||!sourceId||sourceId.length>100)throw new Error('投影来源不正确。');
   if(state.owner&&state.owner!==sourceId&&(!value.claim||!value.visible))return {ignored:true};
   if(!value.visible){if(state.owner===sourceId)write(stateFile,{...state,ownerSeenAt:0});return {ok:true};}
   write(stateFile,{...state,owner:sourceId,ownerKind:'page',ownerSeenAt:now()});return {ok:true};
  },
  configure(patch){
   const state=read(),config={...state.config};
   for(const key of Object.keys(patch)){
    if(key==='heading'&&(patch[key]===null||Number.isFinite(patch[key])&&patch[key]>=0&&patch[key]<360))config[key]=patch[key];
    else if(key==='locked'&&typeof patch[key]==='boolean')config[key]=patch[key];
    else if(key==='opacity'&&Number.isFinite(patch[key])&&patch[key]>=.2&&patch[key]<=1)config[key]=Math.round(patch[key]*100)/100;
    else throw new Error('悬浮盘设置不正确。');
   }
   const next={...state,config};write(stateFile,next);return next;
  },
  publish(value){
   if(typeof value.svg!=='string'||!value.svg.startsWith('<svg')||value.svg.length>8000000||!Number.isFinite(value.centerRadius)||value.centerRadius<=0)throw new Error('罗盘投影图像不完整。');
   const state=read(),sourceId=typeof value.sourceId==='string'?value.sourceId:'legacy',background=value.sourceKind==='background';
   const overdue=state.sessionLive&&Number.isFinite(Date.parse(state.projectionNextBoundary))&&now()>Date.parse(state.projectionNextBoundary)+10000;
   if(background){if(!state.sessionRevision||value.sessionRevision!==state.sessionRevision||!overdue&&state.ownerKind!=='background'&&state.ownerSeenAt&&now()-state.ownerSeenAt<6000)return {revision:state.revision,ignored:true};}
   else if(state.owner&&state.owner!==sourceId&&!value.claim)return {revision:state.revision,ignored:true};
   const revision=Math.max(now(),state.revision+1);
   if(!background&&value.session){
    const session=value.session;
    if(session.version!==1||typeof session.live!=='boolean'||!session.chart?.fingerprint||!Array.isArray(session.chart.palaces)||!Array.isArray(session.design?.rings)||!session.preferences||!session.analysis)throw new Error('投影更新设置不完整。');
    const text=JSON.stringify(session);if(text.length>1000000)throw new Error('投影更新设置过大。');
    let previous='';try{previous=readFileSync(sessionFile,'utf8');}catch{}
    if(text!==previous){write(sessionFile,session);state.sessionRevision=revision;}state.sessionLive=session.live;
   }
   write(imageFile,{svg:value.svg,centerRadius:value.centerRadius,publishedAt:now(),fingerprint:value.fingerprint,inputTime:value.inputTime,nextBoundary:value.nextBoundary});
   write(stateFile,{...state,revision,owner:sourceId,ownerKind:background?'background':'page',ownerSeenAt:now(),projectionNextBoundary:value.nextBoundary});return {revision};
  }
 };
}
