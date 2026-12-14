import {TimeEvidenceView} from './TimeSettings';
import type {Chart} from './domain';
import {ChartTimeControls} from './ChartTimeControls';
import type {TimeOptions} from './timeBasis';
import {useState,type ReactNode} from 'react';
export function AppTimeInfo({chart,live,mode,alignment,month,onSolarChange,compact=false,timeline}:{chart:Chart;live:boolean;mode:string;alignment:string;month:string;onSolarChange?:(solar:boolean,scene:TimeOptions['scene'])=>void;compact?:boolean;timeline?:ReactNode}){
 const [visited,setVisited]=useState(false);
 return <details className="app-time-info" data-compact={compact} onToggle={e=>{if(e.currentTarget.open)setVisited(true);}}><summary>{compact?<span className="app-time-compact-label">{mode.includes('预览')?'预览⌄':'时间⌄'}</span>:<><ChartTimeControls chart={chart} live={live} onBeforeChange={onSolarChange}/><small className="app-time-mode">{mode} · {chart.pillars[3]}时 · {chart.term} · {chart.yang?'阳遁':'阴遁'}{chart.ju}局 ⌄</small></>}</summary>{visited&&<div><b>{mode} · 当前时盘</b>{compact&&<ChartTimeControls chart={chart} live={live} onBeforeChange={onSolarChange}/>}<p>四柱：{chart.pillars.join(' · ')}</p><p>授气参考：{alignment} · 节气月令：{month}</p>{timeline}<p>两行时间是同一时刻，勾选真太阳时后，日柱和时柱按校正后的时间计算。</p><TimeEvidenceView chart={chart}/><p>时干地盘定位、星门神与条件事件请点击实际宫位查看。</p></div>}</details>;
}
