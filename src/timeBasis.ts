const wallFormatters=new Map<string,Intl.DateTimeFormat>();
function wallFormatter(zone:string){
 const cached=wallFormatters.get(zone);if(cached)return cached;
 const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
 if(wallFormatters.size>=64)wallFormatters.delete(wallFormatters.keys().next().value!);
 wallFormatters.set(zone,formatter);
 return formatter;
}
// NOAA General Solar Position Calculations, fractional-year approximation (minutes).
// https://gml.noaa.gov/grad/solcalc/solareqns.PDF
export interface Place {id:string;name:string;longitude:number;zone:string;source:string;latitude?:number;adminPath?:string[];coordinateNote?:string;regionVersion?:string}
export interface TimeOptions {solar:boolean;place:Place|null;scene:'question'|'birth';reference:'self'|'reader'|'event';}
export interface TimeEvidence extends TimeOptions {version:'noaa-fractional-v1';originalTime:string;effectiveWall:string;longitudeMinutes:number;equationMinutes:number;correctionMinutes:number;localWall:string;utcOffsetMinutes:number;}
export const cities:Place[]=[
 {id:'1815286',name:'成都',longitude:104.06667,zone:'Asia/Shanghai',source:'https://www.geonames.org/1815286/chengdu.html'},
 {id:'1796236',name:'上海',longitude:121.45806,zone:'Asia/Shanghai',source:'https://www.geonames.org/1796236/shanghai.html'},
 {id:'1808926',name:'杭州',longitude:120.16142,zone:'Asia/Shanghai',source:'https://www.geonames.org/1808926/hangzhou.html'},
];
export function validPlace(p:unknown):p is Place {const v=p as Place;try{return !!v&&typeof v.source==='string'&&v.source.length<=2048&&typeof v.id==='string'&&v.id.length<=250&&typeof v.name==='string'&&!!v.name.trim()&&v.name.length<=80&&typeof v.longitude==='number'&&Number.isFinite(v.longitude)&&Math.abs(v.longitude)<=180&&(v.latitude===undefined||typeof v.latitude==='number'&&Number.isFinite(v.latitude)&&Math.abs(v.latitude)<=90)&&(v.coordinateNote===undefined||typeof v.coordinateNote==='string'&&v.coordinateNote.length<=250)&&(v.regionVersion===undefined||typeof v.regionVersion==='string')&&(v.adminPath===undefined||Array.isArray(v.adminPath)&&v.adminPath.every(x=>typeof x==='string'))&&typeof v.zone==='string'&&!!wallFormatter(v.zone);}catch{return false;}}
export function namedPlace(name:string){return cities.find(p=>name.trim()===p.name||name.trim()===p.name+'市')||null;}
export function equationOfTime(ms:number){const d=new Date(ms),year=d.getUTCFullYear(),days=(Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/86400000,day=(ms-Date.UTC(year,0,1))/86400000;const g=2*Math.PI/days*(day-.5);return 229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));}
export function zoneWall(ms:number,zone:string){const parts=wallFormatter(zone).formatToParts(ms);const get=(k:string)=>parts.find(p=>p.type===k)!.value;return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}:${get('second')}`;}
// Resolve historical IANA offsets; reject nonexistent clocks and require a choice for folds.
export function localInstant(wall:string,zone:string,fold:'reject'|'earlier'|'later'='reject'){
 if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d)?$/.test(wall))throw new Error('请补全出生日期与时分');
 const target=wall.length===16?wall+':00':wall,naive=Date.parse(target+'Z');if(!Number.isFinite(naive)||new Date(naive).toISOString().slice(0,19)!==target)throw new Error('出生日期或时分无效');
 const offsets=new Set<number>();for(const h of [-48,-24,0,24,48]){const t=naive+h*3600000;offsets.add(Date.parse(zoneWall(t,zone)+'Z')-t);}
 const hits=[...offsets].map(o=>naive-o).filter(t=>zoneWall(t,zone)===target).sort((a,b)=>a-b);
 if(!hits.length)throw new Error('出生钟表时间落在夏令时跳过区间，请核对原始记录');
 if(hits.length>1&&fold==='reject')throw new Error('出生钟表时间重复出现，请选择夏令时回拨前或回拨后');
 return hits[fold==='later'?hits.length-1:0];
}
export function timeEvidence(ms:number,options:TimeOptions):TimeEvidence{
 const p=validPlace(options.place)?options.place:null;
 if(options.solar&&!p)throw new Error('真太阳时已勾选，请先确认本次起局地点');
 const local=zoneWall(ms,p?.zone||'Asia/Shanghai'),offset=(Date.parse(local+'Z')-Math.floor(ms/1000)*1000)/60000;
 const eq=options.solar?equationOfTime(ms):0,longitude=options.solar?p!.longitude*4-offset:0;
 const effective=options.solar?ms+(p!.longitude*4+eq-480)*60000:ms;
 return {...options,place:p,version:'noaa-fractional-v1',originalTime:new Date(ms).toISOString(),effectiveWall:new Date(effective+28800000).toISOString().slice(0,19),localWall:local,utcOffsetMinutes:offset,longitudeMinutes:longitude,equationMinutes:eq,correctionMinutes:longitude+eq};
}
export function effectiveEpoch(ms:number,options:TimeOptions){return options.solar?ms+(options.place!.longitude*4+equationOfTime(ms)-480)*60000:ms;}
export function solarBoundary(targetEffective:number,near:number,options:TimeOptions){let lo=near-3*86400000,hi=near+3*86400000;for(let i=0;i<48;i++){const mid=(lo+hi)/2;if(effectiveEpoch(mid,options)<targetEffective)lo=mid;else hi=mid;}return Math.ceil(hi);}
export function basisOptions(e?:TimeEvidence):TimeOptions|undefined{return e?{solar:e.solar,place:e.place,scene:e.scene,reference:e.reference}:undefined;}
export function basisLabel(e?:TimeEvidence){return !e?'北京时间 · 旧盘口径':`${e.scene==='birth'?'出生盘':'问事盘'} · ${e.solar?'真太阳时':'北京时间'}${e.place?' · '+e.place.name:''}`;}
