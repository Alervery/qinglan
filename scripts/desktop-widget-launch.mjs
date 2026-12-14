import {readJsonBody} from './request-body.mjs';
import {createHash,randomUUID} from 'node:crypto';
import {existsSync,readFileSync,realpathSync} from 'node:fs';
import {spawn} from 'node:child_process';
import path from 'node:path';
import {localSettingsDirectory} from './local-settings.mjs';
import {createDesktopWidgetStore} from './desktop-widget-store.mjs';

export function desktopIdentity(folder=path.resolve('dist'),directory=localSettingsDirectory()){
 const digest=value=>createHash('sha256').update(value).digest('hex');
 const index=path.resolve(folder,'index.html');
 const data=existsSync(directory)?realpathSync.native(directory):path.resolve(directory);
 return {name:'qinglan-public',protocol:2,profile:digest(data.toLowerCase()),build:existsSync(index)?digest(readFileSync(index)):'development'};
}

export function launchInstalledDesktopWidget(){
 const executable=path.join(process.env.LOCALAPPDATA||'', 'Qinglan-Public','desktop-widget','青岚公开版.exe');
 if(!existsSync(executable))throw new Error('请运行青岚公开版.exe，在桌面应用中打开悬浮盘。');
 const target=realpathSync.native(executable),env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 return new Promise((resolve,reject)=>{
  const child=spawn(target,[],{cwd:path.dirname(target),env,detached:true,stdio:'ignore',windowsHide:false});
  child.once('error',()=>reject(new Error('桌面悬浮盘没有启动，请用桌面“青岚悬浮盘”快捷方式重试。')));
  child.once('spawn',()=>{child.unref();resolve();});
 });
}

export function createDesktopWidgetLaunchMiddleware(launch=launchInstalledDesktopWidget,store=createDesktopWidgetStore(),identity=desktopIdentity()){
 const streams=new Map(),epoch=randomUUID();
 let uploads=0;
 let legacyActive=false,legacyTimer;
 const watching=()=>legacyActive||[...streams.values()].includes('display');
 const event=()=> 'data: '+JSON.stringify({...store.metadata(),epoch,watching:watching()})+'\n\n';
 function emit(displayOnly=false){
  const message=event();
  for(const [client,role] of streams){
   if(!client.destroyed&&(!displayOnly||role==='display'))client.write(message);
  }
 }
 function legacyView(){
  const previous=watching();
  legacyActive=true;
  clearTimeout(legacyTimer);
  legacyTimer=setTimeout(()=>{legacyActive=false;if(!watching())emit();},5000);
  legacyTimer.unref();
  if(!previous)emit();
 }
 return async(req,res,next)=>{
  const url=new URL(req.url||'/', 'http://127.0.0.1');
  if(!['/api/desktop-widget','/api/desktop-widget/events','/api/desktop-widget/status','/api/desktop-widget/launch','/api/desktop-widget/config','/api/desktop-widget/projection','/api/desktop-widget/heartbeat'].includes(url.pathname))return next();
  const send=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(value));};
  const host=req.headers.host||'';
  if(!['127.0.0.1','localhost','[::1]'].includes(new URL('http://'+host).hostname)||req.headers.origin&&req.headers.origin!=='http://'+host||req.method==='POST'&&req.headers.origin!=='http://'+host)return send(403,{error:'请从本机青岚工作台打开悬浮盘。'});
  if(req.method==='GET'){
   if(url.pathname==='/api/desktop-widget/status')return send(200,identity);
   if(url.pathname==='/api/desktop-widget/events'){
    const role=url.searchParams.get('view')==='display'?'display':'control',before=watching();
    res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store','X-Accel-Buffering':'no'});
    streams.set(res,role);
    if(before!==watching())emit();else res.write(event());
    res.on('close',()=>{
     const active=watching();streams.delete(res);
     if(active!==watching())emit();
    });
    return;
   }
   if(url.pathname==='/api/desktop-widget'){
    if(url.searchParams.get('view')==='control')return send(200,{...store.metadata(),watching:watching()});
    if(!url.searchParams.has('view'))legacyView();
    return send(200,store.read(url.searchParams.get('after'),url.searchParams.get('afterSession')));
   }
  }
  if(req.method!=='POST')return send(405,{error:'请点击“桌前悬浮盘”按钮打开。'});
  const upload=url.pathname==='/api/desktop-widget/projection';
  if(upload&&uploads>=2)return send(503,{error:'投影正在更新，请稍后再试。'});
  if(upload)uploads++;
  try{
   if(url.pathname==='/api/desktop-widget/launch'){await launch();return send(200,{started:true});}
   const value=await readJsonBody(req,10000000,'罗盘投影图像过大。');
   const heartbeat=url.pathname==='/api/desktop-widget/heartbeat';
   const result=url.pathname==='/api/desktop-widget/config'?store.configure(value):heartbeat?store.heartbeat(value):store.publish(value);
   if(!result.ignored)emit(heartbeat);
   return send(200,result);
  }catch(error){send(error.status||503,{error:error.message});}finally{if(upload)uploads--;}
 };
}
