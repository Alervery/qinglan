export interface UprightPose {heading:number|null;tilt:number|null;valid?:boolean;}
export type UprightTargetKind='best'|'focus'|'favorable'|'danger';
export type UprightTone='none'|'gold'|'blue'|'danger';
export interface UprightTarget {id:string;palaceId:number;heading:number;label:string;kind:UprightTargetKind;halfWidth?:number;kinds?:readonly UprightTargetKind[];names?:readonly string[];}
export interface UprightFeedbackPreference {sound:boolean;haptic:boolean;}
export interface UprightFeedbackState extends UprightFeedbackPreference {tone:UprightTone;targetId?:string;}
export const uprightThresholds={enter:60,exit:23,dwellMs:250,exitDwellMs:850,alignEnter:22.5,alignExit:25.5,alignDwellMs:0,sectorExitHysteresis:3,cooldownMs:1500} as const;
export const compassPalaces=[1,8,3,4,9,2,7,6] as const;
export const compassDirections=['北','东北','东','东南','南','西南','西','西北'] as const;
export function normalizeHeading(value:number){return ((value%360)+360)%360;}
export function headingDifference(from:number,to:number){return normalizeHeading(to-from+180)-180;}
export function validPose(pose:UprightPose){return pose.valid!==false&&pose.heading!==null&&Number.isFinite(pose.heading)&&pose.tilt!==null&&Number.isFinite(pose.tilt)&&pose.tilt>=0&&pose.tilt<=90;}
export function facingPalace(heading:number,previous?:number){
 const prior=previous===undefined?-1:compassPalaces.indexOf(previous as typeof compassPalaces[number]);
 if(prior>=0&&Math.abs(headingDifference(prior*45,heading))<=25.5)return previous!;
 return compassPalaces[Math.round(normalizeHeading(heading)/45)%8];
}
export function directionName(heading:number){return compassDirections[Math.round(normalizeHeading(heading)/45)%8];}
const priority:Record<UprightTargetKind,number>={danger:0,best:1,focus:2,favorable:3};
export function activeSectorTarget(heading:number,targets:readonly UprightTarget[],aligned:readonly string[]){return targets.filter(target=>aligned.includes(target.id)).sort((a,b)=>priority[a.kind]-priority[b.kind]||Math.abs(headingDifference(heading,a.heading))-Math.abs(headingDifference(heading,b.heading))||a.id.localeCompare(b.id))[0];}
export function readingPalaceForHeading(heading:number,previous:number,targets:readonly UprightTarget[],aligned:readonly string[]){return activeSectorTarget(heading,targets,aligned)?.palaceId??facingPalace(heading,previous);}
export function feedbackStateForTargets(heading:number|null,targets:readonly UprightTarget[],aligned:readonly string[],preference:UprightFeedbackPreference):UprightFeedbackState{
 if(heading===null||!Number.isFinite(heading))return {tone:'none',...preference};
 const target=activeSectorTarget(heading,targets,aligned);if(!target)return {tone:'none',...preference};
 return {tone:target.kind==='danger'?'danger':target.kind==='favorable'?'blue':'gold',targetId:target.id,...preference};
}

