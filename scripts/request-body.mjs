// Count wire bytes once. Decode only after the final chunk so a split code point survives.
export function readJsonBody(req,limit,message){
 return new Promise((resolve,reject)=>{
  const chunks=[];
  let size=0;
  req.on('error',reject);
  req.once('aborted',()=>reject(new Error('请求已中断')));
  req.on('data',chunk=>{
   if(size>limit)return;
   const bytes=Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk);
   size+=bytes.length;
   if(size>limit){
    chunks.length=0;
    reject(Object.assign(new Error(message),{status:413}));
   }else chunks.push(bytes);
  });
  req.once('end',()=>{
   if(size>limit)return;
   try{
    const bytes=chunks.length===1?chunks[0]:Buffer.concat(chunks,size);
    resolve(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
   }catch{reject(Object.assign(new Error('请求内容须为有效的 UTF-8 JSON'),{status:400}));}
  });
 });
}
