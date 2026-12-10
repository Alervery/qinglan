/** Display interpolation only. It never changes the measured magnetic heading. */
export function shortestHeadingDelta(from:number,to:number){return ((to-from+540)%360+360)%360-180;}
export function boundedDisplayBearing(value:number){const angle=((value+180)%360+360)%360-180;return angle===-180&&value>0?180:angle;}

export function createHeadingFollower(paint:(bearing:number|null)=>void,
 request:(tick:(time:number)=>void)=>number,cancel:(id:number)=>void,moving:(active:boolean)=>void=()=>{}){
 let current:number|null=null,target:number|null=null,frame:number|null=null,last=0,paused=false,reduced=false;
 const publish=(value:number|null)=>paint(value===null?null:boundedDisplayBearing(value));
 const stop=()=>{if(frame!==null)cancel(frame);frame=null;last=0;moving(false);};
 const tick=(time:number)=>{
  frame=null;
  if(paused||target===null||current===null)return;
  // Time based, so 60/90/120 Hz use the same settling time. Bound resume gaps.
  const dt=last?Math.max(0,Math.min(50,time-last)):1000/120;last=time;
  const delta=shortestHeadingDelta(current,target);
  current+=reduced?delta:delta*(1-Math.exp(-dt/45));
  if(Math.abs(shortestHeadingDelta(current,target))<.025){current+=shortestHeadingDelta(current,target);publish(current);last=0;moving(false);return;}
  publish(current);frame=request(tick);
 };
 const schedule=()=>{if(!paused&&target!==null&&frame===null){moving(true);frame=request(tick);}};
 return {
  set(heading:number|null){
   if(heading!==null&&!Number.isFinite(heading))return;
   if(heading===null){stop();current=null;target=null;publish(null);return;}
   const bearing=180-((heading%360+360)%360);target=bearing;
   if(current===null){current=bearing;if(!paused)publish(current);return;}
   if(frame===null&&Math.abs(shortestHeadingDelta(current,target))<.025)return;
   schedule();
  },
  pause(value:boolean){if(paused===value)return;paused=value;if(value)stop();else schedule();},
  reduce(value:boolean){reduced=value;if(value&&target!==null&&current!==null){stop();current+=shortestHeadingDelta(current,target);if(!paused)publish(current);}},
  dispose:stop,
 };
}
