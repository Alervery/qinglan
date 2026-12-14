import {traditionalClass} from './traditionalClasses';
import type {Chart} from './domain';
import {threeDeception} from './threeDeceptions';
import {tombTable} from './threeWondersTomb';
import {mdEventGroups,evaluateMDGroup} from './mdEventRules';
import {threeWondersDeShi} from './threeWondersDeShi';
import {fiveFake} from './fiveFakes';
import {eventRoleJudgment} from './eventRoleReading';
import type {ActionRole} from './scoring/chartFacts';
import {assessMDEvent} from './mdEventAssessment';
export type AuspiceKind='good'|'bad';
// These are the project's existing support/restriction observations, not a
// palace score. In particular, the height of a gui net is NOT a badness scale.
const support=new Set(['天遁','地遁','人遁','真诈','休诈','重诈','玉女守门']);
const restriction=new Set(['白入荧','荧入白','螣蛇夭矫','朱雀投江','青龙逃走','白虎猖狂','大格','刑格','上格','门迫','宫制门','星反吟','门反吟']);
export function eventAuspice(name:string,chart:Chart,palace:number):AuspiceKind|null{
 const hit=chart.results.find(r=>r.name===name&&r.palaceId===palace&&r.status==='matched');
 if(!hit)return null;
 const assessed=Array.isArray(chart.palaces)?assessMDEvent(hit,chart):undefined;
 if(assessed?.kind)return assessed.kind==='neutral'?null:assessed.kind;
 if(support.has(name))return 'good';
 if(restriction.has(name))return 'bad';
 const p=chart.palaces?.find(p=>p.id===palace);if(!p||p.id===5)return null;
 // Book A places five fakes and the nine escapes in 吉格部 (pp113–124).
 // Book B lists the nine escapes and 得使 under 吉格 (pp30–31).
 // Validate the recorded author predicate; a similar name is insufficient.
 if(hit.ruleId==='pending:三奇得使'&&threeWondersDeShi(p).status==='matched')return 'good';
 if(['天假','地假','人假','神假','鬼假'].includes(name)&&hit.ruleId==='rule:'+name&&fiveFake(name,p,chart.chiefStar).status==='matched')return 'good';
 const md=mdEventGroups.find(g=>g.id===hit.ruleId);
 if(md&&(md.id.startsWith('yu-nine:')||md.id.startsWith('fei-nine:')||md.id.startsWith('faqiao-nine:')||['notes-xun:青龙返首','notes-xun:飞鸟跌穴'].includes(md.id))){
  const context={xun:chart.xun,xunStem:chart.xunStem,pillars:chart.pillars,earthXunPalace:chart.palaces.find(p=>p.earth===chart.xunStem)?.id};
  if(evaluateMDGroup(md,p,context).status==='matched')return 'good';
 }
 if(hit.ruleId==='pair:青龙返首'&&p.heaven==='戊'&&p.earth==='丙'||hit.ruleId==='pair:飞鸟跌穴'&&p.heaven==='丙'&&p.earth==='戊')return 'good';
 // Selected-source conditions only. Do not color an entire reference family
 // from its name or copy the source library's auspice enumeration.
 if(hit.ruleId==='atopx:shen-dun'&&p.heaven==='丙'&&p.currentDoor==='生门'&&p.deity==='九天')return 'good';
 if(hit.ruleId==='atopx:long-dun'&&p.id===1&&p.heaven==='乙'&&p.currentDoor==='休门')return 'good';
 // The source's 乙开九地 falls under the existing 重诈 classification.
 if(hit.ruleId==='atopx:di-dun'&&p.heaven==='乙'&&p.currentDoor==='开门'&&threeDeception(p,'重诈').matched)return 'good';
 // The 开门 branch has a matching source; the 杜门 branch stays unclassified.
 if(hit.ruleId==='atopx:feng-dun'&&p.id===4&&p.heaven==='乙'&&p.currentDoor==='开门')return 'good';
 if(hit.ruleId==='selected:three-wonders-tomb'&&tombTable[p.heaven]?.palace===p.id)return 'bad';
 return null;
}
export function memberAuspice(name:string,binding:string,actor?:ActionRole,monthBranch?:string,protectedByWonderDoor=false):AuspiceKind|null{
 const kind=traditionalClass(name,binding,actor,monthBranch,protectedByWonderDoor)?.kind;return kind==='good'||kind==='bad'?kind:null;
}
/** Same conditional-role category as the collection; do not paint it as fixed good/bad. */
export function displayEventAuspice(name:string,chart:Chart,palace:number,actor:ActionRole='client'):AuspiceKind|null{
 if(!chart.results.some(r=>r.name===name&&r.palaceId===palace&&r.status==='matched'))return null;
 const p=chart.palaces.find(p=>p.id===palace);
 const role=p&&eventRoleJudgment(name.replace(/〔[^〕]*〕/g,''),p.heaven+p.earth,p.currentDoor,actor);
 if(role)return role.kind==='neutral'?null:role.kind;
 const hit=chart.results.find(r=>r.name===name&&r.palaceId===palace&&r.status==='matched');
 const assessed=hit&&assessMDEvent(hit,chart,actor);
 if(assessed)return assessed.kind==='neutral'?null:assessed.kind;
 return eventAuspice(name,chart,palace);
}
/** 烟波天三门、地四户、地私门的具体成员；不扩展到整套月将或天将。 */
export function extensionMemberAuspice(name:string,system:string):AuspiceKind|null{
 return (system==='monthGeneral'&&['太冲','小吉','从魁'].includes(name)||system==='jianchu'&&['除','危','定','开'].includes(name)||system==='heavenGeneral'&&['六合','太阴','太常'].includes(name))?'good':null;
}

