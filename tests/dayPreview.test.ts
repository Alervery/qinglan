import {it,expect} from 'vitest';
import {buildDayTimeline,buildTimelinePreview,chartWindowsForDay,dayRequestKey,type DayRequest} from '../src/dayTimeline/model';
import {projectDay} from '../src/dayTimeline/dayChart';
import {scoreRangePreview} from '../src/scoring/runtime';
import {buildAiDayFacts} from '../src/dayTimeline/ai';
import {timingWindow} from '../src/monthlyTiming/model';
import {SharedTasks} from '../src/sharedTask';

const place={id:'clock-test',name:'测试',zone:'America/New_York',longitude:-74,source:'fixture'};
const request:DayRequest={date:'2026-11-01',days:1,purpose:'wealth',variant:'general',actor:'client',system:'comprehensive-beta',qfdkPurpose:'财运',timeOptions:{scene:'question',solar:false,place,reference:'self'},dayPolicy:'00'};

it('omits only heavy rows from the preview, preserves logical days and full tie counts',()=>{
 const day=buildDayTimeline(request).days[0],summary=buildTimelinePreview(request).days[0];
 expect(day.end-day.start).toBe(25*3600000);
 expect(summary.windows).toEqual(day.windows.map(({chart,rows,...w})=>w));
 expect(summary.featuredIds).toEqual(day.featuredIds);
 const range=scoreRangePreview({...request,start:day.start,end:day.end});
 expect(range).toEqual({...day.report,directionCount:day.report.directions.length,directions:day.report.directions.slice(0,24)});
 expect(range.robustness.stableBest).toBeNull();
});
it('keeps all calendar hits, direction details and AI facts through the small day protocol',()=>{
 const full=chartWindowsForDay(request.date,request.timeOptions,request.dayPolicy);
 const actual=projectDay(full);
 expect(actual.windows.map(timingWindow)).toEqual(full.windows.map(timingWindow));
 for(const lifeReference of ['day','hour','manual'] as const){
  const display={lifeReference,lifeStem:'甲'};
  expect(buildAiDayFacts(actual,display)).toEqual(buildAiDayFacts(full,display));
 }
 expect(JSON.stringify(actual).length).toBeLessThan(JSON.stringify(full).length/8);
 expect(dayRequestKey({...request,timeOptions:{...request.timeOptions,place:{longitude:-74,...{zone:place.zone,id:place.id,source:place.source,name:place.name}}}})).toEqual(dayRequestKey(request));
});
it('shares in-flight requests and stops only when the last subscriber leaves',async()=>{
 const tasks=new SharedTasks<string>(1);
 const a=new AbortController(),b=new AbortController();
 let calls=0,aborts=0;
 const slow=(signal:AbortSignal)=>new Promise<string>((_,reject)=>{
  calls++;
  signal.addEventListener('abort',()=>{aborts++;reject(new Error('cancelled'));});
 });
 const first=tasks.run('x',slow,a.signal),second=tasks.run('x',slow,b.signal);
 await Promise.resolve();a.abort();
 await expect(first).rejects.toMatchObject({name:'AbortError'});expect(aborts).toBe(0);
 b.abort();await expect(second).rejects.toMatchObject({name:'AbortError'});
 expect(calls).toBe(1);expect(aborts).toBe(1);
 await expect(tasks.run('x',async()=>'new')).resolves.toBe('new');
 expect(tasks.get('x')).toBe('new');
});
