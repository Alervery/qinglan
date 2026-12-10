const outputText=data=>data.output_text||data.output?.flatMap(item=>item.content||[]).filter(part=>part.type==='output_text').map(part=>part.text).join('\n')||'';
const incomplete=()=>new Error('模型输出未完成，请重试');

// Read either SSE or a complete JSON response. Some compatible services return
// JSON even when stream:true was requested; that does not require another call.
export async function readModelResponse(response,protocol,onStream){
 let text='',actual='',ended=false;
 const append=value=>{if(typeof value==='string'&&value){text+=value;onStream?.({type:'text',text:value});}};
 const reasoning=value=>{if(typeof value==='string'&&value)onStream?.({type:'reasoning',text:value});};
 const check=data=>{
  if(data.status==='incomplete')throw incomplete();
  if(data.status==='failed'||data.error)throw new Error('模型服务返回错误');
 };
 if(!response.headers.get('content-type')?.includes('text/event-stream')){
  const data=await response.json();check(data);actual=data.model||'';
  if(data.choices?.[0]?.finish_reason==='length'||data.stop_reason==='max_tokens')throw incomplete();
  append(protocol==='chat'?data.choices?.[0]?.message?.content:protocol==='responses'?outputText(data):data.content?.filter(part=>part.type==='text').map(part=>part.text).join('\n'));
  return {text,actual};
 }
 if(!response.body)throw new Error('模型连接中断');
 const event=raw=>{
  const data=raw.split(/\r?\n/).filter(line=>line.startsWith('data:')).map(line=>line.slice(5).trimStart()).join('\n');
  if(!data.trim())return;
  if(data.trim()==='[DONE]'){if(protocol!=='responses')ended=true;return;}
  let e;try{e=JSON.parse(data);}catch{throw new Error('模型服务返回的流式内容无法读取');}
  if(e.type==='error'||e.error)throw new Error('模型服务返回错误');
  actual=e.response?.model||e.model||e.message?.model||actual;
  if(protocol==='responses'){
   if(e.type==='response.failed')throw new Error('模型服务返回错误');
   if(e.type==='response.incomplete')throw incomplete();
   if(e.type==='response.output_text.delta')append(e.delta);
   if(e.type==='response.reasoning_summary_text.delta')reasoning(e.delta);
   if(e.type==='response.completed'){check(e.response||{});if(!text)append(outputText(e.response||{}));ended=true;}
  }else if(protocol==='chat'){
   const choice=e.choices?.[0];if(choice?.finish_reason==='length')throw incomplete();
   append(choice?.delta?.content);reasoning(choice?.delta?.reasoning_content);
  }else{
   if(e.delta?.stop_reason==='max_tokens')throw incomplete();
   if(e.delta?.type==='text_delta')append(e.delta.text);
   if(e.delta?.type==='thinking_delta')reasoning(e.delta.thinking);
   if(e.type==='message_stop')ended=true;
  }
 };
 const decoder=new TextDecoder();let buffer='';
 for await(const chunk of response.body){
  buffer+=decoder.decode(chunk,{stream:true});
  let boundary;while((boundary=/\r?\n\r?\n/.exec(buffer))){event(buffer.slice(0,boundary.index));buffer=buffer.slice(boundary.index+boundary[0].length);}
 }
 buffer+=decoder.decode();if(buffer.trim())event(buffer);
 if(!ended)throw new Error('模型响应中断，请重试');
 return {text,actual};
}
