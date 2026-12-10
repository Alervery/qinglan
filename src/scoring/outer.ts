import type {Chart} from '../domain';
import type {ScoreFacts} from './core.mjs';
import {branchCells} from '../extensionRings';
import {placeJianchu,placeHeavenGenerals} from '../extensionPlacement';
import {generalWindow,placeMonthGeneral} from '../monthGeneral';
import {stageAt} from '../lifeStages';

/** Same placements as the live canvas. Historical Fei research rows stay separate. */
export function outerBranchesForChart(chart:Chart){
 const general=generalWindow(Date.parse(chart.inputTime)).name,hour=chart.pillars[3][1],day=chart.pillars[2][0];
 const month=placeMonthGeneral(general,hour),jianchu=placeJianchu(chart.pillars[1][1],hour),gods=placeHeavenGenerals(general,hour,day).cells;
 return branchCells.map((branch,i)=>({branch,monthGeneral:month[i],jianchu:jianchu[i],heavenGeneral:gods[i],lifeReference:day,lifeStage:stageAt(day,branch)}));
}

/** Product weights: one point per named support; another for wonder-door response.
 * Choose one actual branch, never combine different branches in the same palace. */
export function outerSupport(f:ScoreFacts,responds:boolean){
 const candidates=(f.outerByBranch||[]).map(b=>{
  const tian=['太冲','小吉','从魁'].includes(b.monthGeneral),di=['除','危','定','开'].includes(b.jianchu),privateGate=['六合','太阴','太常'].includes(b.heavenGeneral);
  const members=[tian?'天三门·'+b.monthGeneral:'',di?'地四户·'+b.jianchu:'',privateGate?'地私门·'+b.heavenGeneral:''].filter(Boolean);
  return {...b,tian,di,private:privateGate,members,score:members.length*(responds?2:1)};
 });
 const best=candidates.reduce<typeof candidates[number]|undefined>((a,b)=>!a||b.score>a.score?b:a,undefined);
 return {candidates,best,score:best?.score||0,reason:best?.score?
  best.branch+'支命中'+best.members.join('、')+'；'+(responds?'本宫吉门适配事项、天盘得奇，各项计2分。':'各项计1分。')+'多支宫位只取一支的完整组合。':
  candidates.length?'本宫各支未命中天三门、地四户或地私门。':'缺少本局外圈落支，尚未计分。'};
}

/** V2 has a fixed two points per independent household, with all best ties retained. */
export function outerSupportV2(f:ScoreFacts){
 const base=outerSupport(f,false),score=base.score*2;
 const candidates=base.candidates.map(b=>({...b,score:b.score*2}));
 const bestBranches=score?candidates.filter(b=>b.score===score).map(b=>b.branch):[];
 const reason=score?bestBranches.map(branch=>{const b=candidates.find(b=>b.branch===branch)!;return branch+'支：'+b.members.join('、');}).join('；')+'。每家2分，同支合计'+score+'分；不同地支不拼分。':base.reason;
 return {candidates,score,bestBranches,reason};
}
