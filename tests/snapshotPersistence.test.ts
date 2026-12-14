import {expect,it} from 'vitest';
import {assess,computeChart} from '../src/engine';
import {parseLegacyHistory} from '../src/chartHistory';
import {defaultDesign} from '../src/canvasModel';
import {encodeCanvasFile,readCanvasFile,maxCanvasFileBytes} from '../src/canvasFile';
import {packChart,unpackChart} from '../src/chartWire';

const chart=computeChart(Date.parse('2026-11-11T11:05:00+08:00'));
const entry=assess(chart,'概览');

it('restores mixed legacy history without treating one invalid row as an empty collection',()=>{
  const items=['0.1.0','0.3.0','0.4.0'].map((version,index)=>({
    ...entry,id:String(index),chart:{...chart,rulesVersion:version+'-experimental'},
  }));
  const broken={...entry,chart:{...chart,palaces:Array(9).fill(null)}};
  const parsed=parseLegacyHistory(JSON.stringify([items[0],broken,null,...items.slice(1)]));
  expect(parsed.skipped).toBe(2);
  expect(parsed.items.map(x=>x.chart.rulesVersion)).toEqual(items.map(x=>x.chart.rulesVersion));
  expect(parseLegacyHistory('[').skipped).toBe(1);
});

it('reads old complete canvas exports and compact files without recomputing the chart',async()=>{
  const design=defaultDesign();
  const full=new Blob([JSON.stringify({...design,chartSnapshot:chart},null,2)]);
  const compact=new Blob([encodeCanvasFile(design,chart)]);
  expect(full.size).toBeGreaterThan(300000);
  expect(compact.size).toBeLessThan(full.size);
  for(const file of [full,compact]){
    const value=await readCanvasFile(file);
    expect(value.design.rings.map(r=>r.id)).toEqual(design.rings.map(r=>r.id));
    expect(value.chart).toEqual(JSON.parse(JSON.stringify(chart)));
  }
  await expect(readCanvasFile(new Blob([new Uint8Array(maxCanvasFileBytes+1)]))).rejects.toThrow('8 MB');
});

it('only removes results that can be reconstructed in the original order',()=>{
  const original=packChart(chart);
  expect(unpackChart(original)).toEqual(chart);
  const custom={...chart,results:[...chart.results].reverse()};
  expect(packChart(custom)).toBe(custom);
});
