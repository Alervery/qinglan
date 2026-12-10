import {useRef} from 'react';
import type {Chart,ChartPalace} from './domain';
import {readYuCombinations} from './yuThreeCombinations';
export function YuThreePanel({chart,palace}:{chart:Chart;palace:ChartPalace}){
 const ref=useRef<HTMLDialogElement>(null),r=readYuCombinations(chart,palace);
 return <><button className="yu-three-open" onClick={()=>ref.current?.showModal()}>余书三配合</button><dialog ref={ref} className="palace-reading-dialog"><header><strong>{palace.name} · 余书三大配合</strong><button aria-label="关闭余书三配合" onClick={()=>ref.current?.close()}>×</button></header><div className="palace-reading-body"><p>本局紫白飞星：{r.flying.number}；五黄落{chart.palaces.find(p=>p.id===r.flying.fivePalace)?.name}。依据余书1080张时盘的可读数字归纳，书中个别异印另列。</p>
 {[['天地配合',r.earth],['星门配合',r.star],['宫神配合',r.god],['三项合断',r.combined]].map(([name,result])=>{const v=result as typeof r.earth;return <section key={String(name)}><h3>{String(name)} · {v.grade||'待补条件'}</h3><p>{v.description}</p><small>{v.source.split('，')[0]}</small></section>;})}
 {r.resident&&<section><h3>寄干与天禽另看</h3><p>{r.resident.description}</p><p>{r.tianqin?.description}</p></section>}
 <details><summary>余书第145页的比例建议</summary><p>八门40%，天盘20%；地盘、八神、九星、吉格各10%。天辅时加20%，五不遇时扣20%，五黄扣40%，暗箭扣20%。</p><p>这里列作者原文比例。当前适配分采用单独说明的五档与有界计算；不是作者逐项规定的数字表，点击分数查看本次过程。</p></details>
 </div></dialog></>;
}
