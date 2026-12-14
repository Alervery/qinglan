import {useEffect,useState} from 'react';
import {dayRequestKey,type DayRequest,type TimelinePreview} from './model';
import {cloudEdition,cloudRequest,cloudGeneration} from '../cloud/client';
import {cloudRetryEvent,shouldRetry} from '../cloud/recovery';
import {SharedTasks} from '../sharedTask';
import {localDay} from './workerClient';

const previews=new SharedTasks<TimelinePreview>(62,value=>value.days.length);
type State={key:string;data:TimelinePreview|null;busy:boolean;error:string};
export function useDayTimeline(request:DayRequest|null){
 const key=request?cloudGeneration()+'|'+dayRequestKey(request):'';
 const [state,setState]=useState<State>({key:'',data:null,busy:false,error:''});
 const [attempt,tryAgain]=useState(0);
 useEffect(()=>{
  if(!cloudEdition||!state.error)return;
  const retry=(e:Event)=>{if(shouldRetry(e,'timeline'))tryAgain(n=>n+1);};
  window.addEventListener(cloudRetryEvent,retry);
  return()=>window.removeEventListener(cloudRetryEvent,retry);
 },[state.error]);
 useEffect(()=>{
  if(!request){setState({key,data:null,busy:false,error:''});return;}
  const c=new AbortController();
  const cached=previews.get(key);
  if(!cached)setState({key,data:null,busy:true,error:''});
  void previews.run(key,signal=>cloudEdition?cloudRequest<TimelinePreview>('timeline',request,signal)
   :localDay({type:'preview',request},signal),c.signal).then(data=>{
    if(!c.signal.aborted)setState({key,data,busy:false,error:''});
   },error=>{if(!c.signal.aborted)setState({key,data:null,busy:false,error:error.message});});
  return()=>c.abort();
 },[key,attempt]);
 if(state.key===key)return state;
 const cached=previews.get(key);
 return {key,data:cached||null,busy:!!request&&!cached,error:''};
}
