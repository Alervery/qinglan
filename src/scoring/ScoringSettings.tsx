import {scorePolicy,scoreSystemName} from './model';
import {useScoringSystem,setScoringSystem,scoringSystems,type ScoringSystem} from './systemPreference';

export function ScoringSettings(){
 const system=useScoringSystem();
 return <section className="scoring-settings" aria-label="评分体系设置">
  <h3>评分体系</h3>
  <label>当前体系<select aria-label="评分体系" value={system} onChange={e=>setScoringSystem(e.target.value as ScoringSystem)}>{scoringSystems.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
  <p>切换后更新分析与建议、格局、标识、星门神、全部及九宫详解。光效与原有目的选择保持原规则。</p>
  <details><summary>查看评分规则</summary>{system==='comprehensive-beta'?<p>{scoreSystemName}基础满分100分：门{scorePolicy.weights.door}分、天地干{scorePolicy.weights.stems}分、神{scorePolicy.weights.deity}分、星{scorePolicy.weights.star}分、格局{scorePolicy.weights.formation}分。再结算时局影响与外圈助力；外圈助力最高{scorePolicy.outerMaximum}分，总分不超过100分。</p>:system==='qfdk'?<p>qfdk按门、神、星宫和门宫关系、十干克应合成单宫原分，空亡时减半。原分可以为负，不换算成百分制。另有独立用途选择。</p>:<p>ocean按本次事项、主客、用神宫、名格、生克和空亡合看整件事，另列各宫能量。单宫能量与整件事指数分别显示；不计未来填实或冲动的恢复分。</p>}<p>三套体系共用当前盘的落点；具体命中条件和解释按所选体系显示。</p></details>
 </section>;
}
