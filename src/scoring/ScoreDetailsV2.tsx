import type {ScoreAssessment} from './model';
import {eligibilityLabels,tierNames,scoreVersion,scoreSystemName} from './model';
const value=(v:number|null|undefined)=>v===null||v===undefined?'待补条件':v;
export function ScoreDetailsV2({value:a}:{value:ScoreAssessment<number|null>}){
 return <>
 <p>评分体系：{a.version===scoreVersion?scoreSystemName:"历史评分体系"}</p>
 <p><b>{eligibilityLabels[a.eligibility]}</b> · {a.specialist?'适配分':'最终'} <strong>{value(a.total)}</strong>{a.total!==null?' / 100':''}</p>
 {a.specialist&&<section><h3>专项取用</h3><p>{a.specialist.reason}</p><p>重点：{a.specialist.primary.join('、')||'先明确行动'}。可用门：{a.specialist.allowedDoors.join('、')||'本项不按门分择方'}。</p><details><summary>取用依据</summary>{a.specialist.source}</details><h3>实际不利项</h3>{a.specialist.adverse.length?a.specialist.adverse.map(e=><p key={e.id}>{e.reason}</p>):<p>已检查条件中未见明确不利项；缺少吉助不计作凶项。</p>}<h3>助力限制</h3>{a.specialist.limitations.length?a.specialist.limitations.map(e=><p key={e.id}>{e.reason}</p>):<p>未见已列助力限制。</p>}</section>}
 <table className="score-breakdown-table"><thead><tr><th>项目及条件</th><th>原有适配</th><th>本次分数</th></tr></thead><tbody>{a.components.map(c=><tr key={c.id}><td><b>{c.name}</b>{c.tier!==undefined&&<small> · {tierNames[c.tier]}</small>}<p>{c.reason}</p><details><summary>资料出处</summary>{c.source}</details></td><td>{c.nominal??'待补条件'} / {c.maximum}</td><td>{c.effective??'待补条件'}</td></tr>)}</tbody></table>
 {a.stems&&<section><h3>天盘与地盘分别看什么</h3><p>天盘主干{a.stems.sky.name}：{a.stems.sky.reason}。</p><p>地盘干{a.stems.earth.name}：{a.stems.earth.reason}。</p><p>两干关系已归入同一30分额度，不能按干对名称再领取一份分数。</p></section>}
 <p>基础分 {value(a.base)}。{!a.complete?'已知分项小计 '+(a.knownSubtotal??a.effective)+'；小计不作为最终分或推荐依据。':''}</p>
 {a.stages&&a.stages.length>0&&<><h3>时局如何改变分数</h3>{a.stages.map(s=><p key={s.id}>{s.name}：{Number(s.before.toFixed(3))} → {Number(s.after.toFixed(3))}。{s.reason}</p>)}</>}
 <h3>实际取用条件</h3>{a.effects.filter(e=>e.target!=='core').map(e=><section key={e.id}><p>{e.reason}</p><details><summary>出处</summary>{e.source}</details></section>)}
 <h3>组合是否另有助力</h3>{a.formations.length?a.formations.map(g=><p key={g.id}>{g.name}：{g.counted?'本次计入 '+g.effective+' 分':'不另加分'}。{g.reason}</p>):<p>本次没有可计的新增组合助力。</p>}
 {a.pairEvaluations&&<><h3>干对的具体条件</h3>{a.pairEvaluations.map((p,i)=><section key={i+':'+p.key}><b>{i?'寄干参考':'主干'} · {p.key} · {p.name}</b><p>{p.reason}</p>{(p.needs||p.restriction)&&<p>{p.needs||p.restriction}</p>}<details><summary>采用的出处及作者异说</summary><p>{p.source}</p>{p.alternatives.map((s,n)=><p key={n}>{s}</p>)}</details></section>)}</>}
 <h3>外圈逐支助力</h3><p>{a.outer.reason}</p><p>同支命中强度 {a.outer.potential}，实际增加 {a.outer.applied} 分。{a.outer.bestBranches.length?'采用支位：'+a.outer.bestBranches.join('、')+'。':''}</p>
 {a.issues.length>0&&<><h3>还缺什么</h3>{a.issues.map(s=><p key={s}>{s}</p>)}</>}
 <p className="score-final-equation">基础 {value(a.base)} → 时局后核心 <b>{value(a.core)}</b> → 外圈实际增加 {a.outer.applied} → 最终 <strong>{value(a.total)}</strong></p>
 <p>适配分用于比较同用途、条件成立的候选。低分表示助力不足，不自动判凶；实际不利和缺项分别列出。外圈不能解除专项限制。</p>
 {a.supports&&<details><summary>本次金光的具体助力</summary>{a.supports.length?a.supports.map(s=><p key={s.id}>{s.reason}</p>):<p>本宫暂没有可点亮的有效助力。</p>}</details>}
 <details><summary>分数怎样形成</summary><p>八门40、天地干及配合30、星10、神10、新增组合10。先核专项取用与成立条件，再用适配分比较；一般门性分不能使非专项门入选。</p><p>{a.specialist?'条件通过后，60、70、80分别为小吉、中吉、大吉。低于60单列助力不足或受制，不从分数换算凶档。':'历史结果保留原评分口径。'}</p><p>{a.pairCoverage.scope}</p></details>
 </>;
}
