import type {ScoreFacts} from './core.mjs';
import type {ScoreAssessment} from './model';
import type {Chart} from '../domain';
import {focusFor} from './purposes.mjs';
import {jiazi} from '../knowledge';

export interface SpecialistAssessment {
 status:'candidate'|'auxiliary'|'conditions'|'observation';
 allowedDoors:string[];primary:string[];reason:string;source:string;
 support:number|null;
 adverse:{id:string;reason:string;source:string}[];
 limitations:{id:string;reason:string;source:string}[];
}
const controls:Record<string,string>={木:'土',土:'水',水:'火',火:'金',金:'木'};
const generates:Record<string,string>={木:'火',火:'土',土:'金',金:'水',水:'木'};
/** Candidate qualification is independent of the fit score. No missing bonus is a penalty. */
export function assessSpecialist(f:ScoreFacts,a:ScoreAssessment<number|null>,chart?:Chart):SpecialistAssessment {
 const purpose=f.purpose||'other',variant=f.variant||'general',focus=focusFor(purpose,variant);
 const allowedDoors=[...new Set([...focus.preferred,...focus.usable])];
 const adverse:SpecialistAssessment['adverse']=[],limitations:SpecialistAssessment['limitations']=[];
 const limit=(id:string,reason:string,source=focus.pages)=>limitations.push({id,reason,source});
 const harm=(id:string,reason:string,source:string)=>adverse.push({id,reason,source});
 const pair=a.pairEvaluations?.[0];
 if(pair&&(['adverse','severe'].includes(pair.outcome)||pair.restriction))harm('main-pair',pair.restriction||pair.reason,pair.source);
 const god=a.components.find(c=>c.id==='deity'),star=a.components.find(c=>c.id==='star');
 if(god?.tier===.25)harm('deity-condition',god.reason,god.source);
 if(star?.tier===.25&&['天蓬','天芮'].includes(f.star))harm('star-condition',star.reason,star.source);
 for(const e of a.effects)if(e.id==='door-pressure')limit(e.id,e.reason,e.source);
 if(f.limits.includes('宫制门'))limit('door-controlled','宫克门，门的助力受制。','余98页');
 if(f.doorFu||f.doorFan){const door=a.components.find(c=>c.id==='door');if(door?.effective!==null&&door?.nominal!==null&&door?.effective!==undefined&&door?.nominal!==undefined&&door.effective<door.nominal)limit('door-repeat',door.reason,'余98、131—132页');}
 if(f.strikes.some(s=>!s.resident&&(!s.stem||s.stem===f.sky)))limit('main-strike','天盘主干击刑，主干助力受制。','余130—131页');
 if(f.tombA.some(s=>s.role==='主干'&&(!s.stem||s.stem===f.sky)))limit('main-tomb','天盘主干入墓，不能当作有效主奇相助。','余130—131页');
 for(const stage of a.stages||[])if(['fiveNotMeet','fiveYellow','darkArrow'].includes(stage.id))harm(stage.id,stage.reason,'余145页；数值为本地换算');
 let status:SpecialistAssessment['status']=allowedDoors.includes(f.door)?'candidate':'auxiliary';
 let reason=status==='candidate'?f.door+'在本次事项的可用门范围内，仍须满足配合条件。':f.door+'不在本次事项的可用门范围内；本宫只列一般助力，不替代专项取用。';
 const observation=purpose==='other'||purpose==='lost'||purpose==='relationship'&&variant!=='ceremony'&&variant!=='separation'||variant==='overview'||purpose==='wealth'&&variant==='wait_payment';
 if(observation||!allowedDoors.length){status='observation';reason=purpose==='relationship'?'先判断乙庚双方及六合的关系，不按其他宫的高分指定行动方位。':purpose==='lost'?'先按对象和所选作者的寻失取法判断，不用单宫最高分定位。':'先明确本次行动与取法；当前只列观察条件，不指定最佳方位。';}
 if(status==='candidate'){
  const bound=(stem:string,role:string)=>f.tombA.some(t=>t.role===role&&(!t.stem||t.stem===stem))||(role==='主干'&&f.strikes.some(s=>!s.resident&&(!s.stem||s.stem===stem)))||(role==='寄干'&&f.strikes.some(s=>s.resident&&(!s.stem||s.stem===stem)));
  const wonder=(stem:string,role:string)=>stem.length===1&&'乙丙丁'.includes(stem)&&!bound(stem,role);
  const hasWonder=wonder(f.sky,'主干')||wonder(f.earth,'地盘干')||wonder(f.resident,'寄干');
  const gambling=purpose==='games'&&variant==='gambling',debt=purpose==='debt'||purpose==='wealth'&&variant==='debt';
  const goodStem=(stem:string,role:string)=>stem.length===1&&'甲乙丙丁戊'.includes(stem)&&!bound(stem,role);
  if(gambling&&!hasWonder||debt&&!hasWonder&&!goodStem(f.sky,'主干')&&!goodStem(f.earth,'地盘干')){status='conditions';reason=gambling?'伤门尚缺有效三奇相助，本时不列博戏候选。':'伤门尚缺有效三奇或吉干相助，本时不列催收候选。';limit('topic-support',reason,'余188页；费伤门得奇条');}
  if(purpose==='travel'&&variant==='general'){
   const dayPillar=chart?.pillars[2],dayIndex=dayPillar?jiazi.indexOf(dayPillar):-1;
   const day=f.dayStem==='甲'&&dayIndex>=0?'戊己庚辛壬癸'[Math.floor(dayIndex/10)]:f.dayStem;
   const subject=chart?.palaces.find(p=>p.heaven===day||p.residentStem===day),target=chart?.palaces.find(p=>p.id===f.id);
   if(!subject||!target){status='conditions';reason='还需确定出行人所在宫，才能比较出发地和目的地的条件。';limit('travel-subject',reason,'费41—42页');}
   else if(controls[target.element]===subject.element){status='conditions';reason='去向宫克出行人宫，先核对本人和去向的限制。';limit('travel-relation',reason,'费41—42页');}
   else if(target.element!==subject.element&&generates[target.element]!==subject.element){status='conditions';reason='尚未满足去向生助本人宫的条件，不按单宫高分推荐。';limit('travel-relation',reason,'费41—42页；本版仅启用已接入的生助路径');}
  }
 }
 if(status==='candidate'&&(adverse.length||a.eligibility==='restricted'||limitations.some(l=>['main-strike','main-tomb'].includes(l.id)))){status='conditions';reason='本宫虽符合用门范围，但有实际不利或关键助力受制，先处理所列条件。';}
 return {status,allowedDoors,primary:focus.primary,reason,source:focus.pages+'；'+focus.note,support:a.total,adverse,limitations};
}
