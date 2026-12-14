import {isQinglanNative,nativeRequest} from './mobile/nativeBridge';

function encodedSlice(blob:Blob){
 return new Promise<string>((resolve,reject)=>{
  const reader=new FileReader();
  reader.onerror=()=>reject(reader.error);
  reader.onload=()=>resolve(String(reader.result).split(',')[1]||'');
  reader.readAsDataURL(blob);
 });
}

/** Android WebView does not download blob: links. Stream to the document
 * selected by the user in the system picker without exposing its URI to JS. */
export async function downloadBlob(blob:Blob,name:string,signal?:AbortSignal){
 if(!isQinglanNative()){
  const link=document.createElement('a'),url=URL.createObjectURL(blob);
  link.href=url;link.download=name;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
  return true;
 }
 const {id}=await nativeRequest<{id?:string}>('document.create',{name,type:blob.type,size:blob.size},180000);
 if(!id)return false;
 try{
  const size=192*1024;
  for(let start=0;start<blob.size;start+=size){
   if(signal?.aborted)throw new DOMException('已停止','AbortError');
   const bytes=await encodedSlice(blob.slice(start,start+size));
   await nativeRequest('document.append',{id,start,bytes});
  }
  await nativeRequest('document.finish',{id});return true;
 }catch(error){
  await nativeRequest('document.cancel',{id}).catch(()=>{});
  throw error;
 }
}
