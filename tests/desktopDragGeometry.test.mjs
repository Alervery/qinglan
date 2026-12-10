import {describe,it,expect} from 'vitest';
import geometry from '../desktop/dragGeometry.cjs';
describe('window drag uses one coordinate system and integer Win32 bounds',()=>{
 it('recognizes hovering anywhere in the window, including the outer plate',()=>{
  const bounds={x:100,y:200,width:800,height:800};
  for(const cursor of [{x:100,y:200},{x:899,y:999},{x:190,y:850},{x:500,y:600}])expect(geometry.isInsideWidget(bounds,cursor)).toBe(true);
  for(const cursor of [{x:99,y:600},{x:900,y:600},{x:500,y:1000},{x:NaN,y:600}])expect(geometry.isInsideWidget(bounds,cursor)).toBe(false);
 });
 it('moves without changing window size, including fractional browser coordinates',()=>{
  expect(geometry.moveDragBounds({x:517,y:213,width:260,height:260},{x:49.6,y:30.4})).toEqual({x:567,y:243,width:260,height:260});
 });
 it('supports monitors to the left and rejects invalid coordinates before native calls',()=>{
  expect(geometry.moveDragBounds({x:10,y:20,width:260,height:260},{x:-500,y:-100}).x).toBe(-490);
  for(const x of [NaN,Infinity,1e30])expect(geometry.moveDragBounds({x:0,y:0,width:260,height:260},{x,y:10})).toBeNull();
 });
});

describe('central resize handle sensitivity',()=>{
 const start={x:100,y:200,width:400,height:400};
 it('changes the side by 10 pixels for a small diagonal drag in every corner',()=>{
  for(const [corner,x,y] of [['nw',-10,-10],['ne',10,-10],['sw',-10,10],['se',10,10]]){
   expect(geometry.resizeDragBounds(start,{x,y},corner)).toEqual({x:95,y:195,width:410,height:410});
  }
 });
 it('shrinks steadily, keeps the window centered, and bounds the size',()=>{
  expect(geometry.resizeDragBounds(start,{x:-40,y:-40},'se')).toEqual({x:120,y:220,width:360,height:360});
  expect(geometry.resizeDragBounds(start,{x:-1000,y:-1000},'se').width).toBe(80);
  expect(geometry.resizeDragBounds(start,{x:NaN,y:0},'se')).toBeNull();
 });
});

it('limits interaction to the center and rejects every outer corner',()=>{
 const bounds={x:100,y:200,width:800,height:800};
 expect(geometry.isInsideCenter(bounds,{x:500,y:600},.1)).toBe(true);
 for(const cursor of [{x:101,y:201},{x:899,y:201},{x:101,y:999},{x:899,y:999},{x:300,y:600}])expect(geometry.isInsideCenter(bounds,cursor,.1)).toBe(false);
});
