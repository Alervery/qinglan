import type {BirthReference} from './birthReference';
export function BirthReferenceView({value}:{value:BirthReference}){
 if(!value.hasInput)return null;
 if(value.status!=='ready')return <p className="birth-reference-pending" role="status">{value.message}</p>;
 return <section className="birth-reference" aria-label="命主八字与日主" data-birth-reference={value.key}>
  <header><b>命主八字</b><span>{value.timeBasis.solar?'出生地真太阳时':'北京时间'} · {value.dayPolicy==='23'?'子初23:00':'子正00:00'}换日</span></header>
  <div className="birth-pillars">{value.pillars.map((pillar,i)=><div key={i}><small>{['年柱','月柱','日柱','时柱'][i]}</small><strong>{pillar}</strong></div>)}<div className="birth-day-master"><small>日主 · 日柱天干</small><strong>{value.dayMaster}</strong></div></div>
  <details><summary>？出生时间与校时依据</summary><p>出生地：{value.timeBasis.place?.name} · 原钟表时间：{value.timeBasis.localWall.replace('T',' ')}<br/>计算采用：{value.timeBasis.effectiveWall.replace('T',' ')}{value.timeBasis.solar?'（真太阳时）':'（北京时间）'}</p></details>
  <details><summary>？日主怎么看</summary><p>日主是出生日柱的天干（例如日柱甲子，日主就是甲），与当前问事盘的日干分属两事。补全出生时间和出生地后，按所选校时和换日设置计算；此处未排大运与完整八字格局。</p></details>
 </section>;
}
