import {searchAiBookPages,readAiBookPages} from './bookSearch';
self.onmessage=async(event:MessageEvent)=>{const {id,action,query,options,ids}=event.data;try{const result=action==='read'?await readAiBookPages(ids):await searchAiBookPages(query,options);self.postMessage({id,result});}catch{self.postMessage({id,error:'原书资料暂时读取失败'});}};
