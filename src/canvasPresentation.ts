import type {Chart} from './domain';
import {type CanvasRing, polar} from './canvasModel';
import {solarMonthContext} from './starSeason';
import {termAlignmentReference} from './termAlignment';
import {threeWonderReadingPlate} from './stemClassifications';
import {palaces} from './knowledge';

export type CanvasMode = 'base' | 'teach' | 'demo' | 'live';
export function describeCanvasChart(chart: Chart) {
  const instant = Date.parse(chart.inputTime);
  const monthContext = solarMonthContext(instant);
  const alignment = termAlignmentReference(instant, chart.dayPolicy === '00' ? '00' : '23');
  const hourStem = chart.pillars[3][0];
  const readingPlate = threeWonderReadingPlate(hourStem);
  const readingName = readingPlate === 'heaven' ? '天盘三奇' : '地盘三奇';
  const effectiveHourStem = hourStem === '甲' ? chart.xunStem : hourStem;
  const earthHourPalace = chart.palaces.find((p) => p.earth === effectiveHourStem);
  const skyHourPalace = chart.palaces.find(
    (p) => p.id !== 5 && (p.heaven === effectiveHourStem || p.residentStem === effectiveHourStem)
  );
  return {
    chart,
    monthContext,
    alignment,
    hourStem,
    readingPlate,
    readingName,
    effectiveHourStem,
    earthHourPalace,
    skyHourPalace
  };
}
export type ChartPresentation = ReturnType<typeof describeCanvasChart>;
export function canvasRingState(r: CanvasRing, canvasMode: CanvasMode) {
  return r.fixedKind === 'fourSymbols'
    ? 'fixed'
    : r.system === 'branch' ||
        r.name === '八方位' ||
        r.name === '宫名' ||
        r.name === '四季' ||
        r.name === '二十四节气 · 一气统三'
      ? 'fixed'
      : (r.system === 'jianchu' || r.system === 'heavenGeneral') && canvasMode === 'base'
        ? 'catalog'
        : 'dynamic';
}

export const polygon = (r: number) =>
  Array.from({length: 8}, (_, i) => {
    const p = polar(r, ((i + 0.5) * Math.PI) / 4);
    return `${p.x},${p.y}`;
  }).join(' ');
export const color = {
  mint: ['#eef6e8', '#72975f'],
  ivory: ['#faf8f0', '#a29c80'],
  blue: ['#eef7f6', '#779b98'],
  peach: ['#faf0e8', '#b69b87']
};
export function elementOf(name: string) {
  const n = name.trim().replace(/^寄(?=[甲乙丙丁戊己庚辛壬癸]$)/, '');
  if (!n) return null;
  const direction = (
    {东: '木', 南: '火', 西: '金', 北: '水', 东南: '木', 西南: '土', 西北: '金', 东北: '土'} as Record<string, string>
  )[n];
  if (direction) return direction;
  const branch = (
    {
      子: '水',
      丑: '土',
      寅: '木',
      卯: '木',
      辰: '土',
      巳: '火',
      午: '火',
      未: '土',
      申: '金',
      酉: '金',
      戌: '土',
      亥: '水'
    } as Record<string, string>
  )[n];
  if (branch) return branch;
  const general = (
    {
      神后: '水',
      大吉: '土',
      功曹: '木',
      太冲: '木',
      天罡: '土',
      太乙: '火',
      胜光: '火',
      小吉: '土',
      传送: '金',
      从魁: '金',
      河魁: '土',
      登明: '水'
    } as Record<string, string>
  )[n];
  if (general) return general;
  const p = palaces.find((p) => p.name === n || p.star === n || p.door === n);
  if (p) return p.element;
  return (
    (
      {甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水'} as Record<
        string,
        string
      >
    )[n] || null
  );
}
