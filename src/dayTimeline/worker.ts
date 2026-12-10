import {buildDayTimeline,type DayRequest} from './model';
self.onmessage=(event:MessageEvent<{id:number;request:DayRequest}>)=>{
 const {id,request}=event.data;
 try{const result=buildDayTimeline(request,(day,windows)=>self.postMessage({id,type:'progress',day,windows}));self.postMessage({id,type:'done',result});}
 catch(error){self.postMessage({id,type:'error',error:error instanceof Error?error.message:'当日时辰未能算出'});}
};

