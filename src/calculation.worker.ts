import {profiles,searchFuture,type Horizon} from './intent';
import {notebookAlertWindows,type NotebookAlertRequest} from './notebook/alerts';
import {buildTimelinePreview,chartWindowsForDay,type DayRequest} from './dayTimeline/model';
import {projectDay} from './dayTimeline/dayChart';
import {scoreRange,scoreRangePreview,type RangeRequest} from './scoring/runtime';
import type {TimeOptions} from './timeBasis';

export type DayJob={type:'preview';request:DayRequest}|{type:'windows';request:Pick<DayRequest,'date'|'timeOptions'|'dayPolicy'>};
type Job=DayJob
 |{type:'range';id:number;request:RangeRequest;download?:boolean}
 |{type:'future';id:number;profileId:string;start:number;horizon:Horizon;policy:'23'|'00';timeOptions?:TimeOptions}
 |{type:'alerts';request:NotebookAlertRequest};

self.onmessage=(event:MessageEvent<Job>)=>{
 const job=event.data,id='id' in job?job.id:0;
 try{
  let result:unknown;
  switch(job.type){
   case 'preview':result=buildTimelinePreview(job.request);break;
   case 'windows':{
    const {date,timeOptions,dayPolicy}=job.request;
    result=projectDay(chartWindowsForDay(date,timeOptions,dayPolicy));break;
   }
   case 'range':{
    const progress=(windows:number,fraction:number)=>self.postMessage({id,type:'progress',windows,fraction});
    result=job.download?new Blob([JSON.stringify(scoreRange(job.request,progress))],{type:'application/json'}):scoreRangePreview(job.request,progress);
    break;
   }
   case 'alerts':result=notebookAlertWindows(job.request);break;
   case 'future':{
    const profile=profiles.find(p=>p.id===job.profileId);
    if(!profile)throw Error('未知目的');
    const progress=(scanned:number,fraction:number)=>self.postMessage({id,type:'progress',scanned,fraction});
    result=searchFuture(profile,job.start,job.horizon,job.policy,progress,job.timeOptions);
    break;
   }
  }
  self.postMessage({id,type:'done',result});
 }catch(error){self.postMessage({id,type:'error',error:error instanceof Error?error.message:'计算未完成'});}
};
