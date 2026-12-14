import {readJsonBody} from './request-body.mjs';
import {readFileSync,writeFileSync,renameSync,mkdirSync,copyFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {homedir} from 'node:os';
const profileStrings=['birthMonth','birthDate','birthTime','gender','surname','birthCity','currentCity'];
function place(value){
 if(value===null)return null;
 if(!value||typeof value!=='object'||!['id','name','zone','source'].every(k=>typeof value[k]==='string')||!value.name.trim()||value.name.length>80||value.id.length>250||value.source.length>2048||!Number.isFinite(value.longitude)||Math.abs(value.longitude)>180)throw new Error('地点资料格式不正确');
 if(value.latitude!==undefined&&(!Number.isFinite(value.latitude)||Math.abs(value.latitude)>90))throw new Error('地点纬度不正确');
 try{new Intl.DateTimeFormat('en',{timeZone:value.zone});}catch{throw new Error('地点时区不正确');}
 if(value.adminPath!==undefined&&(!Array.isArray(value.adminPath)||!value.adminPath.every(x=>typeof x==='string'))||value.coordinateNote!==undefined&&typeof value.coordinateNote!=='string'||value.regionVersion!==undefined&&typeof value.regionVersion!=='string')throw new Error('地点来源资料不正确');
 return Object.fromEntries(['id','name','longitude','latitude','zone','source','adminPath','coordinateNote','regionVersion'].filter(k=>value[k]!==undefined).map(k=>[k,value[k]]));
}
function sectionValue(section,value){
 if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('资料格式不正确');
 if(section==='profile'){
  const clean={};for(const k of profileStrings){if(typeof value[k]!=='string'||value[k].length>80)throw new Error('个人资料字段不正确');clean[k]=value[k];}
  if(!['reject','earlier','later'].includes(value.birthFold))throw new Error('出生重复时刻选项不正确');
  return {...clean,birthPlace:place(value.birthPlace),residencePlace:place(value.residencePlace),birthFold:value.birthFold};
 }
 if(section!=='settings'||!['question','birth'].includes(value.scene)||typeof value.questionSolar!=='boolean'||typeof value.birthSolar!=='boolean'||!['23','00'].includes(value.birthDayPolicy)||!['self','reader','event'].includes(value.reference)||![null,'selected','residence'].includes(value.placeOrigin))throw new Error('校时设置格式不正确');
 return {scene:value.scene,questionSolar:value.questionSolar,birthSolar:value.birthSolar,birthDayPolicy:value.birthDayPolicy,questionPlace:place(value.questionPlace),placeOrigin:value.placeOrigin,reference:value.reference};
}
export function localSettingsDirectory(){return process.env.QINGLAN_PUBLIC_DATA_DIR||join(process.env.LOCALAPPDATA||join(homedir(),'.local','share'),'Qinglan-Public','data');}
/** Synchronous compare/write keeps requests to this local server serialized. Files stay outside the repo. */
export function createLocalSettingsStore(directory=localSettingsDirectory()){
 const file=join(directory,'settings.json');
 const read=()=>{try{const x=JSON.parse(readFileSync(file,'utf8'));if(x.version!==1)throw new Error('本机资料版本不支持');for(const section of ['profile','settings'])if(x[section]!==null){const row=x[section];if(!row||!Number.isInteger(row.revision)||row.revision<1||!Number.isFinite(Date.parse(row.updatedAt)))throw new Error('本机资料记录无法读取，原文件未覆盖');sectionValue(section,row.value);}return x;}catch(e){if(e.code==='ENOENT')return {version:1,profile:null,settings:null};throw e;}};
 const write=value=>{mkdirSync(dirname(file),{recursive:true});try{copyFileSync(file,file+'.previous');}catch(e){if(e.code!=='ENOENT')throw e;}const temp=file+'.'+process.pid+'.tmp';writeFileSync(temp,JSON.stringify(value,null,2),{encoding:'utf8',mode:0o600});renameSync(temp,file);return value;};
 return {read,file,bootstrap(values){
  const current=read();let changed=false;
  for(const section of ['profile','settings'])if(!current[section]&&values[section]!==undefined){
   const value=sectionValue(section,values[section]);
   // A fresh empty Edge window must not claim the profile before the original browser migrates.
   if(section==='profile'&&!profileStrings.some(k=>value[k])&&!value.birthPlace&&!value.residencePlace)continue;
   current[section]={revision:1,updatedAt:new Date().toISOString(),value};changed=true;
  }
  return changed?write(current):current;
 },save(section,value,revision,clear=false){
  if(!['profile','settings'].includes(section)||!Number.isInteger(revision)||revision<0)throw new Error('保存请求不正确');
  const current=read();if((current[section]?.revision||0)!==revision){const e=new Error('本机资料已在其他窗口更新，请载入后再保存；当前输入仍保留。');e.status=409;throw e;}
  const clean=sectionValue(section,value);
  if(section==='profile'&&!clear&&!profileStrings.some(k=>clean[k])&&!clean.birthPlace&&!clean.residencePlace)throw new Error('没有个人资料可保存；如需清空，请点击“清空本机共享资料”。');
  current[section]={revision:revision+1,updatedAt:new Date().toISOString(),value:clean};return write(current);
 },clearProfile(revision){return this.save('profile',{...Object.fromEntries(profileStrings.map(k=>[k,''])),birthPlace:null,residencePlace:null,birthFold:'reject'},revision,true);}};
}
export function createLocalSettingsMiddleware(store=createLocalSettingsStore()){
 const subscribers=new Set();
 const version=data=>'data: '+JSON.stringify({settings:data.settings?.revision||0,profile:data.profile?.revision||0})+'\n\n';
 function saved(data){
  const message=version(data);
  for(const subscriber of subscribers)if(!subscriber.destroyed)subscriber.write(message);
  return data;
 }
 return async(req,res,next)=>{
  if((req.url||'').split('?')[0]!=='/api/local-settings')return next();
  const send=(status,value)=>{res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(value));};
  const host=req.headers.host||'';
  try{
   if(!['127.0.0.1','localhost','[::1]'].includes(new URL('http://'+host).hostname)||req.headers.origin&&req.headers.origin!=='http://'+host)return send(403,{error:'只允许本机青岚页面访问资料'});
   if(req.method==='GET'){
    const data=store.read();
    if(new URL(req.url,'http://'+host).searchParams.get('watch')==='1'){
     res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store'});
     subscribers.add(res);res.write(version(data));
     res.on('close',()=>subscribers.delete(res));
     return;
    }
    return send(200,data);
   }
   if(req.method!=='POST')return send(405,{error:'不支持的请求方式'});
   if(!req.headers['content-type']?.startsWith('application/json'))return send(415,{error:'资料须以JSON格式保存'});
   const data=await readJsonBody(req,65536,'资料内容过大');
   if(data.operation==='bootstrap')return send(200,saved(store.bootstrap(data)));
   if(data.operation==='save')return send(200,saved(store.save(data.section,data.value,data.revision)));
   if(data.operation==='clearProfile')return send(200,saved(store.clearProfile(data.revision)));
   return send(400,{error:'保存操作不正确'});
  }catch(e){return send(e.status||400,{error:e.code==='EACCES'?'本机资料目录不可写，请检查文件权限':e instanceof SyntaxError?'本机资料文件或请求无法读取；原记录未覆盖':e.message||'本机资料读取失败'});}
 };
}
