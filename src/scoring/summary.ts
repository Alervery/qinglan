import {buildFocusReading} from './focusReading';
import {palaceVerdict} from './verdict';
import type {ScoreReport,DirectionScore} from './runtime';
export function describeScoreCandidate(r:DirectionScore):string[]{
 if(r.calculation.native){const n=r.calculation.native;return [r.direction+'：'+n.palace.grade+'，'+(n.system==='qfdk'?'单宫原分':'单宫能量')+n.palace.score+'。',n.palace.summary];}
 if(r.calculation.assessment){const a=r.calculation.assessment;return [r.direction+'：'+palaceVerdict(r.calculation,r.facts.actor).label+'，'+(a.total===null?'待补条件。':'适配分'+a.total+'。'),...(a.specialist?[a.specialist.reason,...a.specialist.adverse.map(e=>e.reason),...a.specialist.limitations.map(e=>e.reason)]:[]),...a.issues,...a.effects.filter(e=>e.kind==='conditionalRestriction'||e.delta!==undefined).map(e=>e.reason),'助力、不利和专项条件分别列出，点击分数可查看。'];}
 const c=r.calculation,lines=[`${r.direction}：${r.facts.star}在所选月令为${r.facts.starState}，同宫${r.facts.door}；天${r.facts.sky}加地${r.facts.earth}，寄干${r.facts.resident||'无'}另列。`];
 const topSupport=c.log.filter(x=>x.id!=='base'&&x.delta>0).sort((a,b)=>b.delta-a.delta)[0];
 const topLimit=c.log.filter(x=>x.delta<0).sort((a,b)=>a.delta-b.delta)[0];
 if(c.caps.length&&c.raw!==null&&c.raw>c.upper){const applied=c.caps.filter(x=>x.max===c.upper);lines.push(`原始合计${c.raw}，受本模型最低上限${c.upper}限制，结果为${c.score}分。作用原因：${applied.map(x=>x.reason).join('；')}。`);}
 else lines.push(`本模型合计${c.score}分${c.caps.length?'；虽保留限制上限，本次合计未超过它，不是被较高上限压低':''}。`);
 if(topSupport)lines.push(`主要支持项：${topSupport.reason}，工程记${topSupport.delta>0?'+':''}${topSupport.delta}。`);
 if(topLimit)lines.push(`主要制约项：${topLimit.reason}，工程记${topLimit.delta}。`);
 if(r.facts.actor==='unknown')lines.push('主客未定，没有把利客或利主直接转换为对你有利。');
 return lines;
}
export function buildLocalScoreSummary(report:ScoreReport):string[]{
 if(!report.directions.length)return ['本次没有可评分候选，不补造方位或时段。'];
 const native=report.directions[0].calculation.native;
 if(native)return [native.analysis.overall,...describeScoreCandidate(report.directions[0]),...(native.system==='ocean'?['整件事指数 '+native.analysis.questionScore+'；单宫能量另列。']:[])];
 if(report.directions.some(r=>r.calculation.assessment)){
  const usable=report.directions.filter(r=>r.calculation.assessment?.eligibility==='usable'),first=usable[0];
  return [buildFocusReading(report.directions.filter(r=>r.start===report.start),report.purpose,report.variant).lead,report.purposeName+'：比较'+report.windows+'个时段、'+report.directions.length+'个候选，'+usable.length+'项已确认可用。','同分候选的展示先后不代表更优。',...(first?describeScoreCandidate(first):['当前条件下暂无已确认可用方位。']),report.directions.filter(r=>r.calculation.assessment?.eligibility==='incomplete').length+'项条件待核，未进入完整推荐排名。',...(report.actor==='unknown'?['主客仍未定；需要角色的规则按宫列出缺项。']:[])];
 }
 const first=report.directions[0],ties=report.directions.filter(x=>x.rank===1);
 return [`${report.purposeName}：本次完整比较${report.windows}个时间片、${report.directions.length}个候选。首位${ties.length}项，最高${first.calculation.score}分；这只是本模型相对排序。`,
  `先展示${first.direction}的依据便于核对，展示先后不代表并列项中更吉。${describeScoreCandidate(first).slice(1,3).join('')}`,
  report.robustness.stableBest?'列出的三种参数扰动下首位集合相同；不能据此说已经统计校准。':`首位会随列出的参数扰动改变。请比较${report.robustness.candidateIds.length}项候选组，不强定唯一最佳。`,
  ...(first.calculation.score!==null&&first.calculation.score<60?['最高候选仍未越过本模型的优选参考线，不能因为排第一就称大吉。']:[]),
  ...(report.actor==='unknown'?['本次主客仍未定，相关未计项不是中性。']:[]),
 ];
}
