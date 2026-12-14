import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {IDBFactory,IDBKeyRange} from 'fake-indexeddb';

const raw=new Map<string,string>();
beforeEach(()=>{
 vi.resetModules();raw.clear();
 vi.stubGlobal('indexedDB',new IDBFactory());vi.stubGlobal('IDBKeyRange',IDBKeyRange);
 vi.stubGlobal('localStorage',{getItem:(key:string)=>raw.get(key)??null,setItem:()=>{throw Error('quota');}});
});
afterEach(()=>{vi.unstubAllGlobals();});

it('rolls back the original and new rows together and retries an interrupted migration',async()=>{
 const {commitRecords,readRecords,migrateRecords}=await import('../src/recordStore');
 raw.set('orig','["old"]');
 await expect(commitRecords(['notebook','migration'],tx=>{
  tx.objectStore('notebook').put({id:1},1);
  tx.objectStore('migration').put(true,'migrated:orig');
  tx.abort();
 })).rejects.toThrow();
 await Promise.all([1,2].map(()=>migrateRecords('notebook','orig',(s,value)=>s.add(value,1))));
 expect(await readRecords('notebook',s=>s.getAll())).toEqual([['old']]);
 expect(await readRecords('migration',s=>s.get('original:orig'))).toBe('["old"]');
});

it('keeps daily progress across concurrent updates and never rewrites other days for a checkpoint',async()=>{
 const {readTimingRecord,saveTimingRecord}=await import('../src/monthlyTiming/reports');
 const old={days:{'2026-12-01':{status:'complete',doorsByWindow:{first:{3:'开门'}}}}};
 raw.set('qinglan.calendar.reports.v1',JSON.stringify([null,['key',old],['bad',{days:false}]]));
 const before=await readTimingRecord('key');
 expect(before).toEqual(old);
 await Promise.all(['2026-12-02','2026-12-03'].map(date=>saveTimingRecord('key',{days:{...before.days,[date]:{status:'complete'}}},before)));
 vi.resetModules();
 const after=await (await import('../src/monthlyTiming/reports')).readTimingRecord('key');
 expect(Object.keys(after.days)).toHaveLength(3);
 expect(after.days['2026-12-01'].doorsByWindow?.first[3]).toBe('开门');
});

it('bounds derived reports separately from the active conversation',async()=>{
 const storage=await import('../src/ai/storage');
 const {readRecords}=await import('../src/recordStore');
 raw.set('qinglan.ai.conversation.v1',JSON.stringify({messages:[{role:'user',content:'保留我'}],report:null}));
 await storage.prepareAiRecords();
 const report={version:'qinglan-ai-v1',status:'complete',chartFingerprint:'chart'} as import('../src/ai/types').AiReport;
 for(let i=0;i<42;i++)await storage.rememberAiReport(report,'测试',String(i),'context');
 expect(await readRecords('reports',s=>s.count())).toBe(41);
 vi.resetModules();
 const next=await import('../src/ai/storage');await next.prepareAiRecords();
 expect(next.loadAiConversation().messages[0].content).toBe('保留我');
 expect(next.cachedAiReport('chart','测试','1','context')).toBeNull();
 expect(next.cachedAiReport('chart','测试','2','context')).toEqual(report);
});
