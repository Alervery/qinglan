export interface MapCoordinate {latitude:number;longitude:number;coordinateSystem:'WGS84'|'GCJ02';}
export interface MapCandidate extends MapCoordinate {id:string;name:string;source:string;}
export interface MapState {pivot?:MapCoordinate&{name?:string};candidates:MapCandidate[];bearing?:number;source?:'ai'|'local';coordinateSystem?:'GCJ02';open?:boolean;refreshRequested?:boolean;}
const rad=(n:number)=>n*Math.PI/180;
export const normalizeDegrees=(n:number)=>(n%360+360)%360;
export function relativeMapPosition(origin:MapCoordinate,target:MapCoordinate){
 if(origin.coordinateSystem!==target.coordinateSystem)throw new Error('比较地点须使用同一坐标系');
 if(![origin.latitude,origin.longitude,target.latitude,target.longitude].every(Number.isFinite))throw new Error('地点坐标不完整');
 const lat1=rad(origin.latitude),lat2=rad(target.latitude),dl=rad(target.longitude-origin.longitude),dp=lat2-lat1;
 const a=Math.sin(dp/2)**2+Math.cos(lat1)*Math.cos(lat2)*Math.sin(dl/2)**2;
 const distance=6371008.8*2*Math.atan2(Math.sqrt(a),Math.sqrt(Math.max(0,1-a)));
 const bearing=distance<.01?null:normalizeDegrees(Math.atan2(Math.sin(dl)*Math.cos(lat2),Math.cos(lat1)*Math.sin(lat2)-Math.sin(lat1)*Math.cos(lat2)*Math.cos(dl))*180/Math.PI);
 return {distance,bearing,direction:bearing===null?'同一位置':['北','东北','东','东南','南','西南','西','西北'][Math.round(bearing/45)%8]};
}
/** Snapshot is south-up by default; the map itself uses clockwise bearing from true north. */
export const mapOverlayRotation=(cameraBearing:number,northOffsetDeg=180)=>normalizeDegrees(northOffsetDeg-cameraBearing);
export function readMapState(storage:Pick<Storage,'getItem'>=localStorage):MapState{
 try{const value=JSON.parse(storage.getItem('qinglan-map-state-v1')||'{}');const valid=(p:MapCoordinate)=>p&&Number.isFinite(p.latitude)&&Math.abs(p.latitude)<=90&&Number.isFinite(p.longitude)&&Math.abs(p.longitude)<=180&&['WGS84','GCJ02'].includes(p.coordinateSystem);return {pivot:valid(value.pivot)?value.pivot:undefined,candidates:Array.isArray(value.candidates)?value.candidates.filter((p:MapCandidate)=>valid(p)&&typeof p.id==='string'&&typeof p.name==='string').slice(0,20):[]};}catch{return {candidates:[]};}
}
