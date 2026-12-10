import type {NotebookEntry} from './model';
import {notebookPurposes,notebookPurposeItems} from './model';
import type {DayRequest} from '../dayTimeline/model';
import {addCivilDays,buildDayTimeline} from '../dayTimeline/model';
import {palaceVerdict} from '../scoring/verdict';
import {zoneWall,type TimeOptions} from '../timeBasis';
import type {ActionRole} from '../scoring/chartFacts';
import type {ScoringSystem,QfdkPurpose} from '../scoring/systemPreference';
import type {PurposeId,PurposeVariant} from '../scoring/purposes.mjs';

export type NotebookAlert={id:string;at:number;end:number;title:string;body:string};
export type NotebookAlertRequest={notes:NotebookEntry[];now:number;timeOptions:TimeOptions;dayPolicy:'23'|'00';actor:ActionRole;system:ScoringSystem;qfdkPurpose:QfdkPurpose};
export function notebookAlertWindows(request:NotebookAlertRequest):NotebookAlert[]{
 const active=request.notes.filter(note=>!note.done&&note.remind&&notebookPurposes(note).length&&note.text.trim());
 if(!active.length||request.timeOptions.scene!=='question'||!request.timeOptions.place)return [];
 const date=zoneWall(request.now,request.timeOptions.place.zone).slice(0,10),byPurpose=new Map<string,ReturnType<typeof buildDayTimeline>>(),alerts=new Map<string,NotebookAlert>();
 for(const note of active)for(const purpose of notebookPurposes(note)){
  const key=purpose.purpose+':'+purpose.variant;let data=byPurpose.get(key);
  if(!data){const dayRequest:DayRequest={date,days:3,timeOptions:request.timeOptions,dayPolicy:request.dayPolicy,purpose:purpose.purpose as PurposeId,variant:purpose.variant as PurposeVariant,actor:request.actor,system:request.system,qfdkPurpose:request.qfdkPurpose};data=buildDayTimeline(dayRequest);byPurpose.set(key,data);}
  const label=notebookPurposeItems.find(item=>item.key===key)?.label||purpose.purpose;
  for(const day of data.days)for(const window of day.windows){
   if(window.end<=request.now||!window.featured||!window.bestPalaces.length)continue;
   const row=window.rows.find(row=>window.bestPalaces.includes(row.palaceId));
   if(!row||palaceVerdict(row.calculation,request.actor).tone!=='good')continue;
   const alertId=note.id+'|'+window.start,existing=alerts.get(alertId),item=label+' · '+window.grade;
   if(existing){if(!existing.body.includes(item))existing.body+='；'+item;continue;}
   alerts.set(alertId,{id:alertId,at:window.start,end:window.end,title:'吉时到了：'+note.text.trim().split(/\r?\n/)[0].slice(0,24),body:window.clockLabel+' · '+item+'。可以适当安排。'});
  }
 }
 return [...alerts.values()].sort((a,b)=>a.at-b.at).slice(0,96);
}
