import {describe,it,expect} from 'vitest';
import {createHeadingFollower,shortestHeadingDelta} from '../src/compassHeading';

function rig(){
 let id=0;const callbacks=new Map<number,(time:number)=>void>(),painted:(number|null)[]=[];
 const follower=createHeadingFollower(v=>painted.push(v),f=>{callbacks.set(++id,f);return id;},n=>{callbacks.delete(n);});
 const step=(time:number)=>{const batch=[...callbacks.values()];callbacks.clear();batch.forEach(f=>f(time));};
 return {follower,painted,step,callbacks};
}
describe('heading display follows sensor input',()=>{
 it('uses the short arc in both directions across north',()=>{
  expect(shortestHeadingDelta(359,0)).toBe(1);expect(shortestHeadingDelta(0,359)).toBe(-1);
  const r=rig();r.follower.set(359);r.follower.set(0);r.step(1);
  expect(r.painted.at(-1)).toBeLessThan(-179);expect(r.painted.at(-1)).toBeGreaterThan(-180);
 });
 it('coalesces inputs, keeps the newest target and stops after settling',()=>{
  const r=rig();r.follower.set(0);for(let i=1;i<=50;i++)r.follower.set(i);
  expect(r.callbacks.size).toBe(1);
  for(let t=1;t<1200;t+=1000/120)r.step(t);
  expect(r.painted.at(-1)).toBeCloseTo(130,3);expect(r.callbacks.size).toBe(0);
 });
 it('keeps public angles bounded after repeated turns, without a long arc at north',()=>{
  const r=rig();r.follower.set(0);let time=0;
  for(let heading=15;heading<=1440;heading+=15){r.follower.set(heading%360);for(let frame=0;frame<10;frame++)r.step(time+=1000/60);}
  const angles=r.painted.filter((value):value is number=>value!==null);
  expect(angles.every(value=>value>=-180&&value<=180)).toBe(true);
  for(let i=1;i<angles.length;i++)expect(Math.abs(shortestHeadingDelta(angles[i-1],angles[i]))).toBeLessThan(16);
 });
 it('settles at the same rate on 60 and 120 Hz displays',()=>{
  const run=(hz:number)=>{const r=rig();r.follower.set(0);r.follower.set(90);r.step(0);for(let t=1000/hz;t<=100+.001;t+=1000/hz)r.step(t);return r.painted.at(-1) as number;};
  expect(Math.abs(run(60)-run(120))).toBeLessThan(2);
 });
 it('pauses for gestures/background, reduces motion, and cancels on disable/dispose',()=>{
  const r=rig();r.follower.set(0);r.follower.set(90);r.follower.pause(true);r.follower.set(180);
  expect(r.callbacks.size).toBe(0);expect(r.painted).toEqual([180]);
  r.follower.pause(false);r.step(1);expect(r.callbacks.size).toBe(1);
  r.follower.reduce(true);expect(r.callbacks.size).toBe(0);expect(r.painted.at(-1)).toBe(0);
  r.follower.set(359);r.step(2);expect(r.callbacks.size).toBe(0);
  r.follower.set(null);expect(r.painted.at(-1)).toBeNull();expect(r.callbacks.size).toBe(0);
  r.follower.set(50);r.follower.set(60);r.follower.dispose();expect(r.callbacks.size).toBe(0);
 });
});
