import {projectGuidanceMarker,type UprightTarget} from './model';
export interface UprightVisualMarker extends UprightTarget {markerCount:number;markerLabels:readonly string[];}
export type WingTone='danger'|'gold'|'blue';
export interface UprightWingSummary {key:string;side:'left'|'right';tone:WingTone;label:string;count:number;labels:string[];top:number;}
export interface UprightMarkerPlacement {id:string;x:number;y:number;opacity:number;behind:boolean;turn:string;visible:boolean;}
const priority={danger:0,best:1,focus:2,favorable:3};
const tone=(kind:UprightTarget['kind']):WingTone=>kind==='danger'?'danger':kind==='favorable'?'blue':'gold';
/** Layout only. Every original target still participates in the separate sector gate. */
export function layoutUprightMarkers(heading:number,targets:readonly UprightVisualMarker[],viewportWidth:number){
 const placements:UprightMarkerPlacement[]=[],wings=new Map<string,UprightWingSummary>(),lanes:[number,number][][]=[[],[]];
 // Match the wing's border-box width in CSS, with a small gap before front labels.
 const viewport=Math.max(240,viewportWidth),wingGutter=1+(Math.min(80,viewport*.25)+6)/viewport*100;
 const addWing=(target:UprightVisualMarker,delta:number)=>{const side=delta<0?'left':'right',type=tone(target.kind),key=side+'-'+target.id;let group=wings.get(key);if(!group){group={key,side,tone:type,label:target.label,count:0,labels:[],top:0};wings.set(key,group);}group.count+=target.markerCount;group.labels=[...new Set([...group.labels,...target.markerLabels])];};
 const sorted=[...targets].sort((a,b)=>priority[a.kind]-priority[b.kind]||Math.abs(projectGuidanceMarker(heading,a.heading).delta)-Math.abs(projectGuidanceMarker(heading,b.heading).delta)||a.id.localeCompare(b.id));
 for(const target of sorted){
  const p=projectGuidanceMarker(heading,target.heading);let lane=-1;
  if(Math.abs(p.delta)<=65){const width=Math.min(110,Math.max(34,target.label.length*10))/viewport*100,left=p.x-width/2,right=p.x+width/2;if(left>=wingGutter&&right<=100-wingGutter){lane=lanes.findIndex(row=>row.every(([a,b])=>right+2<a||left-2>b));if(lane>=0)lanes[lane].push([left,right]);}}
  if(lane<0){addWing(target,p.delta);placements.push({id:target.id,x:p.x,y:p.y,opacity:p.opacity,behind:p.behind,turn:p.turn,visible:false});}
  else placements.push({id:target.id,x:p.x,y:lane===0?25:52,opacity:p.opacity,behind:false,turn:p.turn,visible:true});
 }
 const summaries=[...wings.values()];for(const side of ['left','right'])summaries.filter(item=>item.side===side).sort((a,b)=>({danger:0,gold:1,blue:2}[a.tone]-{danger:0,gold:1,blue:2}[b.tone])).forEach((item,index)=>item.top=8+index*25);
 return {placements,summaries};
}
