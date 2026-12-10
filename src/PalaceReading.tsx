import {useAiAnalysis} from './AiAnalysisContext';
import {AiPalaceReading} from './AiReportView';
import {buildFocusReading} from './scoring/focusReading';
import {YuThreePanel} from './YuThreePanel';
import {ScoreBreakdown} from './ScoreBreakdown';
import {useRef} from 'react';
import type {Chart} from './domain';
import {effectivePurpose,type PurposeId,type PurposeVariant} from './scoring/purposes.mjs';
import './palaceReading.css';
import {NativeScoreDetails} from './scoring/NativeScoreDetails';

import {buildPalaceReadings} from './palaceReadingModel';
export {buildPalaceReadings} from './palaceReadingModel';

export function focusForChart(chart:Chart,purpose:PurposeId,variant:PurposeVariant='general'){
 const rows=[...buildPalaceReadings(chart,purpose,'client',variant).values()].map(r=>({facts:r.facts,calculation:r.score}));
 return buildFocusReading(rows,purpose,variant);
}
function MechanicalPalaceReading({reading,purpose,chart}:{reading:ReturnType<typeof buildPalaceReadings> extends Map<number,infer V>?V:never;purpose:PurposeId;chart:Chart}){
 const dialog=useRef<HTMLDialogElement>(null),f=reading.facts;
 return <div className="palace-reading">
 <div className="palace-score-line"><span>{chart.timeBasis?.scene!=='birth'&&<strong className="palace-verdict" data-tone={reading.verdict.tone}>{reading.verdict.label}</strong>}{effectivePurpose(purpose,f.variant).name} · {f.actor==='master'?'守待':'主动'}</span>{chart.timeBasis?.scene!=='birth'&&<ScoreBreakdown facts={f} score={reading.score}/>}</div>
 <dl className="palace-dimensions">{reading.fields.map(([name,value])=><div key={name} data-dimension={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
 <div className="palace-event-badges" aria-label="本宫事件、标识与格局">{[...reading.badges,...reading.globalEvents].map(e=><button type="button" key={e.id} data-kind={e.kind} title={e.description} onClick={()=>dialog.current?.showModal()}>{e.palace===null?'全局·':''}{e.name}</button>)}</div>
 {!reading.score.native&&<YuThreePanel chart={chart} palace={chart.palaces.find(p=>p.id===f.id)!}/>}<p>{chart.timeBasis?.scene!=='birth'&&<b className="palace-verdict-lead">综断{reading.verdict.label}。</b>}{reading.summary}</p><button className="palace-reading-open" onClick={()=>dialog.current?.showModal()}>依据 ↗</button>
 <dialog ref={dialog} className="palace-reading-dialog"><header><strong>{f.direction} · {effectivePurpose(purpose,f.variant).name}</strong><button aria-label="关闭宫位详解" onClick={()=>dialog.current?.close()}>×</button></header>
 <div className="palace-reading-body"><p className="palace-reading-lead">{reading.summary}</p>
 <p>{f.star} · {f.starState}，{f.door}、{f.deity}同宫。天盘{f.sky}加地盘{f.earth}{f.resident?'，寄干'+f.resident:''}。</p>
 {chart.timeBasis?.scene!=='birth'&&<p>{effectivePurpose(purpose,f.variant).name}参考分 <b>{reading.score.score??'待补条件'}</b> · {f.actor==='master'?'守待主方':'主动客方'}</p>}
 <h3>本宫条件与行动</h3>{[...reading.items,...reading.globalEvents].filter(e=>e.type!=='member'||e.name===f.deity).map(e=><section key={e.id}><b>{e.name}</b><p>{e.description}</p><details><summary>出处与成立条件</summary><p>{e.source}</p>{e.conditions.map((c,i)=><p key={i}>{c.input} · {c.reason}</p>)}</details></section>)}
 {reading.score.native?<NativeScoreDetails value={reading.score.native}/>:<><h3>同方位的外圈助力</h3><p>沿用本局画布的月将加时、月建加时与旦暮贵人排法，按同一地支计分。长生以本日日干为参考；三奇入墓另在对应干的限制中计算。</p>{reading.branches.map(b=><p key={b.branch}>{b.branch}方：{b.monthGeneral} · {b.jianchu} · {b.heavenGeneral} · {b.lifeReference}{b.lifeStage}</p>)}</>}
 <details><summary>固定底图与本局落点</summary><p>四季、八方位、宫名、四象和二十四山用于定位；节气与三元说明当前时令。本位星门用于对照，解读采用本局星门神干。月将、建除、天将、长生逐支参考。</p></details>
 </div></dialog></div>;
}

export function PalaceReading(props:Parameters<typeof MechanicalPalaceReading>[0]){const {source}=useAiAnalysis();return source==='ai'?<AiPalaceReading chart={props.chart} palaceId={props.reading.facts.id}/>:<MechanicalPalaceReading {...props}/>;}
