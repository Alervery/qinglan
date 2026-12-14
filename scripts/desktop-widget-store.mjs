import {readFileSync,writeFileSync,mkdirSync,renameSync,unlink} from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {localSettingsDirectory} from './local-settings.mjs';

const hash=text=>createHash('sha256').update(text).digest('hex');
const empty=()=>({config:{heading:null,locked:true,opacity:.9},revision:0});
function validateConfig(current,patch){
 const next={...current};
 for(const [key,value] of Object.entries(patch)){
  if(key==='heading'&&(value===null||Number.isFinite(value)&&value>=0&&value<360))next.heading=value;
  else if(key==='locked'&&typeof value==='boolean')next.locked=value;
  else if(key==='opacity'&&Number.isFinite(value)&&value>=.2&&value<=1)next.opacity=Math.round(value*100)/100;
  else throw new Error('悬浮盘设置不正确。');
 }
 return next;
}
function validSession(session){
 return session?.version===1&&typeof session.live==='boolean'&&!!session.chart?.fingerprint
  &&Array.isArray(session.chart.palaces)&&Array.isArray(session.design?.rings)&&session.preferences&&session.analysis;
}
export function createDesktopWidgetStore(directory=localSettingsDirectory(),now=Date.now){
 const name=(kind,version)=>{
  if(version!==undefined&&!Number.isSafeInteger(version))throw Error('悬浮盘版本号不正确');
  return path.join(directory,'desktop-projection-'+kind+(version===undefined?'':'-'+version)+'.json');
 };
 const stateFile=name('state');
 const atomic=(file,text)=>{
  mkdirSync(directory,{recursive:true});
  const temporary=file+'.'+process.pid+'.tmp';
  writeFileSync(temporary,text,{flush:true});renameSync(temporary,file);
 };
 const load=(kind,version,digest)=>{
  const text=readFileSync(name(kind,digest?version:undefined),'utf8');
  if(digest&&hash(text)!==digest)throw Error('悬浮盘版本内容不完整');
  return JSON.parse(text);
 };
 let saved,contents;
 try{saved=JSON.parse(readFileSync(stateFile,'utf8'));}
 catch(error){if(error.code!=='ENOENT')throw error;saved=empty();}
 const {owner:_owner,ownerSeenAt:_seen,ownerKind:_kind,...clean}=saved;
 let state=clean,owner={ownerSeenAt:0,ownerKind:'page'},lease=0;
 function restore(record){
  const projection=record.revision?load('image',record.revision,record.imageHash):undefined;
  const session=record.sessionRevision?load('session',record.sessionRevision,record.sessionHash):undefined;
  if(session&&!validSession(session))throw Error('悬浮盘会话不完整');
  return {projection,session};
 }
 function ensure(){
  if(contents)return;
  try{contents=restore(state);}
  catch{
   const {previous,config,configRevision}=state;
   if(previous)try{
    contents=restore(previous);state={...previous,config,configRevision};return;
   }catch{/* A new PC frame can recover if neither image is readable. */}
   contents={};state={...empty(),config,configRevision};
  }
 }
 function metadata(){
  const {previous,imageHash,sessionHash,...current}=state;
  return {...current,...owner,lease};
 }
 function commit(next){
  atomic(stateFile,JSON.stringify(next));state=next;
 }
 function cleanup(old,next){
  if(!old)return;
  for(const [kind,id,hashKey] of [['image','revision','imageHash'],['session','sessionRevision','sessionHash']]){
   if(old[hashKey]&&Number.isSafeInteger(old[id])&&old[id]!==next[id]&&old[id]!==next.previous?.[id]){
    unlink(name(kind,old[id]),()=>{});
   }
  }
 }
 function mark(sourceId,kind='page'){
  if(sourceId!==owner.owner||kind!==owner.ownerKind)lease++;
  owner={owner:sourceId,ownerKind:kind,ownerSeenAt:now()};
 }
 return {
  metadata,
  read(after,afterSession){
   ensure();
   const result=metadata();
   if(state.revision&&String(state.revision)!==String(after))result.projection=contents.projection;
   if(state.sessionRevision&&String(state.sessionRevision)!==String(afterSession))result.session=contents.session;
   return result;
  },
  heartbeat({sourceId,claim,visible}){
   if(typeof sourceId!=='string'||!sourceId||sourceId.length>100)throw Error('投影来源不正确。');
   if(owner.owner&&owner.owner!==sourceId&&(!claim||!visible))return {ignored:true};
   if(visible)mark(sourceId);
   else if(owner.owner===sourceId){owner.ownerSeenAt=0;lease++;}
   return {ok:true,lease,revision:state.revision};
  },
  configure(patch){
   const config=validateConfig(state.config,patch);
   if(Object.keys(config).some(key=>config[key]!==state.config[key])){
    commit({...state,config,configRevision:Math.max(now(),(state.configRevision||0)+1)});
   }
   return metadata();
  },
  publish(value){
   const {svg,centerRadius,fingerprint,inputTime,nextBoundary}=value;
   if(typeof svg!=='string'||!svg.startsWith('<svg')||svg.length>8000000||!Number.isFinite(centerRadius)||centerRadius<=0)throw Error('罗盘投影图像不完整。');
   ensure();
   const sourceId=typeof value.sourceId==='string'?value.sourceId:'legacy',background=value.sourceKind==='background';
   const overdue=state.sessionLive&&now()>Date.parse(state.projectionNextBoundary)+10000;
   const rejected={revision:state.revision,ignored:true};
   if(background){
    if(!state.sessionRevision||value.sessionRevision!==state.sessionRevision||!overdue&&owner.ownerKind!=='background'&&owner.ownerSeenAt&&now()-owner.ownerSeenAt<6000)return rejected;
   }else if(value.lease!==undefined?(value.lease!==lease||sourceId!==owner.owner):owner.owner&&owner.owner!==sourceId&&!value.claim)return rejected;
   const revision=Math.max(now(),state.revision+1);
   const {previous:stale,...previous}=state;
   const next={...previous,previous,revision,projectionNextBoundary:nextBoundary};
   let session=contents.session;
   if(!background&&value.session){
    if(!validSession(value.session))throw Error('投影更新设置不完整。');
    const text=JSON.stringify(value.session);
    if(text.length>1000000)throw Error('投影更新设置过大。');
    const digest=hash(text);
    if(digest!==state.sessionHash){
     atomic(name('session',revision),text);
     session=value.session;next.sessionRevision=revision;next.sessionHash=digest;next.sessionLive=session.live;
    }
   }
   const last=contents.projection;
   if(last?.svg===svg&&last.centerRadius===centerRadius&&last.fingerprint===fingerprint&&last.inputTime===inputTime&&last.nextBoundary===nextBoundary&&next.sessionRevision===state.sessionRevision){
    mark(sourceId,background?'background':'page');return {revision:state.revision,unchanged:true};
   }
   const projection={svg,centerRadius,publishedAt:now(),fingerprint,inputTime,nextBoundary};
   const text=JSON.stringify(projection);
   atomic(name('image',revision),text);next.imageHash=hash(text);
   // No manifest references an incomplete generation. Retain one complete fallback.
   commit(next);contents={projection,session};
   mark(sourceId,background?'background':'page');cleanup(stale,next);
   return {revision,sessionRevision:state.sessionRevision};
  }
 };
}
