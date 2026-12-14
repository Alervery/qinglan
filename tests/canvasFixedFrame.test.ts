import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it} from 'vitest';
import {FixedRingFrame} from '../src/FixedCanvasFrame';
import {newRing} from '../src/canvasModel';

it.each(['circle','octagon'] as const)('二十四山和节气的八宫主分隔对齐 %s',shape=>{
 const mountains={...newRing('二十四山'),system:'branch' as const};
 for(const ring of [mountains,newRing('二十四节气 · 一气统三')]){
  const html=renderToStaticMarkup(createElement(FixedRingFrame,{id:ring.id,ring,shape,scale:.3,inner:200,outer:400}));
  const angles=Array.from(html.matchAll(/data-fixed-divider="palace"><path d="M ([^ ]+) ([^ ]+) L/g),([,x,y])=>
   Math.round(Math.atan2(Number(x),-Number(y))*1800/Math.PI)/10
  ).sort((a,b)=>a-b);
  expect(angles).toEqual([-157.5,-112.5,-67.5,-22.5,22.5,67.5,112.5,157.5]);
  expect(html.match(/data-fixed-divider="cell"/g)).toHaveLength(ring===mountains?16:64);
 }
});
