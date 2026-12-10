import {useEffect,useRef,useState,type FormEvent} from 'react';
import {createPortal} from 'react-dom';
import {ImagePlus,PenLine} from 'lucide-react';
import {cloudEdition,cloudFeedbackImage,cloudRequest} from './client';
import {prepareSuggestionPicture,readSuggestionPictures,suggestionPictureLimit,writeSuggestionPictures,type DraftPicture} from './suggestionPictures';
import './suggestions.css';

const openEvent='qinglan-open-suggestions',draftKey='qinglan-suggestion-draft-v1',maxLength=5000;
type Draft={text:string;requestId:string;pictureKey?:string};
type Suggestion={receipt:string;account:string;text:string;receivedAt:string;images?:{position:number;width:number;height:number}[]};
type Page={total:number;items:Suggestion[];nextBefore:number|null};
const emptyDraft:Draft={text:'',requestId:''};
function readDraft():Draft{
 try{
  const v=JSON.parse(localStorage.getItem(draftKey)||'null');
  if(typeof v?.text==='string'&&v.text.length<=maxLength&&typeof v.requestId==='string')return {text:v.text,requestId:v.requestId,pictureKey:typeof v.pictureKey==='string'?v.pictureKey:undefined};
 }catch{}
 return emptyDraft;
}
function saveDraft(value:Draft){
 try{if(value.text||value.pictureKey||value.requestId)localStorage.setItem(draftKey,JSON.stringify(value));else localStorage.removeItem(draftKey);}catch{}
}
function requestId(){
 return Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
}
export function CloudSuggestionButton(){
 return cloudEdition?<button type="button" className="cloud-suggestion-trigger" aria-label="用户建议" title="用户建议" data-canvas-control
  onClick={()=>window.dispatchEvent(new Event(openEvent))}><PenLine size={14} aria-hidden="true"/><span>建议</span></button>:null;
}

function BlobPicture({blob,alt}:{blob:Blob;alt:string}){
 const [url,setUrl]=useState('');
 useEffect(()=>{const next=URL.createObjectURL(blob);setUrl(next);return()=>URL.revokeObjectURL(next);},[blob]);
 return url?<img src={url} alt={alt}/>:null;
}

function ReceivedPicture({receipt,position}:{receipt:string;position:number}){
 const [open,setOpen]=useState(false),[picture,setPicture]=useState<Blob|null>(null),[error,setError]=useState('');
 const [attempt,retry]=useState(0);
 useEffect(()=>{
  if(!open)return;
  const cancel=new AbortController();
  setError('');setPicture(null);
  void cloudFeedbackImage(receipt,position,cancel.signal).then(blob=>{if(!cancel.signal.aborted)setPicture(blob);},e=>{if(!cancel.signal.aborted)setError(e.message);});
  return()=>cancel.abort();
 },[receipt,position,open,attempt]);
 return <div className="cloud-received-picture">
  <button type="button" className="cloud-suggestion-subtle" aria-expanded={open} onClick={()=>{if(open)setPicture(null);setOpen(!open);}}>{open?'收起':'查看'}图片 {position+1}</button>
  {open&&(picture?<BlobPicture blob={picture} alt={'建议图片 '+(position+1)}/>:error?<p role="alert">{error} <button type="button" className="cloud-suggestion-subtle" onClick={()=>retry(n=>n+1)}>重试</button></p>:<p role="status">正在读取图片…</p>)}
 </div>;
}

