import {rules} from './knowledge';
import type {ChartPalace} from './domain';
import {dayWonderQuietGuidance,patternReadings} from './patternReadings';
const sameStemNames=new Map(patternReadings.filter(entry=>entry.top&&entry.top===entry.bottom&&entry.pair).map(entry=>[entry.pair!,entry.name]));
export function stemAddition(p:Partial<ChartPalace>){
 if(p.id===5||!p.heaven||!p.earth)return null;
 const sameStemName=sameStemNames.get(p.heaven+p.earth);
 const patterns=[...new Set([...(sameStemName?[sameStemName]:[]),...(rules.filter(r=>r.status==='verified'&&r.kind==='pair'&&r.top===p.heaven&&r.bottom===p.earth).map(r=>r.name)),...(p.results||[]).filter(r=>r.status==='matched'&&r.ruleId.startsWith('role:')).map(r=>r.name)])];
 const pattern=sameStemName||(p.heaven==='庚'&&p.earth==='丙'?'白入荧':p.heaven==='丙'&&p.earth==='庚'?'荧入白':'');
 const guidance=p.heaven==='乙'&&p.earth==='乙'?dayWonderQuietGuidance:'';
 return {patterns,pairLabel:`天${p.heaven}↓地${p.earth}`,palaceId:p.id,top:p.heaven,bottom:p.earth,pattern,guidance,label:`天${p.heaven}↓地${p.earth}${pattern?'·'+pattern:''}`};
}

export function gengAddition(p:Partial<ChartPalace>){return p.heaven==='庚'||p.earth==='庚'?stemAddition(p):null;}
