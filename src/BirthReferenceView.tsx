import type {BirthReference} from './birthReference';
export function BirthReferenceView({value}:{value:BirthReference}){
 if(!value.hasInput)return null;
 if(value.status!=='ready')return <p className="birth-reference-pending" role="status">{value.message}</p>;
 return <section className="birth-reference" aria-label="命主八字与日主" data-birth-reference={value.key}>
  <header><b>命主八字</b><span>{value.timeBasis.solar?'出生地真太阳时':'北京时间'} · {value.dayPolicy==='23'?'子初23:00':'子正00:00'}换日</span></header>
  <div className="birth-pillars">{value.pillars.map((pillar,i)=><div key={i}><small>{['年柱','月柱','日柱','时柱'][i]}</small><strong>{pillar}</strong></div>)}<div className="birth-day-master"><small>日主 · 日柱天干</small><strong>{value.dayMaster}</strong></div></div>
  <details><summary>？出生时间与校时依据</summary><p>出生地：{value.timeBasis.place?.name} · 原钟表时间：{value.timeBasis.localWall.replace('T',' ')}<br/>计算采用：{value.timeBasis.effectiveWall.replace('T',' ')}{value.timeBasis.solar?'（真太阳时）':'（北京时间）'}</p></details>
  <details><summary>？日主怎么看</summary><p>日主是生日所在日柱的天干，是阅读命主八字的参照。例：日柱甲子，日主就是甲。它不等于当前问事盘的日干，也不是某宫的五行。出生记录、校时或换日口径改变，日主可能改变。这里未计算大运或完整八字格局，不能只凭日主判吉凶。</p></details>
 </section>;
}
