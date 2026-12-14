import {copyFile,readFile,writeFile,mkdir} from 'node:fs/promises';
import {constants} from 'node:fs';
import {localSettingsDirectory} from './local-settings.mjs';
import {spawn} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const configPath=process.env.QINGLAN_PUBLIC_AI_PROVIDER_PATH||path.join(localSettingsDirectory(),'ai-provider.json');
async function migrateConfig(){
 if(process.env.QINGLAN_PUBLIC_AI_PROVIDER_PATH||process.env.QINGLAN_PUBLIC_DATA_DIR)return;
 const legacy=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../data/ai-provider.json');
 await mkdir(path.dirname(configPath),{recursive:true});
 try{await copyFile(legacy,configPath,constants.COPYFILE_EXCL);}
 catch(error){if(error.code!=='ENOENT'&&error.code!=='EEXIST')throw error;}
}
let migration;
let pendingSettings;
function rawSettings(){return pendingSettings??=loadProvider().finally(()=>{pendingSettings=undefined;});}
async function loadProvider(){try{await (migration??=migrateConfig());return JSON.parse(await readFile(configPath,'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw new Error('青岚模型设置无法读取');}}
function publicSettings(value){return {provider:value?.provider||'custom',baseUrl:value?.baseUrl||'',model:value?.model||'',protocol:value?.protocol||'chat',hasKey:!!value?.protectedKey};}
export function normalizedAiProviderUrl(value){
 if(typeof value!=='string')return '';
 try{const url=new URL(value.trim());if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.search||url.hash)return '';return url.href.replace(/\/+$/,'');}catch{return '';}
}
/** Only the same explicit provider and API service may reuse an encrypted key. */
export function canReuseAiProviderKey(previous,next){
 const target=normalizedAiProviderUrl(next?.baseUrl);
 return !!previous?.protectedKey&&next?.provider!=='configured'&&previous.provider===next?.provider&&!!target&&normalizedAiProviderUrl(previous.baseUrl)===target;
}
/** DPAPI binds the ciphertext to the current Windows account. Secrets go via stdin, never command arguments. */
function protect(value,decrypt=false){
 if(process.platform!=='win32')throw new Error('本机个人Key存储目前需要Windows安全存储；可继续使用现有模型配置');
 const script="Add-Type -AssemblyName System.Security; $v=[Console]::In.ReadToEnd(); "+(decrypt?
  "$bytes=[Convert]::FromBase64String($v); $clear=[Security.Cryptography.ProtectedData]::Unprotect($bytes,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser); [Console]::Out.Write([Text.Encoding]::UTF8.GetString($clear));":
  "$bytes=[Text.Encoding]::UTF8.GetBytes($v); $cipher=[Security.Cryptography.ProtectedData]::Protect($bytes,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser); [Console]::Out.Write([Convert]::ToBase64String($cipher));");
 return new Promise((resolve,reject)=>{const p=spawn('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,stdio:['pipe','pipe','pipe']});let output='';p.stdout.setEncoding('utf8');p.stdout.on('data',chunk=>output+=chunk);p.stderr.resume();p.on('error',()=>reject(new Error('Windows安全存储不可用')));p.on('close',code=>code===0?resolve(output):reject(new Error('Windows安全存储读写失败')));p.stdin.end(value);});
}
export async function readAiProviderSettings(){return publicSettings(await rawSettings());}
export function applyAiProviderDefaults(input){
 if(input?.provider!=='deepseek')return input;
 return {...input,baseUrl:'https://api.deepseek.com',protocol:'chat',model:input.model?.trim()||'deepseek-flash'};
}
export async function saveAiProviderSettings(input){
 input=applyAiProviderDefaults(input);
 if(!input||!['configured','openai','deepseek','custom'].includes(input.provider)||!['chat','responses','anthropic'].includes(input.protocol))throw new Error('模型设置格式不正确');
 const previous=await rawSettings(),provider=input.provider;
 const baseUrl=typeof input.baseUrl==='string'?input.baseUrl.trim().replace(/\/$/,''):'',model=typeof input.model==='string'?input.model.trim():'';
 if(provider!=='configured'){
  let url;try{url=new URL(baseUrl);}catch{throw new Error('请填写有效的模型API地址');}
  if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.search||url.hash)throw new Error('模型API地址格式不正确');
  if(!model||model.length>160)throw new Error('请填写要使用的模型名称');
 }
 let protectedKey=canReuseAiProviderKey(previous,{provider,baseUrl})?previous.protectedKey:'';
 if(input.removeKey===true)protectedKey='';
 if(typeof input.apiKey==='string'&&input.apiKey.trim()){if(input.apiKey.length>4096)throw new Error('Key格式不正确');protectedKey=await protect(input.apiKey.trim());}
 const value={provider,baseUrl,model,protocol:input.protocol,protectedKey};await mkdir(path.dirname(configPath),{recursive:true});await writeFile(configPath,JSON.stringify(value,null,2),'utf8');return publicSettings(value);
}
export async function personalAiProviderConfig(){
 const value=await rawSettings();if(!value||value.provider==='configured')return null;
 if(!value.protectedKey||!value.model)throw new Error('青岚尚未填写模型Key或模型名称');
 const apiKey=await protect(value.protectedKey,true),endpoint={chat:'/chat/completions',responses:'/responses',anthropic:'/messages'}[value.protocol];
 if(!endpoint)throw new Error('当前模型协议暂不支持');
 return {model:value.model,protocol:value.protocol,url:value.baseUrl.replace(/\/$/,'')+endpoint,stream:false,
  headers:value.protocol==='anthropic'?{'x-api-key':apiKey,'anthropic-version':'2023-06-01'}:{Authorization:`Bearer ${apiKey}`}};
}
