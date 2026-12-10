import {describe,it,expect} from 'vitest';
import {computeChart} from '../src/engine';
import {cities,type TimeOptions} from '../src/timeBasis';
import {analyzeOpenSource,qfdkInput,oceanInput,oceanIntent} from '../src/scoring/openSource';
import {buildPalaceReadings} from '../src/PalaceReading';
import {scoreCurrentChart,scoreRange,scoringAiEvidence} from '../src/scoring/runtime';
import {palaceVerdict} from '../src/scoring/verdict';
import {buildBriefAnalysis} from '../src/scoring/briefAnalysis';
import {jieduan} from '../src/scoring/vendor/qfdk/jieduan.mjs';
import {calculateQimenScore,evaluatePalace,buildPolarityMaps} from '../src/scoring/vendor/ocean/qimenScoringEngine.mjs';
import {getYongshenRule} from '../src/scoring/vendor/ocean/qimenYongshenRules.mjs';
const at=Date.parse('2026-10-23T22:05:00+08:00'),chart=computeChart(at);
const options:TimeOptions={solar:false,place:cities[1],scene:'question',reference:'self'};
describe('开源体系独立计算与共盘适配',()=>{
 it('qfdk保留原分及分档，九宫内容和事件来自同一体系',()=>{
  const native=jieduan(qfdkInput(chart,'财运')),a=analyzeOpenSource(chart,'qfdk','wealth','general','client','财运');
  expect(a.palaces).toHaveLength(8);expect(a.bestIds).not.toContain(5);
  const readings=buildPalaceReadings(chart,'wealth','client','general','qfdk','财运');
  for(const p of a.palaces){expect(p.score).toBe(native.jiuGongAnalysis[p.id].score);expect(p.grade).toBe(native.jiuGongAnalysis[p.id].jiXiongText);const r=readings.get(p.id)!;expect(r.score.score).toBe(p.score);expect(palaceVerdict(r.score).label).toBe(p.grade);expect(r.items.every(e=>e.id.startsWith('qfdk:'))).toBe(true);}
  const brief=buildBriefAnalysis(chart,[...readings.values()].map(r=>({facts:r.facts,calculation:r.score})),a.events,'wealth','general');
  expect(brief.purposeName).toContain('qfdk');expect(brief.bestPalaces).toEqual(a.bestIds);
 });
 it('ocean保留整件事指数，单宫能量单独计算，主客与刑墓用上游口径',()=>{
  const intent=oceanIntent(chart,'wealth','stock','master'),palaces=oceanInput(chart,intent),rule=getYongshenRule(intent.category,intent.subcategory),expected=calculateQimenScore({intent,palaces,yongshenRule:rule});
  const a=analyzeOpenSource(chart,'ocean','wealth','stock','master');
  expect(intent.subcategory).toBe('investment_business');expect(a.questionScore).toBe(expected.final_score);
  for(const p of a.palaces){const input=palaces.find(x=>x.index===[4,9,2,3,5,7,8,1,6].indexOf(p.id))!;expect(p.score).toBe(evaluatePalace(input,intent,buildPolarityMaps(expected.polarity_overrides)).energy_score);}
  expect(a.palaces.some(p=>p.score!==a.questionScore)).toBe(true);
  expect(a.events.every(e=>e.id.startsWith('ocean:'))).toBe(true);
  expect(a.overall).not.toMatch(/工程|哈希|置信度|未校准/);
 });
 it('切换体系不改变默认beta计算，范围查询与AI证据保留所选体系',()=>{
  const beta=buildPalaceReadings(chart,'wealth');
  const report=scoreCurrentChart(chart,'client','wealth','general',undefined,{system:'qfdk',qfdkPurpose:'财运'});
  expect(report.directions.every(r=>r.calculation.native?.system==='qfdk')).toBe(true);
  expect(scoringAiEvidence(report).candidates[0].native?.system).toBe('qfdk');
  expect(buildPalaceReadings(chart,'wealth')).toEqual(beta);
  const range=scoreRange({start:at,end:at+4*3600000,timeOptions:options,dayPolicy:'23',actor:'client',system:'ocean'});
  expect(range.windows).toBeGreaterThan(1);expect(range.system).toBe('ocean');expect(range.directions.every(r=>r.calculation.native?.system==='ocean')).toBe(true);
 });
 it('ocean日空与时空、日马与时马按自己的输入口径合并',()=>{
  const c=computeChart(Date.parse('2026-10-27T12:00:00+08:00')),input=oceanInput(c,oceanIntent(c,'other','general','client'));
  expect(input.filter(p=>p.isKong).length).toBeGreaterThanOrEqual(c.palaces.filter(p=>p.voidBranches.length).length);
  expect(input.filter(p=>p.hasMa).length).toBeGreaterThanOrEqual(c.palaces.filter(p=>p.horse).length);
 });
});
