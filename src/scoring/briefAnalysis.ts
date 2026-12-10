import type {Chart} from '../domain';
import type {CollectedEvent} from '../chartEventCollection';
import {buildFocusReading,type FocusRow} from './focusReading';
import {palaceVerdict} from './verdict';
import {effectivePurpose,type PurposeId,type PurposeVariant} from './purposes.mjs';

/** The summary and canvas use the same best-direction selection. */
export function bestPalacesForRows(rows:FocusRow[]){
 const native=rows[0]?.calculation.native;
 if(native)return native.analysis.bestIds;
 const usable=rows.filter(r=>r.facts.id!==5&&r.calculation.assessment?.eligibility==='usable'&&(!r.calculation.assessment.specialist||r.calculation.assessment.specialist.status==='candidate')&&palaceVerdict(r.calculation,r.facts.actor).tone==='good');
 const max=Math.max(...usable.map(r=>r.calculation.score!).filter(Number.isFinite));
 return usable.filter(r=>r.calculation.score===max).map(r=>r.facts.id).sort((a,b)=>a-b);
}

/** qfdk overallDeep inspired the presentation order only; all judgments use our existing rules. */
export function buildBriefAnalysis(chart:Chart,rows:FocusRow[],events:CollectedEvent[],purpose:PurposeId,variant:PurposeVariant){
 const native=rows[0]?.calculation.native;
 if(native){const a=native.analysis,bestPalaces=bestPalacesForRows(rows),bestDirections=bestPalaces.map(id=>{const p=chart.palaces.find(p=>p.id===id)!,r=rows.find(r=>r.facts.id===id)!;return {id,place:p.direction+'（'+p.name+'）',grade:r.calculation.native!.palace.grade};});return {purposeName:(a.system==='qfdk'?'qfdk · ':'ocean · ')+a.purposeName,chiefText:`值符：${chart.chiefStar}；值使：${chart.chiefDoor}`+(a.questionScore===undefined?'':` · 整件事指数 ${a.questionScore} · ${a.overallGrade}`),overall:a.overall,directionText:'',bestDirections,bestPalaces,suggestions:[...a.focus,...events.filter(e=>e.type==='pattern').slice(0,2).map(e=>e.description)]};}
 const goal=effectivePurpose(purpose,variant),focus=buildFocusReading(rows,purpose,variant);
 const bestIds=bestPalacesForRows(rows),best=bestIds.map(id=>rows.find(r=>r.facts.id===id)!);
 const place=(id:number)=>{const p=chart.palaces.find(p=>p.id===id);return p?`${p.direction}（${p.name}）`:'落宫未明';};
 const chief=chart.palaces.find(p=>p.currentStar===chart.chiefStar||chart.chiefStar==='天禽'&&p.currentStar==='天芮');
 const envoy=chart.palaces.find(p=>p.currentDoor===chart.chiefDoor);
 const chiefText=`值符：${chart.chiefStar} · ${chief?chief.id+'宫（'+chief.name[0]+'）':'落宫未明'}；值使：${chart.chiefDoor} · ${envoy?envoy.id+'宫（'+envoy.name[0]+'）':'落宫未明'}`;
 const bestDirections=best.map(r=>({id:r.facts.id,place:place(r.facts.id),grade:palaceVerdict(r.calculation,r.facts.actor).label}));
 const governing=[chief,envoy].map(p=>rows.find(r=>r.facts.id===p?.id));
 const focal=rows.filter(r=>focus.palaceIds.includes(r.facts.id));
 const incomplete=governing.some(r=>!r||r.calculation.assessment?.eligibility==='incomplete')||focal.some(r=>r.calculation.assessment?.eligibility==='incomplete');
 const limited=focal.some(r=>r.calculation.assessment?.eligibility!=='usable');
 const tones=governing.map(r=>r?palaceVerdict(r.calculation,r.facts.actor).tone:'neutral');
 const specialist=rows.some(r=>r.calculation.assessment?.specialist);
 const focalAdverse=focal.some(r=>(r.calculation.assessment?.specialist?.adverse.length||0)>0);
 const observation=rows.every(r=>r.calculation.assessment?.specialist?.status==='observation');
 const overall=specialist?(observation?'宜守，先按专项对象和关系判断，本项不以最高分指定方位。':incomplete?'宜守，专项判断还有具体缺项，先补齐所列条件。':focalAdverse?'宜守，专项重点有明确不利项，先处理所列问题。':best.length?'宜进，已有符合本次取用条件的候选，可比较时机与行动安排。':'宜守，本时尚无条件齐备的专项候选；这不表示其他事项都不宜。'):incomplete?'宜守，值符、值使或事项重点宫条件尚缺，先补齐再推进。':limited?'宜守，事项重点宫受制或助力不足，先落实条件，不宜冒进。':tones.includes('bad')?'宜守，值符或值使所在宫有阻力，先处理制约。':best.length&&tones.every(t=>t==='good')?'宜进，值符值使俱有助力，可按本次事项稳步推进。':'宜守，整体助力平平，按部就班，不宜冒进。';
 const directionText=best.length?best.map(r=>place(r.facts.id)+' · '+palaceVerdict(r.calculation,r.facts.actor).label).join('、')+(best.length>1?'（并列）':''):'本盘暂无适合本次事项的有利方位，宜另择时机。';
 const suggestions=[focus.lead];
 if(best.length){
  const r=best[0],support=r.calculation.assessment!.formations.filter(f=>f.effective>0).slice(0,2).map(f=>f.name.replace(/〔[^〕]*〕/g,''));
  suggestions.push(`${best.length>1?'并列方位中，':''}${r.facts.direction}有${r.facts.door}、${r.facts.star}、${r.facts.deity}${support.length?'，并见'+support.join('、'):''}。${focus.palaceIds.length&&!focus.palaceIds.includes(r.facts.id)?'先落实上述重点宫条件，再借此方助力。':'可结合本次事项稳步安排。'}`);
 }
 const cautions=[...new Set(events.filter(e=>e.type==='pattern'&&e.kind==='bad').map(e=>e.name))].slice(0,2);
 if(cautions.length)suggestions.push(`本盘见${cautions.join('、')}，所涉宫位宜先处理制约。`);
 return {purposeName:goal.name,chiefText,overall,directionText,bestDirections,bestPalaces:best.map(r=>r.facts.id),suggestions};
}