/** A quiet sine phrase, created only from an explicit user gesture. */
export class AuspiceChime{
 private context:AudioContext|null=null;private timer:ReturnType<typeof setInterval>|null=null;
 private generation=0;private voices=new Set<OscillatorNode>();
 unlock(){try{this.context??=new AudioContext();void this.context.resume().catch(()=>{});}catch{/* Visual mode remains available. */}}
 start(){if(this.timer||!this.context)return;const generation=this.generation;void this.context.resume().then(()=>{if(generation!==this.generation||this.timer)return;this.phrase();this.timer=setInterval(()=>this.phrase(),11000);}).catch(()=>{});}
 private phrase(){const c=this.context;if(!c||c.state!=='running')return;
  for(const [delay,from,to] of [[0,523.25,440],[.75,440,392],[2.6,523.25,440],[3.35,440,349.23]]){
   const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+delay;o.type='sine';o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+.65);
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.018,t+.16);g.gain.exponentialRampToValueAtTime(.0001,t+1.65);
   o.connect(g);g.connect(c.destination);this.voices.add(o);o.start(t);o.stop(t+1.7);o.onended=()=>{this.voices.delete(o);o.disconnect();g.disconnect();};
  }
 }
 stop(){this.generation++;if(this.timer)clearInterval(this.timer);this.timer=null;for(const o of this.voices){try{o.stop();o.disconnect();}catch{}}this.voices.clear();if(this.context?.state==='running')void this.context.suspend().catch(()=>{});}
 dispose(){this.stop();if(this.context)void this.context.close().catch(()=>{});this.context=null;}
}

/** Sound follows the existing marks. A user gesture or pose change must not redraw the SVG. */
export function watchAlertSound(world:SVGGElement,chime:AuspiceChime,reduced:MediaQueryList,allowed:boolean){
 let marked=false;
 const workspace=world.closest('.canvas-workspace');
 const sync=()=>{
  if(!allowed||!marked||document.hidden||reduced.matches||workspace?.getAttribute('data-upright-active')==='true'||workspace?.getAttribute('data-covered')==='true')chime.stop();
  else chime.start();
 };
 const unlock=()=>{chime.unlock();sync();};
 const observer=new MutationObserver(sync);
 if(workspace)observer.observe(workspace,{attributes:true,attributeFilter:['data-upright-active','data-covered']});
 if(allowed)document.addEventListener('pointerdown',unlock,{once:true});
 return {
  show(value:boolean){marked=value;sync();},
  dispose(){observer.disconnect();document.removeEventListener('pointerdown',unlock);chime.stop();}
 };
}