export function CloudSuggestions(){
 const dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLElement|null>(null),sending=useRef(false);
 const [draft,setDraft]=useState(readDraft),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
 const draftNow=useRef(draft),fileInput=useRef<HTMLInputElement>(null),picturesStarted=useRef(false),pictureJob=useRef(false);
 const [pictures,setPictures]=useState<DraftPicture[]>([]),[pictureBusy,setPictureBusy]=useState(false),[pictureError,setPictureError]=useState(''),[visible,setVisible]=useState(false);
 const [owner,setOwner]=useState(false),[view,setView]=useState<'compose'|'collected'>('compose');
 const [page,setPage]=useState<Page|null>(null),[loading,setLoading]=useState(false),[listError,setListError]=useState('');
 useEffect(()=>{
  const open=()=>{
   if(!dialog.current||dialog.current.open)return;
   trigger.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
   setView('compose');setVisible(true);setMessage('');setError('');
   dialog.current.showModal();
   if(!picturesStarted.current){
    picturesStarted.current=true;
    const key=draftNow.current.pictureKey;
    if(key){
     pictureJob.current=true;setPictureBusy(true);
     void readSuggestionPictures(key).then(items=>{setPictures(items);if(!items.length)setPictureError('未能读取上次的图片草稿，请重新选择');},()=>setPictureError('未能读取上次的图片草稿，请重新选择')).finally(()=>{pictureJob.current=false;setPictureBusy(false);});
    }
   }
   void cloudRequest<{canReviewFeedback?:boolean}>('check',{}).then(value=>setOwner(value.canReviewFeedback===true)).catch(()=>setOwner(false));
  };
  window.addEventListener(openEvent,open);return()=>window.removeEventListener(openEvent,open);
 },[]);
 function change(value:Draft){draftNow.current=value;saveDraft(value);setDraft(value);}
 async function replacePictures(items:DraftPicture[]){
  const pictureKey=items.length?requestId():undefined;
  setPictures(items);
  change({...draftNow.current,pictureKey,requestId:''});setMessage('');setError('');
  try{await writeSuggestionPictures(pictureKey||'',items);}
  catch{setPictureError('图片可在本次提交，关闭应用后可能需要重选');}
 }
 async function choosePictures(files:File[]){
  if(!files.length||pictureJob.current||sending.current)return;
  pictureJob.current=true;setPictureBusy(true);setPictureError('');
  try{
   const available=suggestionPictureLimit-pictures.length,added:DraftPicture[]=[];
   const warnings=new Set<string>();
   for(const file of files.slice(0,available)){
    try{added.push({id:requestId(),blob:await prepareSuggestionPicture(file)});}
    catch(e){warnings.add(e instanceof Error?e.message:'这张图片无法打开');}
   }
   if(files.length>available)warnings.add('每条建议最多添加 3 张图片');
   if(warnings.size)setPictureError([...warnings].join('；'));
   if(added.length)await replacePictures([...pictures,...added]);
  }finally{pictureJob.current=false;setPictureBusy(false);}
 }
 async function removePicture(id:string){
  if(pictureJob.current||sending.current)return;
  pictureJob.current=true;setPictureBusy(true);setPictureError('');
  try{await replacePictures(pictures.filter(p=>p.id!==id));}
  finally{pictureJob.current=false;setPictureBusy(false);}
 }
 async function submit(event:FormEvent){
  event.preventDefault();if((!draft.text.trim()&&!pictures.length)||sending.current||pictureJob.current)return;
  const record={...draft,requestId:/^[a-f0-9]{32}$/.test(draft.requestId)?draft.requestId:requestId()};
  change(record);sending.current=true;setBusy(true);setError('');setMessage('');
  try{
   const textOnly={text:record.text,requestId:record.requestId};
   let body:typeof textOnly|FormData=textOnly;
   if(pictures.length){
    const form=new FormData();form.append('text',record.text);form.append('requestId',record.requestId);
    pictures.forEach((picture,index)=>form.append('image',picture.blob,'suggestion-'+(index+1)+'.jpg'));
    body=form;
   }
   const result=await cloudRequest<{receipt?:string}>('feedback',body);
   if(!result.receipt)throw Error('未收到保存确认');
   change(emptyDraft);setPictures([]);setPictureError('');
   if(pictures.length)await writeSuggestionPictures('',[]).catch(()=>{});
   setMessage('建议已收到，谢谢你写下来。');
  }catch(e){setError((e instanceof Error?e.message:'暂时无法提交')+(pictures.length?'。正文和图片已保留，可以重试。':'。原文已保留，可以重试。'));}
  finally{sending.current=false;setBusy(false);}
 }
 async function list(before?:number){
  setView('collected');setLoading(true);setListError('');if(before===undefined)setPage(null);
  try{
   const next=await cloudRequest<Page>('feedback-list',before===undefined?{}:{before});
   setPage(previous=>before!==undefined&&previous?{...next,items:[...previous.items,...next.items]}:next);
  }catch(e){setListError(e instanceof Error?e.message:'暂时无法读取建议');}
  finally{setLoading(false);}
 }
 if(!cloudEdition)return null;
 return createPortal(<dialog ref={dialog} className="cloud-suggestion-dialog" aria-labelledby="cloud-suggestion-title"
  onClose={()=>{setVisible(false);if(trigger.current?.isConnected)trigger.current.focus({preventScroll:true});}}>
  <header><h2 id="cloud-suggestion-title">{view==='compose'?'用户建议':'用户建议汇总'}</h2>
   <button type="button" aria-label="关闭用户建议" className="cloud-suggestion-close" onClick={()=>dialog.current?.close()}>×</button>
  </header>
  {view==='compose'?<form onSubmit={e=>void submit(e)}>
   <p>哪里好用，哪里卡住了，或者希望青岚做些什么，都可以写下来。</p>
   <label htmlFor="cloud-suggestion-text">建议正文</label>
   <textarea id="cloud-suggestion-text" placeholder="在这里写下你的建议…" rows={7} maxLength={maxLength}
    value={draft.text} disabled={busy} onChange={e=>{change({...draftNow.current,text:e.target.value,requestId:''});setMessage('');setError('');}}/>
   <div className="cloud-suggestion-count">{draft.text.length} / {maxLength}</div>
   <div className="cloud-suggestion-picture-control">
    <input ref={fileInput} type="file" accept="image/*" multiple hidden aria-label="选择建议图片" disabled={busy||pictureBusy}
     onChange={e=>{const files=Array.from(e.currentTarget.files||[]);e.currentTarget.value='';void choosePictures(files);}}/>
    <button type="button" className="cloud-suggestion-subtle" disabled={busy||pictureBusy||pictures.length>=suggestionPictureLimit}
     onClick={()=>fileInput.current?.click()}><ImagePlus size={15} aria-hidden="true"/>添加图片</button>
    <small>{pictures.length} / {suggestionPictureLimit} · 图片会压缩后上传</small>
   </div>
   {pictureBusy&&<p role="status">正在处理图片…</p>}{pictureError&&<p role="alert">{pictureError}</p>}
   {visible&&pictures.length>0&&<ul className="cloud-suggestion-pictures" aria-label="待提交图片">
    {pictures.map((picture,index)=><li key={picture.id}><BlobPicture blob={picture.blob} alt={'待提交图片 '+(index+1)}/>
     <button type="button" aria-label={'移除第 '+(index+1)+' 张图片'} disabled={busy||pictureBusy} onClick={()=>void removePicture(picture.id)}>×</button></li>)}
   </ul>}
   {error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
   <footer>{owner&&<button type="button" className="cloud-suggestion-subtle" disabled={loading} onClick={()=>void list()}>查看已收建议</button>}
    <button type="submit" disabled={busy||pictureBusy||(!draft.text.trim()&&!pictures.length)}>{busy?'正在提交…':'提交建议'}</button></footer>
  </form>:<section aria-label="已收建议">
   <div className="cloud-suggestion-review"><button type="button" className="cloud-suggestion-subtle" onClick={()=>setView('compose')}>返回写建议</button>{page&&<b>已收 {page.total} 条</b>}</div>
   {loading&&<p role="status">正在读取建议…</p>}{listError&&<p role="alert">{listError} <button type="button" className="cloud-suggestion-subtle" onClick={()=>void list()}>重新读取</button></p>}
   {page?.items.map((item,index)=><details key={item.receipt} open={index===0}><summary>{new Date(item.receivedAt).toLocaleString('zh-CN')} · {item.account==='owner-pilot'?'本人':item.account}</summary>
    {item.text&&<p>{item.text}</p>}{visible&&item.images?.map(image=><ReceivedPicture key={image.position} receipt={item.receipt} position={image.position}/>)}</details>)}
   {page?.total===0&&<p>暂时没有收到建议。</p>}
   {page?.nextBefore&&<button type="button" className="cloud-suggestion-subtle" disabled={loading} onClick={()=>void list(page.nextBefore!)}>加载更早的建议</button>}
  </section>}
 </dialog>,document.body);
}
