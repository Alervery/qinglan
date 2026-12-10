import type {DirectionScore} from './runtime';
export function ScoreComparison({rows}:{rows:DirectionScore[]}){
 const complete=rows.filter(r=>r.calculation.assessment?.complete),a=complete[0],b=complete.find(r=>r.palaceId!==a?.palaceId);if(!a||!b)return null;
 const x=a.calculation.assessment!,y=b.calculation.assessment!;
 return <details><summary>比较{a.direction}与{b.direction}的差分</summary><table className="score-breakdown-table"><thead><tr><th>有效贡献</th><th>{a.direction}</th><th>{b.direction}</th><th>差额</th></tr></thead><tbody>{x.components.map(c=>{const d=y.components.find(d=>d.id===c.id)!;return <tr key={c.id}><td>{c.name}</td><td>{c.effective}</td><td>{d.effective}</td><td>{(c.effective??0)-(d.effective??0)}</td></tr>;})}<tr><td>时局后核心</td><td>{x.core}</td><td>{y.core}</td><td>{x.core!==null&&y.core!==null?Number((x.core-y.core).toFixed(1)):'—'}</td></tr><tr><td>外圈</td><td>{x.outer.applied}</td><td>{y.outer.applied}</td><td>{x.outer.applied-y.outer.applied}</td></tr><tr><td>最终分</td><td>{x.total??'待补条件'}</td><td>{y.total??'待补条件'}</td><td>{x.total!==null&&y.total!==null?Number((x.total-y.total).toFixed(1)):'—'}</td></tr></tbody></table></details>;
}
