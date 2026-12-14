import {useEffect,useState,type ComponentProps} from 'react';
import {CompassAppDock as Dock} from './CompassAiDock';
import {prepareAiRecords} from './ai/storage';

/** Read the saved conversation before deciding whether to start live analysis. */
export function CompassAppDock(props:ComponentProps<typeof Dock>){
 const [ready,setReady]=useState(false);
 useEffect(()=>{
  let active=true;
  const done=()=>{if(active)setReady(true);};
  void prepareAiRecords().then(done,done);
  return()=>{active=false;};
 },[]);
 return ready?<Dock {...props}/>:null;
}
