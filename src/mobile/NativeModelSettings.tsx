import {useEffect,useState} from 'react';
import {getAiModelConfig,saveAiModelConfig} from '../ai/client';
import type {AiSettings} from '../ai/types';
import {isQinglanNative} from './nativeBridge';
import './mobile.css';

export function NativeModelSettings(){
 const [settings,setSettings]=useState<AiSettings>({provider:'custom',baseUrl:'',model:'',protocol:'chat'}),[key,setKey]=useState(''),[remove,setRemove]=useState(false),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{void getAiModelConfig().then(value=>setSettings(value)).catch(error=>setMessage(error instanceof Error?error.message:'模型设置暂不可用'));},[]);
 const save=async()=>{setBusy(true);setMessage('');try{const result=await saveAiModelConfig(settings,key||undefined,remove);setSettings(result);setKey('');setRemove(false);setMessage('模型设置已保存');window.dispatchEvent(new Event('qinglan-ai-model-settings'));}catch(error){setMessage(error instanceof Error?error.message:'模型设置未能保存');}finally{setBusy(false);}};
 const change=(patch:Partial<AiSettings>)=>setSettings(value=>({...value,...patch}));
 return <details className="mobile-model-settings"><summary>模型设置 · {settings.model||'待配置'}</summary><div className="mobile-settings-fields">
 <p>{isQinglanNative()?'手机使用你的个人 API 账号。Key 保存在手机安全存储中。':'公开版没有预设模型账号。请填写自己的 API 地址、模型与 Key。'}</p>
 <label>服务商<select value={settings.provider} onChange={event=>{const provider=event.target.value as AiSettings['provider'];setKey('');setRemove(false);change({provider,hasKey:provider===settings.provider?settings.hasKey:false,...(provider==='openai'?{baseUrl:'https://api.openai.com/v1'}:provider==='deepseek'?{baseUrl:'https://api.deepseek.com',model:'deepseek-flash',protocol:'chat'}:{})});}}><option value="openai">OpenAI</option><option value="deepseek">DeepSeek</option><option value="custom">自定义服务</option></select></label>
 {settings.provider==='deepseek'?<><p>DeepSeek 地址和接口已配好，填入 API Key 即可使用。</p><label>模型<select value={settings.model} onChange={event=>change({model:event.target.value})}><option value="deepseek-flash">DeepSeek Flash</option><option value="deepseek-v4-pro">DeepSeek V4 Pro</option>{!['deepseek-flash','deepseek-v4-pro'].includes(settings.model)&&<option value={settings.model}>{settings.model}</option>}</select></label></>:<>
 <label>API 地址<input value={settings.baseUrl} placeholder="https://api.example.com/v1" autoComplete="off" onChange={event=>change({baseUrl:event.target.value})}/></label>
 <label>模型<input value={settings.model} placeholder="填写服务商提供的模型名称" autoComplete="off" onChange={event=>change({model:event.target.value})}/></label>
 <label>接口<select value={settings.protocol} onChange={event=>change({protocol:event.target.value as AiSettings['protocol']})}><option value="chat">Chat Completions</option><option value="responses">Responses</option><option value="anthropic">Anthropic Messages</option></select></label></>}
 <label>个人 Key<input type="password" value={key} placeholder={settings.hasKey?'已保存；留空沿用':'填写个人 API Key'} autoComplete="new-password" onChange={event=>{setKey(event.target.value);setRemove(false);}}/></label>
 {settings.hasKey&&<label className="mobile-inline-check"><input type="checkbox" checked={remove} onChange={event=>setRemove(event.target.checked)}/>清除已保存的 Key</label>}
 <button type="button" disabled={busy} onClick={()=>void save()}>{busy?'保存中…':'保存模型设置'}</button>{message&&<p role="status">{message}</p>}
 </div></details>;
}
