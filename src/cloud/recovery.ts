import {useEffect,useSyncExternalStore} from 'react';
import {currentCloudIssue,subscribeCloudIssue} from './transport';
export const cloudRetryEvent='qinglan-retry-cloud';
export function retryCloud(){window.dispatchEvent(new Event(cloudRetryEvent));}
export function useCloudIssue(){return useSyncExternalStore(subscribeCloudIssue,currentCloudIssue,()=> '');}
export function CloudRecovery(){
 useEffect(()=>{
  let timer:ReturnType<typeof setTimeout>|undefined;
  const online=()=>{clearTimeout(timer);timer=setTimeout(()=>{if(document.visibilityState==='visible')retryCloud();},450);};
  const visible=()=>{if(document.visibilityState==='visible'&&currentCloudIssue())online();};
  window.addEventListener('online',online);window.addEventListener('qinglan-cloud-network-changed',online);window.addEventListener('focus',visible);document.addEventListener('visibilitychange',visible);
  return()=>{clearTimeout(timer);window.removeEventListener('online',online);window.removeEventListener('qinglan-cloud-network-changed',online);window.removeEventListener('focus',visible);document.removeEventListener('visibilitychange',visible);};
 },[]);
 return null;
}
