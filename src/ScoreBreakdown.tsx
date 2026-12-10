import {palaceVerdict} from './scoring/verdict';
import {useEffect,useRef,useState} from 'react';
import {weights} from './scoring/core.mjs';
import type {ScoreFacts,ScoreCalculation} from './scoring/core.mjs';
import {effectivePurpose} from './scoring/purposes.mjs';
import {ScoreDetailsV2} from './scoring/ScoreDetailsV2';
import {NativeScoreDetails} from './scoring/NativeScoreDetails';
const titles:Record<string,string>={base:'起始分',door:'八门与事项',sky:'天盘奇仪',earth:'地盘奇仪',deity:'八神',purposeTheme:'事项取用',doorPalace:'门宫关系',star:'九星与月令',namedPair:'天地干组合',namedPositive:'吉格',authorSynthesis:'三项合看',doorUse:'吉门可用',bound:'击刑与入墓',stasis:'伏吟与反吟',void:'日时空支',fiveNotMeet:'五不遇时',fiveYellow:'五黄',darkArrow:'暗箭',role:'主客与星宫',hourRole:'时干与三奇',outer:'同支外圈'};
const capTitles:Record<string,string>={purposeFit:'本宫门与事项取用不合',doorPressure:'门迫',authorCombined:'余书三项合断',badProsperousStar:'凶星旺相',explicitNamedLimit:'干格有明确制约',mixedRoleNamed:'辛乙组合的制约',punishmentTomb:'击刑或入墓',doorFan:'门反吟',doorFu:'主动遇门伏吟',voidAll:'本宫所含地支均逢空支',voidPartial:'本宫部分地支逢空支',fiveNotMeet:'五不遇时',unknownRole:'本次主客未确定'};
export function scoreExplanation(id:string,f:ScoreFacts,c:ScoreCalculation<number|null>){
 if(c.assessment||c.decisionVersion.startsWith('yu-gate-v1'))return c.log.find(v=>v.id===id)?.reason||titles[id]||id;
 const pair=c.pairDetails.map(p=>p.role+'天'+p.key[0]+'加地'+p.key[1]).join('、');
 const factor=(weights as {starStrength:Record<string,number>}).starStrength[f.starState],starDelta=c.log.find(v=>v.id==='star')!.delta;
 const role=f.actor==='master'?'守待主方':f.actor==='client'?'主动客方':'主客未定';
 const content:Record<string,string>={
 base:'从基础分开始，依次计入本宫条件。',
 door:f.door+'用于'+effectivePurpose(f.purpose,f.variant).name+'，按对应门类计分。',
 purposeTheme:f.star+'、'+f.deity+'按本次事项取用；同类助力取较强一项，已计三诈的神不重复加分。',
 doorPalace:f.limits.includes('门迫')?'门克宫，形成门迫。':f.limits.includes('宫制门')?'宫克门，门的作用受制。':c.log.find(v=>v.id==='doorPalace')?.reason.startsWith('宫生门')?'宫生门，门得到生助。':c.log.find(v=>v.id==='doorPalace')?.reason.startsWith('门宫同类')?'门与宫五行相同。':'门生宫，门的力量向宫耗泄。',
 star:f.star+'在'+f.monthBranch+'月为'+f.starState+'：星类分 '+Number((starDelta/factor).toFixed(2))+' × 旺衰系数 '+factor+' = '+starDelta+' 分。',
 namedPair:pair+'的制约保留；主干与寄干比较后取较重作用，寄干负项按一半参与。',
 namedPositive:'三奇、三奇得使、三诈、三遁与正向干格取最高一项；同组干格受制时不加此项。',
 bound:[...f.strikes.map(v=>(v.resident?'寄干':'主干')+(v.stem||'')+'击刑'),...f.tombB.map(v=>v.role+(v.stem||'')+'入墓')].join('、')+'；同组取较重一项。',
 stasis:[f.doorFu?'门伏吟':'',f.doorFan?'门反吟':'',f.starFu?'星伏吟':'',f.starFan?'星反吟':'',pair].filter(Boolean).join('、')+'；伏反与同干停滞取较重一项。',
 void:f.limits.filter(v=>v.includes('空支')).join('、')+'；日时重复的空支只计一次。',
 fiveNotMeet:'日干'+f.dayStem+'与完整时柱'+f.hour+'符合所用五不遇时条件。',
 role:role+'；'+(f.role.starPalace==='无该克向判式'?'本宫星与宫没有相克关系':f.role.starPalace)+'。星宫同类时另按比和计入。',
 hourRole:f.hour+'时，'+role+'；分别查看天盘'+f.sky+'、地盘'+f.earth+'的三奇取用。',
 outer:c.outerAllowed?'已满足内盘取用条件，天三门、地四户、地私门按同一支计入，取一支最高值。':'本宫尚未满足外圈加分所需的门、奇与制约条件，此项记0分。'
 };
 return content[id]||titles[id]||id;
}
export function ScoreBreakdown({facts,score}:{facts:ScoreFacts;score:ScoreCalculation<number|null>}){
 const [snapshot,setSnapshot]=useState<{facts:ScoreFacts;score:ScoreCalculation<number|null>}|null>(null),dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{if(snapshot&&!dialog.current?.open)dialog.current?.showModal();},[snapshot]);
 let total=0;
 return <><button className="palace-score-trigger" aria-label={facts.direction+'最终 '+(score.score??'待补条件')+'，查看赋分过程'} onClick={()=>setSnapshot(structuredClone({facts,score}))}><b>{score.score??'待补条件'}{score.score!==null&&<small> 分</small>}</b></button>
 <dialog ref={dialog} className="palace-reading-dialog score-breakdown-dialog" onClose={()=>setSnapshot(null)}><header><strong>{snapshot?.facts.direction} · 赋分过程</strong><button aria-label="关闭赋分过程" onClick={()=>dialog.current?.close()}>×</button></header>
 {snapshot&&<div className="palace-reading-body"><p>{snapshot.score.native?.analysis.purposeName||effectivePurpose(snapshot.facts.purpose,snapshot.facts.variant).name} · {snapshot.facts.actor==='master'?'守待主方':'主动客方'} · {snapshot.facts.hour}时</p>
 {snapshot.score.native?<NativeScoreDetails value={snapshot.score.native}/>:snapshot.score.assessment?<ScoreDetailsV2 value={snapshot.score.assessment}/>:<><table className="score-breakdown-table"><thead><tr><th>计分条件</th><th>本项</th><th>累计</th></tr></thead><tbody>{snapshot.score.log.map((row,i)=>{total+=row.delta;return <tr key={i}><td><b>{titles[row.id]||row.id}</b><p>{scoreExplanation(row.id,snapshot.facts,snapshot.score)}</p></td><td>{row.delta>0?'+':''}{Number(row.delta.toFixed(2))}</td><td>{Number(total.toFixed(2))}</td></tr>;})}</tbody></table>
 <h3>限制上限</h3>{snapshot.score.caps.length?<><p>多个限制同时出现时，取最低上限，不重复扣分。</p>{snapshot.score.caps.map((c,i)=><p key={i}>{capTitles[c.id]||c.id}：最高 <b>{c.max}</b> 分{c.max===snapshot.score.upper?' · 本次采用':''}</p>)}</>:<p>本宫没有触发额外限制，上限为100分。</p>}
 <h3>本次吉凶结论 · {palaceVerdict(snapshot.score,snapshot.facts.actor).label}</h3><p>{effectivePurpose(snapshot.facts.purpose,snapshot.facts.variant).scope==='symbol_study'?'这里只解释盘中符号；健康安排应听医生意见，寻找人或物应依靠实际线索，不据此投注。':palaceVerdict(snapshot.score,snapshot.facts.actor).advice+'。'}{palaceVerdict(snapshot.score,snapshot.facts.actor).basis}</p><p className="score-final-equation">加减合计 <b>{snapshot.score.raw}</b> → 上限 <b>{snapshot.score.upper}</b> → 最终 <strong>{snapshot.score.score} 分</strong></p>
 <p>{snapshot.score.raw!==null&&snapshot.score.raw>snapshot.score.upper?'合计超过上限，最终采用上限分。':snapshot.score.raw!==null&&snapshot.score.raw<0?'合计低于0分，最终按0分显示。':'合计未超过上限，最终保留合计分。'}最终分保留一位小数。</p></>}
 </div>}</dialog></>;
}
