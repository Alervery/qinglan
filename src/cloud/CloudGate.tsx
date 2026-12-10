import {useEffect,useState,type FormEvent,type ReactNode} from 'react';
import {cloudEdition,saveCloudConnection,storedCloudConnection,useConnection,type CloudConnection} from './client';
import './cloud.css';

const editEvent='qinglan-edit-cloud-connection';
export function CloudConnectionButton(){
 return cloudEdition?<button type="button" onClick={()=>window.dispatchEvent(new Event(editEvent))}>云端连接</button>:null;
}
export function CloudGate({children}:{children:ReactNode}){
 const [loading,setLoading]=useState(true),[config,setConfig]=useState<CloudConnection|null>(null),[editing,setEditing]=useState(false);
 const [url,setUrl]=useState(()=>location.hostname==='appassets.androidplatform.net'?'':location.origin),[token,setToken]=useState('');
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>{
  let mounted=true;
  void storedCloudConnection().then(value=>{if(mounted){useConnection(value);setConfig(value);if(value)setUrl(value.url);setLoading(false);}});
  const edit=()=>{setError('');setToken('');setEditing(true);};
  window.addEventListener(editEvent,edit);
  return()=>{mounted=false;window.removeEventListener(editEvent,edit);};
 },[]);
 const submit=async(event:FormEvent)=>{
  event.preventDefault();setBusy(true);setError('');
  try{const value=await saveCloudConnection({url,token:token|| (config?.url===url.trim().replace(/\/+$/,'')?config.token:'')});
   if(config&&(value.url!==config.url||value.token!==config.token)){location.reload();return;}
   setConfig(value);setEditing(false);setToken('');
  }catch(e){setError(e instanceof Error?e.message:'连接未保存');}finally{setBusy(false);}
 };
 if(loading)return <main className="cloud-connect"><p role="status">正在读取云端连接…</p></main>;
 return <>{config&&children}{(!config||editing)&&<div className="cloud-connect-layer"><form className="cloud-connect" onSubmit={e=>void submit(e)}>
  <h1>青岚云端</h1><p>输入试用地址和邀请码。排盘时，青岚只发送所选时间、地点和取盘口径。</p>
  <label>服务地址<input type="url" value={url} onChange={e=>setUrl(e.target.value)} autoCapitalize="none" placeholder="https://" required/></label>
  <label>邀请码<input type="password" value={token} onChange={e=>setToken(e.target.value)} autoComplete="off" maxLength={80} required={!config}/></label>
  <button type="submit" disabled={busy}>{busy?'正在连接…':'连接青岚云端'}</button>
  {config&&<button type="button" onClick={()=>setEditing(false)} disabled={busy}>返回</button>}
  {error&&<p role="alert">{error}</p>}
 </form></div>}</>;
}
