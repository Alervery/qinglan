import type {ScoreCalculation,ScoreFacts} from './core.mjs';
import {scoreVersion} from './model';
/** Product display bands over Yu's p145 use thresholds. The seven names and
 * boundaries inside the usable and unusable ranges are our UI convention. */
export function palaceVerdict(c:ScoreCalculation<number|null>,actor:ScoreFacts['actor']='client'){
 if(c.native){const p=c.native.palace;return {label:p.grade,tone:p.tone,advice:p.tone==='good'?'可结合本次条件稳步推进':p.tone==='bad'?'先处理制约，暂缓行动':'先落实条件，再作安排',basis:c.native.system==='qfdk'?'按 qfdk 单宫原分分档。':'按 ocean 单宫能量分档；整件事另看综合指数。'};}
 if(c.assessment){
  const a=c.assessment;
  if(a.eligibility==='incomplete')return {label:'待核',tone:'neutral',advice:'先核清影响本宫的条件',basis:a.issues.join('；')};
  if(a.specialist){
   const s=a.specialist;
   if(s.status==='observation')return {label:'专项观察',tone:'neutral',advice:s.reason,basis:s.source};
   if(s.status==='auxiliary')return {label:'非专项候选',tone:'neutral',advice:s.reason,basis:s.source};
   if(s.adverse.length)return {label:'有不利项',tone:'bad',advice:s.adverse.map(e=>e.reason).join('；'),basis:s.adverse.map(e=>e.source).join('；')};
   if(s.status==='conditions'||a.eligibility==='restricted')return {label:'条件未满足',tone:'neutral',advice:s.reason,basis:s.source};
   if((a.total??0)<60)return {label:s.limitations.length?'助力受制':'助力不足',tone:'neutral',advice:s.limitations.map(e=>e.reason).join('；')||'本时未见足够助力，不据此判凶。',basis:s.source};
   return {label:a.total!>=80?'大吉':a.total!>=70?'中吉':'小吉',tone:'good',advice:'本次专项条件已通过，可比较同用途候选。',basis:s.source};
  }
  if(a.eligibility==='restricted')return {label:'受限',tone:'bad',advice:'先满足本宫取用条件',basis:a.effects.filter(e=>e.kind==='hardBlock'||e.kind==='conditionalRestriction').map(e=>e.reason).join('；')};
  // v3 uses the final score. Archived reports retain their original core bands.
  return palaceVerdict({...c,assessment:undefined,score:a.version===scoreVersion||a.version==='qinglan-score-v3'?a.total:a.core},'client');
 }
 if(c.score===null)return {label:'待补条件',tone:'neutral',advice:'先补齐影响判断的条件',basis:''};
 const role=actor==='unknown'?'主客未定，先确认本次主动还是守待。':'';
 if(c.score>=80)return {label:'大吉',tone:'good',advice:role||'可择用此方',basis:'本版适配分达到80；仍须满足本宫实际取用条件。'};
 if(c.score>=70)return {label:'中吉',tone:'good',advice:role||'可结合本宫条件择用',basis:'本版适配分达到可用档；具体助力与限制见本宫条件。'};
 if(c.score>=60)return {label:'小吉',tone:'good',advice:role||'可结合本宫条件择用',basis:'本版适配分达到可用档；具体助力与限制见本宫条件。'};
 if(c.score>=50)return {label:'平',tone:'neutral',advice:role||'先比较其他条件',basis:'本版50至59.9分为中平档；先比较具体条件。'};
 if(c.score>=40)return {label:'小凶',tone:'bad',advice:role||'宜缓办，另择时方',basis:'本版适配分低于50，具体障碍见本宫条件。'};
 if(c.score>=20)return {label:'中凶',tone:'bad',advice:role||'宜缓办，另择时方',basis:'本版适配分低于50，具体障碍见本宫条件。'};
 return {label:'大凶',tone:'bad',advice:role||'宜缓办，另择时方',basis:'本版适配分低于50，具体障碍见本宫条件。'};
}
