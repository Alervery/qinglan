export const suggestionPictureLimit=3;
const maxBytes=2*1024*1024;
export type DraftPicture={id:string;blob:Blob};
type SavedPictures={key:string;items:DraftPicture[]};

async function pictureSource(file:File):Promise<{image:CanvasImageSource;width:number;height:number;release:()=>void}>{
 try{
  if(typeof createImageBitmap==='function'){
   const bitmap=await createImageBitmap(file);
   return {image:bitmap,width:bitmap.width,height:bitmap.height,release:()=>bitmap.close()};
  }
 }catch{/* Some Android WebViews only decode a photo through an image element. */}
 const url=URL.createObjectURL(file),image=new Image();
 try{
  await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(Error('这张图片打不开，请试试 JPG、PNG 或 WebP'));image.src=url;});
  return {image,width:image.naturalWidth,height:image.naturalHeight,release:()=>{image.src='';URL.revokeObjectURL(url);}};
 }catch(e){URL.revokeObjectURL(url);throw e;}
}
export async function prepareSuggestionPicture(file:File):Promise<Blob>{
 if(file.size>25*1024*1024)throw Error('原图超过 25 MB，请选较小的图片');
 if(file.type==='image/svg+xml'||/\.svgz?$/i.test(file.name))throw Error('请选择照片或截图');
 const source=await pictureSource(file),canvas=document.createElement('canvas');
 try{
  if(!source.width||!source.height)throw Error('这张图片打不开，请重新选择');
  const context=canvas.getContext('2d');
  if(!context)throw Error('这个设备暂时无法处理图片');
  let scale=Math.min(1,2400/Math.max(source.width,source.height));
  for(let i=0;i<4;i++){
   canvas.width=Math.max(1,Math.round(source.width*scale));canvas.height=Math.max(1,Math.round(source.height*scale));
   context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);
   context.drawImage(source.image,0,0,canvas.width,canvas.height);
   const jpeg=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/jpeg',.89-i*.07));
   if(jpeg?.type==='image/jpeg'&&jpeg.size<=maxBytes)return jpeg;
   scale*=.78;
  }
  throw Error('这张图片仍然太大，请换一张');
 }finally{source.release();canvas.width=canvas.height=1;}
}

async function draftStore<T>(mode:IDBTransactionMode,work:(store:IDBObjectStore)=>IDBRequest<T>){
 const db=await new Promise<IDBDatabase>((resolve,reject)=>{
  const req=indexedDB.open('qinglan-suggestion-pictures',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('draft');
  req.onerror=()=>reject(req.error);req.onsuccess=()=>resolve(req.result);
 });
 try{
  return await new Promise<T>((resolve,reject)=>{
   const tx=db.transaction('draft',mode),req=work(tx.objectStore('draft'));
   tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error||Error('图片草稿未能保存'));
  });
 }finally{db.close();}
}
export async function readSuggestionPictures(key:string):Promise<DraftPicture[]>{
 if(!key)return [];
 const result=await draftStore<SavedPictures|undefined>('readonly',store=>store.get('current'));
 return result?.key===key&&Array.isArray(result.items)?result.items.filter(item=>item.blob instanceof Blob&&item.blob.type==='image/jpeg'&&item.blob.size<=maxBytes).slice(0,suggestionPictureLimit):[];
}
export async function writeSuggestionPictures(key:string,items:DraftPicture[]){
 if(items.length)await draftStore('readwrite',store=>store.put({key,items},'current'));
 else await draftStore('readwrite',store=>store.delete('current'));
}
