import {useEffect,useState} from 'react';
import type {Chart} from './domain';
import {formatTime} from './engine';
import {basisOptions,timeEvidence,validPlace,zoneWall} from './timeBasis';

export function chartReferenceClocks(chart:Chart,instant=Date.parse(chart.inputTime),seconds=false){
 const options=basisOptions(chart.timeBasis),beijing=zoneWall(instant,'Asia/Shanghai').replace('T',' ').slice(0,seconds?19:16);
 const solar=options&&validPlace(options.place)?timeEvidence(instant,{...options,solar:true}).effectiveWall.replace('T',' ').slice(0,seconds?19:16):null;
 return {beijing,solar,selected:chart.timeBasis?.solar?'solar':'beijing'} as const;
}

function useReferenceInstant(chart:Chart,live:boolean){
 const [now,setNow]=useState(()=>Date.now());
 useEffect(()=>{
  if(!live)return;
  const refresh=()=>{if(document.visibilityState!=='hidden')setNow(Date.now());};
  refresh();const timer=window.setInterval(refresh,1000);
  window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);
  return()=>{window.clearInterval(timer);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);};
 },[live]);
 return live?now:Date.parse(chart.inputTime);
}

export function ChartReferenceClocks({chart,live}:{chart:Chart;live:boolean}){
 const clocks=chartReferenceClocks(chart,useReferenceInstant(chart,live),live);
 return <span className="chart-reference-clocks" role="group" aria-label="同一时刻的北京时间和真太阳时"><span data-reference-clock="beijing" data-selected={clocks.selected==='beijing'}><small>北京时间</small><time>{clocks.beijing}</time></span><span data-reference-clock="solar" data-selected={clocks.selected==='solar'}><small>真太阳时</small><time>{clocks.solar||'待确认地点'}</time></span></span>;
}

/** The clock updates independently of the chart and uses its saved time basis. */
export function useChartReferenceTime(chart:Chart,live:boolean){
 const [now,setNow]=useState(()=>Date.now());
 useEffect(()=>{
  if(!live)return;
  const refresh=()=>{if(document.visibilityState!=='hidden')setNow(Date.now());};
  refresh();
  const timer=window.setInterval(refresh,1000);
  window.addEventListener('focus',refresh);
  document.addEventListener('visibilitychange',refresh);
  return()=>{window.clearInterval(timer);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);};
 },[live]);
 const options=basisOptions(chart.timeBasis);
 if(live)return options?timeEvidence(now,options).effectiveWall.replace('T',' '):formatTime(now,'Asia/Shanghai',true);
 return (chart.timeBasis?.effectiveWall||formatTime(chart.inputTime)).replace('T',' ').slice(0,16);
}

export function ChartReferenceTime({chart,live}:{chart:Chart;live:boolean}){
 return <>{useChartReferenceTime(chart,live)}</>;
}
