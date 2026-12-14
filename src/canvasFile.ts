import type {Chart} from './domain';
import {validateDesign,type CanvasDesign} from './canvasModel';
import {chartSnapshot} from './chartSnapshot';
import {packChart,unpackChart} from './chartWire';

// Version 1 designs may contain a complete, pretty-printed chart from older releases.
export const maxCanvasFileBytes=8*1024*1024;
const sizeMessage='宫盘文件超过 8 MB，请核对文件。';

export function encodeCanvasFile(design:CanvasDesign,chart:Chart){
  const data=JSON.stringify({...design,snapshotFormat:2,chartSnapshot:packChart(chart)});
  if(new Blob([data]).size>maxCanvasFileBytes)throw Error(sizeMessage);
  return data;
}

export async function readCanvasFile(file:Blob){
  if(file.size>maxCanvasFileBytes)throw Error(sizeMessage);
  const raw=JSON.parse((await file.text()).replace(/^\uFEFF/,''));
  const design=validateDesign(raw);
  if(raw.chartSnapshot==null)return {design,chart:null};
  if(raw.snapshotFormat!=null&&raw.snapshotFormat!==2)throw Error('请用较新版本打开这份宫盘。');
  const chart=chartSnapshot(raw.snapshotFormat===2?unpackChart(raw.chartSnapshot):raw.chartSnapshot);
  if(!chart)throw Error('无法读取这份盘面文件');
  return {design,chart};
}