export interface UprightModeState {active:boolean;pending:boolean|null;since:number;holdFlat:boolean;}
/** Confirm each center once per sector visit, independently from the entry chime. */
export function createCenterFeedbackGate(){
 const confirmed=new Set<string>();
 return {reset(){confirmed.clear();},update(heading:number,targets:readonly UprightTarget[],aligned:readonly string[],preference:UprightFeedbackPreference){
  for(const id of confirmed)if(!aligned.includes(id))confirmed.delete(id);
  const target=activeSectorTarget(heading,targets,aligned),state=feedbackStateForTargets(heading,targets,aligned,preference);
  if(target&&Math.abs(headingDifference(heading,target.heading))<=3)confirmed.add(target.id);
  return target&&confirmed.has(target.id)?{...state,targetId:target.id+'|center'}:state;
 }};
}
export function initialUprightMode():UprightModeState{return {active:false,pending:null,since:0,holdFlat:false};}
/** The two thresholds and dwell time prevent an almost-upright hand from flashing modes. */
export function advanceUprightMode(state:UprightModeState,pose:UprightPose,now:number,enabled=true):UprightModeState{
 const tiltValid=pose.tilt!==null&&Number.isFinite(pose.tilt)&&pose.tilt>=0&&pose.tilt<=90,tilt=pose.tilt??90;
 if(state.holdFlat&&tiltValid&&tilt<=uprightThresholds.exit)state=initialUprightMode();
 if(!enabled)return {...initialUprightMode(),holdFlat:state.holdFlat};
 if(state.holdFlat)return {...state,active:false,pending:null};
 // A short loss of magnetic accuracy cannot determine that a held-up phone was
 // put down. Keep the dark view; the caller separately suspends guidance.
 const desired=state.active?!(tiltValid&&tilt<=uprightThresholds.exit):validPose(pose)&&tilt>=uprightThresholds.enter;
 if(desired===state.active)return {...state,pending:null};
 if(state.pending!==desired)return {...state,pending:desired,since:now};
 if(now-state.since<(desired?uprightThresholds.dwellMs:uprightThresholds.exitDwellMs))return state;
 return {...state,active:desired,pending:null};
}
export function holdFlatMode():UprightModeState{return {...initialUprightMode(),holdFlat:true};}
export function normalizeTargets(targets:readonly UprightTarget[]):UprightTarget[]{
 const ids=new Set<string>();
 return targets.filter(target=>target.id&&!ids.has(target.id)&&compassPalaces.includes(target.palaceId as typeof compassPalaces[number])&&Number.isFinite(target.heading)&&Object.hasOwn(priority,target.kind)&&(target.halfWidth===undefined||Number.isFinite(target.halfWidth)&&target.halfWidth>0&&target.halfWidth<=45)&&(ids.add(target.id),true)).map(target=>({...target,heading:normalizeHeading(target.heading)}));
}
export function projectGuideTarget(heading:number,targetHeading:number){
 const delta=headingDifference(heading,targetHeading),radians=delta*Math.PI/180,front=(Math.cos(radians)+1)/2;
 return {delta,x:50+43*Math.sin(radians),y:25+55*(1-front),opacity:.08+.92*front*front,behind:Math.abs(delta)>90,turn:Math.abs(delta)<=uprightThresholds.alignEnter?'ahead':delta<0?'left':'right'};
}
/** Quest markers stay on a side when the destination is behind the user. */
export function projectGuidanceMarker(heading:number,targetHeading:number){
 const result=projectGuideTarget(heading,targetHeading);if(!result.behind)return result;
 return {...result,x:result.delta<0?7:93,y:52.5,opacity:.31+.14*(Math.abs(result.delta)-90)/90};
}

/** Only entry after a real departure can ring again. A tiny heading wobble cannot re-arm it. */
export function createAlignmentGate(){
 const states=new Map<string,{target:UprightTarget;locked:boolean}>();let lastFeedback=-Infinity;
 return {
  reset(){states.clear();},
  update(heading:number,targets:readonly UprightTarget[],now:number,active=true){
   if(!active||!Number.isFinite(heading)){const left=[...states.values()].filter(value=>value.locked).map(value=>value.target);states.clear();return {aligned:[] as string[],justAligned:[] as UprightTarget[],entered:[] as UprightTarget[],left,pending:false};}
   const left:UprightTarget[]=[],present=new Set(targets.map(target=>target.id));for(const [id,state] of states)if(!present.has(id)){if(state.locked)left.push(state.target);states.delete(id);}
   const aligned:string[]=[],entered:UprightTarget[]=[];
   for(const target of targets){
    let state=states.get(target.id);if(!state){state={target,locked:false};states.set(target.id,state);}state.target=target;
    const distance=Math.abs(headingDifference(heading,target.heading)),width=target.halfWidth??uprightThresholds.alignEnter;
    if(state.locked&&distance>width+uprightThresholds.sectorExitHysteresis){state.locked=false;left.push(target);}
    else if(!state.locked&&distance<=width+1e-8){state.locked=true;entered.push(target);}
    if(state.locked)aligned.push(target.id);
   }
   entered.sort((a,b)=>priority[a.kind]-priority[b.kind]||Math.abs(headingDifference(heading,a.heading))-Math.abs(headingDifference(heading,b.heading)));
   const justAligned=entered.length&&(entered[0].kind==='danger'||now-lastFeedback>=uprightThresholds.cooldownMs)?[entered[0]]:[];
   if(justAligned.length)lastFeedback=now;
   return {aligned,justAligned,entered,left,pending:false};
  }
 };
}

/** Focus uses screen-edge light; only actual recommendations light the card gold. */
export function uprightReadingPresentation(direction:string,targets:readonly UprightTarget[],ready:boolean){
 const kinds=targets.flatMap(target=>target.kinds||[target.kind]);
 const tone:UprightTone=!ready?'none':kinds.includes('danger')?'danger':kinds.includes('best')?'gold':'none';
 const focusEdges=ready&&kinds.includes('focus');
 const message=!ready?'方向正在稳定，暂看上一方位':kinds.includes('danger')?'已进入'+direction+'，本方向有明显不利':kinds.includes('best')?'已进入'+direction+'推荐区间':kinds.includes('focus')?direction+' · 含本次分析重点':kinds.includes('favorable')?direction+' · 含有具体吉项':direction+' · 当前方位';
 return {tone,message,focusEdges};
}
