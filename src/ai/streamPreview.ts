/** Only reader-facing report fields are previewed; tool calls and IDs stay out of chat. */
export function reportStreamPreview(raw:string):string{
 if(!/"(?:action|status)"\s*:\s*"(?:report|complete|clarification)"/.test(raw))return '';
 const fields=['judgment','summary','actions','clarificationQuestions'];const parts:string[]=[];
 for(const field of fields){
  const match=new RegExp('"'+field+'"\\s*:\\s*').exec(raw);if(!match)continue;
  let index=match.index+match[0].length;const array=raw[index]==='[';if(array)index++;
  do{while(/[\s,]/.test(raw[index]||'x'))index++;if(raw[index]!=='"')break;
   index++;let value='',closed=false;
   while(index<raw.length){const c=raw[index++];if(c==='"'){closed=true;break;}if(c==='\\'){
    if(index>=raw.length)break;const escaped=raw[index++];
    if(escaped==='u'){const hex=raw.slice(index,index+4);if(!/^[0-9a-f]{4}$/i.test(hex))break;value+=String.fromCharCode(parseInt(hex,16));index+=4;}
    else value+=({n:'\n',r:'\r',t:'\t',b:'\b',f:'\f'} as Record<string,string>)[escaped]??escaped;
   }else value+=c;}
   if(value)parts.push(value);if(!closed||!array)break;
  }while(index<raw.length);
 }
 return [...new Set(parts)].join('\n\n');
}
