import {existsSync,realpathSync} from 'node:fs';
import {spawn} from 'node:child_process';
import path from 'node:path';
import {createDesktopWidgetStore} from './desktop-widget-store.mjs';

export function launchInstalledDesktopWidget(){
 const executable=path.join(process.env.LOCALAPPDATA||'', 'Qinglan-Public','desktop-widget','青岚公开版.exe');
 if(!existsSync(executable))throw new Error('尚未安装桌面悬浮盘，请先运行本项目的桌面安装脚本。');
 const target=realpathSync.native(executable),env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 return new Promise((resolve,reject)=>{
  const child=spawn(target,[],{cwd:path.dirname(target),env,detached:true,stdio:'ignore',windowsHide:false});
  child.once('error',()=>reject(new Error('桌面悬浮盘没有启动，请用桌面“青岚悬浮盘”快捷方式重试。')));
  child.once('spawn',()=>{child.unref();resolve();});
 });
}

export function createDesktopWidgetLaunchMiddleware(launch=launchInstalledDesktopWidget,store=createDesktopWidgetStore()){
 return async(req,res,next)=>{
  const url=new URL(req.url||'/', 'http://127.0.0.1');
  if(!['/api/desktop-widget','/api/desktop-widget/launch','/api/desktop-widget/config','/api/desktop-widget/projection','/api/desktop-widget/heartbeat'].includes(url.pathname))return next();
  const send=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(value));};
  const host=req.headers.host||'';
  if(!['127.0.0.1','localhost','[::1]'].includes(new URL('http://'+host).hostname)||req.headers.origin&&req.headers.origin!=='http://'+host||req.method==='POST'&&req.headers.origin!=='http://'+host)return send(403,{error:'请从本机青岚工作台打开悬浮盘。'});
  if(url.pathname==='/api/desktop-widget'&&req.method==='GET')return send(200,store.read(url.searchParams.get('after'),url.searchParams.get('afterSession')));
  if(req.method!=='POST')return send(405,{error:'请点击“桌前悬浮盘”按钮打开。'});
  try{
   if(url.pathname==='/api/desktop-widget/launch'){await launch();return send(200,{started:true});}
   req.setEncoding('utf8');let body='';for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>10000000)return send(413,{error:'罗盘投影图像过大。'});}
   const value=JSON.parse(body);return send(200,url.pathname==='/api/desktop-widget/config'?store.configure(value):url.pathname==='/api/desktop-widget/heartbeat'?store.heartbeat(value):store.publish(value));
  }catch(error){send(503,{error:error.message});}
 };
}
