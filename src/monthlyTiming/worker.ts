import {chartWindowsForDay} from '../dayTimeline/model';
import type {TimingRequest} from './model';
self.onmessage=(event:MessageEvent<{date:string;request:TimingRequest}>)=>{
 try{const {date,request}=event.data;self.postMessage({day:chartWindowsForDay(date,request.timeOptions,request.dayPolicy)});}
 catch(error){self.postMessage({error:error instanceof Error?error.message:'当天盘面未能准备好，请重试'});}
};
