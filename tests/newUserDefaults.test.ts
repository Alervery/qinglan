import {afterEach,describe,expect,it,vi} from 'vitest';
import template from '../data/new-user-mobile-defaults.json';
import {applyNewUserDefaults,newUserDefaultsKey} from '../src/newUserDefaults';
import {emptyPersonProfile,readPersonProfile,readTimeSettings,resolveTimeInput} from '../src/timeSettingsStore';
import {computeChart} from '../src/engine';
import {birthReference} from '../src/birthReference';

function memoryStorage(entries:[string,string][]=[]){
 const values=new Map(entries);
 return {get length(){return values.size;},key:(index:number)=>[...values.keys()][index]??null,getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value);},values};
}
afterEach(()=>vi.unstubAllGlobals());
describe('新用户手机默认模板',()=>{
 it('空安装不用填写个人资料即可按北京、北京时间出盘',()=>{
  const storage=memoryStorage();vi.stubGlobal('localStorage',storage);
  expect(applyNewUserDefaults(storage)).toBe('applied');
  const profile=readPersonProfile(),settings=readTimeSettings(),instant=Date.parse('2026-11-03T15:30:00+08:00');
  expect(profile).toEqual(emptyPersonProfile);expect(birthReference(profile,settings.birthSolar,settings.birthDayPolicy).status).toBe('incomplete');
  expect(settings.questionPlace?.name).toBe('北京市');expect(settings.questionPlace?.zone).toBe('Asia/Shanghai');
  expect(settings.questionSolar).toBe(false);expect(settings.birthSolar).toBe(false);
  const input=resolveTimeInput(instant,settings,profile),chart=computeChart(input.ms,'23',instant,undefined,input.options);
  expect(chart.pillars).toEqual(computeChart(instant).pillars);expect(chart.timeBasis?.correctionMinutes).toBe(0);
  expect(storage.getItem(newUserDefaultsKey)).toBe(template.version);
 });
 it('首次默认光效和动效全部开启，不复制命主、API、旧盘或聊天',()=>{
  const storage=memoryStorage();applyNewUserDefaults(storage);
  for(const key of ['qinglan-canvas-motion','qinglan-purpose-gold-v1','qinglan-purpose-gold-motion-v1','qinglan-great-fortune-direction-v1'])expect(storage.getItem(key)).toBe('true');
  expect(JSON.parse(storage.getItem('qinglan-mechanical-lights-v1')!)).toMatchObject({enabled:true,avoid:true});
  expect(JSON.parse(storage.getItem('qinglan-ai-lights-v1')!)).toMatchObject({blue:true,red:true,gold:true,directions:true,motion:true});
  for(const key of storage.values.keys())expect(key).not.toMatch(/profile|history|conversation|report|api|model.config|migration-backup|map-state/);
  for(const value of storage.values.values())expect(value).not.toContain('chartSnapshot');
 });
 it('更新或重开不改已有偏好、个人资料、API或手动关闭的光效',()=>{
  const prior:[string,string][]=[['qinglan-person-profile','private profile'],['qinglan.ai.conversation.v1','private chat'],['qinglan-canvas-motion','false'],['qinglan-purpose-gold-v1','false']];
  const storage=memoryStorage(prior);expect(applyNewUserDefaults(storage)).toBe('existing');expect([...storage.values]).toEqual(prior);
  const fresh=memoryStorage();applyNewUserDefaults(fresh);fresh.setItem('qinglan-canvas-motion','false');
  const saved=[...fresh.values];expect(applyNewUserDefaults(fresh)).toBe('existing');expect([...fresh.values]).toEqual(saved);
 });
 it('保留用户显式留空的地点和已选太阳时，不把北京写成出生地',()=>{
  const storage=memoryStorage([['qinglan-time-settings-v1',JSON.stringify({scene:'question',questionSolar:true,birthSolar:true,birthDayPolicy:'00',questionPlace:null,placeOrigin:null,reference:'event'})]]);
  vi.stubGlobal('localStorage',storage);applyNewUserDefaults(storage);
  expect(readTimeSettings()).toMatchObject({questionSolar:true,birthSolar:true,birthDayPolicy:'00',questionPlace:null,reference:'event'});
  expect(readPersonProfile().birthPlace).toBeNull();
 });
});
