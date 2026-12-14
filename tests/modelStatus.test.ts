import {it,expect,vi,afterEach} from 'vitest';

afterEach(()=>{vi.unstubAllGlobals();vi.restoreAllMocks();vi.resetModules();});
it('shares short-lived model settings and releases the old request after a save',async()=>{
 const client=await import('../src/ai/client');
 const store=new Map<string,string>();
 vi.stubGlobal('localStorage',{getItem:(key:string)=>store.get(key)??null,setItem:(key:string,value:string)=>store.set(key,value)});
 const settings={model:'recent',baseUrl:'',protocol:'chat',provider:'custom',hasKey:true} as const;
 let finish!:(response:Response)=>void;
 const old=new Promise<Response>(resolve=>{finish=resolve;});
 const request=vi.fn()
  .mockReturnValueOnce(old)
  .mockResolvedValueOnce(Response.json(settings))
  .mockResolvedValueOnce(Response.json({settings,ready:true,model:'recent'}));
 vi.stubGlobal('fetch',request);
 const first=client.getAiModelStatus();
 expect(client.getAiModelStatus()).toBe(first);
 await client.saveAiSettings(settings);
 finish(Response.json({settings:{...settings,model:'old'},ready:true,model:'old'}));
 expect((await first).model).toBe('recent');
 expect((await client.getAiModelConfig()).model).toBe('recent');
 expect(request).toHaveBeenCalledTimes(3);
 expect(JSON.parse(store.get('qinglan.ai.settings.v1')!).model).toBe('recent');
});
it('keeps settings usable when browser storage is full',async()=>{
 vi.stubGlobal('localStorage',{getItem:()=>null,setItem:()=>{throw Error('full');}});
 const {rememberAiSettings,loadAiSettings}=await import('../src/ai/storage');
 rememberAiSettings({provider:'custom',protocol:'responses',model:'example',baseUrl:''});
 expect(loadAiSettings().model).toBe('example');
});
