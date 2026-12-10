import type {Chart,Mode} from './domain';
export class RealtimeController {
 mode:Mode='live';chart:Chart|null=null;private task=0;private observed=0;private stopped=false;private pending=0;private retryAt=0;
 constructor(private engine:(ms:number)=>Chart|Promise<Chart>,private publish:(chart:Chart)=>void,private now:()=>number=Date.now,private onError?:(error:unknown)=>void){}
 async tick(force=false){
  if(this.mode!=='live'||this.stopped)return;
  const ms=this.now(),jumped=this.observed&&Math.abs(ms-this.observed)>65000;this.observed=ms;
  if(!force&&(this.pending||ms<this.retryAt||!jumped&&this.chart&&ms>=Date.parse(this.chart.inputTime)&&ms<Date.parse(this.chart.nextRelevantBoundary)))return;
  const id=this.pending=++this.task;
  try{const chart=await this.engine(ms);if(id!==this.task||this.mode!=='live'||this.stopped)return;this.retryAt=0;this.chart=chart;this.publish(chart);}
  catch(error){if(id===this.task&&!this.stopped){this.retryAt=this.now()+8000;if(this.onError)this.onError(error);else throw error;}}
  finally{if(this.pending===id)this.pending=0;}
 }
 setMode(mode:Mode){this.mode=mode;this.task++;if(mode==='live')void this.tick(true);}
 stop(){this.stopped=true;this.task++;}
}
