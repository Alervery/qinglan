import {computeChart, earthPlate, mod, solarAt} from '../engine';
import {branches, jiazi, palaces as fixedPalaces, ring, stems} from '../knowledge';
import {solarBoundary, type TimeOptions, type TimeEvidence} from '../timeBasis';
import dailyCharts from './dailyCharts.json';

export type ChartFamily = 'hour' | 'day' | 'month' | 'year';
export type ChartAuthor = 'A' | 'B';
export interface MethodSource {
  id: string; bookId: ChartAuthor | 'project'; bookTitle: string; author: string;
  pdfPage?: number; printedPage?: string; mdAnchor: string; note?: string;
}
export interface MethodPalace {
  id: number; name: string; direction: string; element: string;
  star?: string; door?: string; deity?: string; earth?: string; heaven?: string;
  residentStem?: string; whiteStar?: number; sourceCircled?: boolean;
  raw?: string; missing?: string[];
}
export interface MethodChartRequest {
  kind: ChartFamily; author: ChartAuthor; instant: number;
  timeOptions?: TimeOptions; dayPolicy?: '23' | '00';
}
export interface MethodChartResult {
  status: 'ready' | 'partial' | 'unsupported'; kind: ChartFamily; author: ChartAuthor;
  method: string; instant: string; pillars: string[]; calendarBasis: string;
  timeBasis?: TimeEvidence;
  period: {ganZhi: string; year?: number; month?: number; leapMonth?: boolean};
  yang?: boolean; ju?: number; yuan?: string; xun?: string; xunStem?: string;
  chiefStar?: string; chiefDoor?: string; happyPalace?: number;
  palaces: MethodPalace[]; sources: MethodSource[]; missing: string[]; notes: string[];
}

const titles = {A: '奇门遁甲开运实务', B: '奇门遁甲新述'};
const authors = {A: '余胜唐', B: '费秉勋'};
const sequence = [...'戊己庚辛壬癸丁丙乙'];
const gods = ['值符', '螣蛇', '太阴', '六合', '白虎', '玄武', '九地', '九天'];
const host = (id: number) => id === 5 ? 2 : id;
const DAY = 86400000;
const BJT = 28800000;
const source = (bookId: ChartAuthor, pdfPage: number, printedPage: string, note?: string): MethodSource => ({
  id: `${bookId}-METHOD-${pdfPage}`, bookId, bookTitle: titles[bookId], author: authors[bookId], pdfPage, printedPage,
  mdAnchor: `PDF ${bookId === 'A' ? 'spread' : 'page'} ${String(pdfPage).padStart(3, '0')}`, ...(note ? {note} : {}),
});
const position = (id: number): MethodPalace => {
  const p = fixedPalaces.find(p => p.id === id)!;
  return {id, name: p.name, direction: p.direction, element: p.element};
};
const clean = (text: string | null | undefined) => text && !/不清|缺字|未清|\[|\?/.test(text) ? text : undefined;

function base(request: MethodChartRequest): MethodChartResult {
  if (!Number.isFinite(request.instant)) throw new Error('起盘时刻无效');
  if (!['A', 'B'].includes(request.author)) throw new Error('请指定余书 A 或费书 B，不能混合作者');
  if (!['hour', 'day', 'month', 'year'].includes(request.kind)) throw new Error('盘类无效');
  const c = computeChart(request.instant, request.dayPolicy || '23', request.instant, undefined, request.timeOptions);
  return {
    status: 'unsupported', kind: request.kind, author: request.author, method: '', ...(c.timeBasis ? {timeBasis: c.timeBasis} : {}),
    instant: new Date(request.instant).toISOString(), pillars: [...c.pillars],
    calendarBasis: c.timeBasis?.solar ? '实际时刻定节气和年月柱；所选真太阳时定日时柱' : `标准北京时间；${request.dayPolicy || '23'}时换日`,
    period: {ganZhi: c.pillars[{year: 0, month: 1, day: 2, hour: 3}[request.kind]]},
    palaces: [], sources: [], missing: [], notes: [],
  };
}

/** The same physical rotating-board operation is reused; its control pillar and ju come from each author's own method. */
function rotatingBoard(ju: number, yang: boolean, controlPillar: string) {
  const earth = earthPlate(ju, yang);
  const index = jiazi.indexOf(controlPillar);
  if (index < 0) throw new Error('盘的干支无效');
  const xun = jiazi[Math.floor(index / 10) * 10];
  const xunStem = sequence[Math.floor(index / 10)];
  const original = Number(Object.keys(earth).find(key => earth[Number(key)] === xunStem));
  const origin = host(original);
  const controlStem = controlPillar[0] === '甲' ? xunStem : controlPillar[0];
  const target = host(Number(Object.keys(earth).find(key => earth[Number(key)] === controlStem)));
  const starShift = ring.indexOf(target) - ring.indexOf(origin);
  const doorTarget = host(mod(original - 1 + (yang ? 1 : -1) * (index % 10), 9) + 1);
  const doorShift = ring.indexOf(doorTarget) - ring.indexOf(origin);
  const palaces = fixedPalaces.map(p => {
    if (p.id === 5) return {...position(5), earth: earth[5], star: '天禽本位'};
    const dest = ring.indexOf(p.id);
    const starOrigin = ring[mod(dest - starShift, 8)];
    const doorOrigin = ring[mod(dest - doorShift, 8)];
    return {
      ...position(p.id), earth: earth[p.id], heaven: earth[starOrigin],
      ...(starOrigin === 2 ? {residentStem: earth[5]} : {}),
      star: fixedPalaces.find(p => p.id === starOrigin)!.star,
      door: fixedPalaces.find(p => p.id === doorOrigin)!.door,
      deity: gods[mod((dest - ring.indexOf(target)) * (yang ? 1 : -1), 8)],
    };
  });
  return {palaces, xun, xunStem, chiefStar: fixedPalaces.find(p => p.id === origin)!.star, chiefDoor: fixedPalaces.find(p => p.id === origin)!.door};
}

function addWhiteStars(board: MethodPalace[], center: number) {
  const flight = [5, 6, 7, 8, 9, 1, 2, 3, 4];
  return board.map(p => ({...p, whiteStar: mod(center - 1 + flight.indexOf(p.id), 9) + 1}));
}

function solarYear(request: MethodChartRequest, pillar: string) {
  const year = new Date(request.instant + BJT).getUTCFullYear();
  const standard = jiazi[mod(year - 1984, 60)];
  return standard === pillar ? year : year - 1;
}

function feiYear(request: MethodChartRequest, result: MethodChartResult): MethodChartResult {
  const year = solarYear(request, result.pillars[0]);
  const yuanIndex = mod(Math.floor((year - 1864) / 60), 3);
  const ju = [1, 4, 7][yuanIndex];
  const board = rotatingBoard(ju, false, result.pillars[0]);
  const cycleStart = 1864 + Math.floor((year - 1864) / 60) * 60;
  const center = mod(ju - 1 - (year - cycleStart), 9) + 1;
  return {...result, ...board, status: 'ready', method: 'fei-year-rotating',
    period: {ganZhi: result.pillars[0], year}, yang: false, ju, yuan: ['上元', '中元', '下元'][yuanIndex],
    palaces: addWhiteStars(board.palaces, center),
    sources: [source('B', 264, '255', '定局、值符随年干、值使随年支逆飞'), source('B', 265, '256', '1864上元、1924中元、1984下元、2044上元'), source('B', 266, '257', '1990年庚午阴七局例'), source('B', 267, '258', '年家紫白逐年逆退、逐宫顺布')],
    notes: ['年干支边界沿用本项目实际立春口径。', '天蓬等奇门九星与一白等年家紫白分列，不能互相替代。', '中五地盘干保留；转盘寄宫沿用本项目中五起寄坤、天禽随芮预设。'],
  };
}

function feiMonth(request: MethodChartRequest, result: MethodChartResult): MethodChartResult {
  const lunar = solarAt(request.instant).getLunar();
  const year = lunar.getYear();
  const month = Math.abs(lunar.getMonth());
  result.period = {ganZhi: '', year, month, leapMonth: lunar.getMonth() < 0};
  result.sources = [source('B', 268, '259', '甲己年支分元的后段说明'), source('B', 269, '260', '1990年农历五月壬午、阴一局例'), source('B', 270, '261', '月家紫白例')];
  if (lunar.getMonth() < 0) return {...result, method: 'fei-month-rotating', missing: ['已读月家原文没有明确闰月如何编号，不能擅自将闰月当下一月或重复上月。']};
  const yearIndex = mod(year - 1984, 60);
  const founderIndex = mod(yearIndex - (yearIndex % 10) % 5, 60);
  const founderBranch = founderIndex % 12;
  const ju = [2, 5, 8, 11].includes(founderBranch) ? 1 : [0, 3, 6, 9].includes(founderBranch) ? 7 : 4;
  const monthStem = stems[mod((yearIndex % 10 % 5) * 2 + 2 + month - 1, 10)];
  const monthPillar = monthStem + branches[(month + 1) % 12];
  const board = rotatingBoard(ju, false, monthPillar);
  const yearBranch = yearIndex % 12;
  const firstWhite = [2, 5, 8, 11].includes(yearBranch) ? 2 : [0, 3, 6, 9].includes(yearBranch) ? 8 : 5;
  const center = mod(firstWhite - month, 9) + 1;
  return {...result, ...board, status: 'ready', method: 'fei-month-rotating',
    period: {ganZhi: monthPillar, year, month, leapMonth: false}, yang: false, ju,
    calendarBasis: result.calendarBasis + '；月家盘另依书中农历年月序，不能用节气月柱代替农历月序。',
    palaces: addWhiteStars(board.palaces, center),
    notes: ['原印第259页首段有“甲、乙”和四季“兑七”的异文；此实现采用同页后段的甲、己及四孟一、四仲七、四季四，且与第260页1990五月例一致。异文保留，不改写原文。', '月份依原书农历月序；输入时刻的四柱仍独立保留。', '天蓬等奇门九星与一白等月家紫白分列。', '中宫与寄干采用本项目转盘预设，主干与寄干分列。'],
  };
}

function solstices(instant: number) {
  const year = new Date(instant + BJT).getUTCFullYear();
  const list = new Map<number, {time: number; yang: boolean}>();
  for (const y of [year - 1, year, year + 1]) {
    const table = solarAt(Date.UTC(y, 6, 1) - BJT).getLunar().getJieQiTable();
    for (const key of ['冬至', '夏至', 'DONG_ZHI']) {
      const solar = table[key];
      if (!solar) continue;
      const time = Date.parse(solar.toYmdHms().replace(' ', 'T') + '+08:00');
      list.set(time, {time, yang: key !== '夏至'});
    }
  }
  return [...list.values()].sort((a, b) => a.time - b.time);
}

function dailyYang(request: MethodChartRequest) {
  const anchors = solstices(request.instant).map(s => {
    if (request.author === 'B') return s;
    const wall = new Date(s.time + BJT);
    const midnight = Date.UTC(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate()) - BJT;
    // Boundary anchors can lie just outside the app's input year range.
    const day = solarAt(midnight + 12 * 3600000).getLunar().getDayInGanZhiExact2();
    let delta = mod(-jiazi.indexOf(day), 60);
    if (delta >= 30) delta -= 60;
    const effectiveStart = midnight + delta * DAY - (request.dayPolicy === '00' ? 0 : 3600000);
    return {time: request.timeOptions?.solar ? solarBoundary(effectiveStart, effectiveStart, request.timeOptions) : effectiveStart, yang: s.yang};
  });
  return anchors.filter(a => a.time <= request.instant).sort((a, b) => b.time - a.time)[0]?.yang ?? true;
}

function daily(request: MethodChartRequest, result: MethodChartResult): MethodChartResult {
  const yang = dailyYang(request);
  const day = result.pillars[2];
  const row = dailyCharts.find(row => row.author === request.author && row.day === day && row.season === (yang ? 'winter' : 'summer'));
  if (!row) return {...result, missing: ['已核日盘表中没有本日记录。']};
  const missing = [...row.issues];
  const palaces = row.cells.map(cell => {
    const star = clean(cell.star), door = clean(cell.door);
    const gaps = [!star ? '九星原字未明' : '', cell.id !== 5 && !door ? '八门原字未明' : ''].filter(Boolean);
    if (gaps.length) missing.push(`${position(cell.id).name}：${gaps.join('、')}`);
    return {...position(cell.id), ...(star ? {star} : {}), ...(door ? {door} : {}),
      ...('raw' in cell && typeof cell.raw === 'string' ? {raw: cell.raw} : {}), ...(request.author === 'A' ? {sourceCircled: cell.circled} : {}),
      ...(gaps.length ? {missing: gaps} : {})};
  });
  return {...result, status: missing.length ? 'partial' : 'ready', method: request.author === 'A' ? 'yu-daily-120' : 'fei-daily-120',
    yang, period: {ganZhi: day}, happyPalace: row.happyPalace ?? undefined, palaces, missing,
    sources: [source(request.author, row.page, row.printedPage, '2026-10-24已核原图的日盘逐宫转录'), source(request.author, request.author === 'A' ? 103 : 271, request.author === 'A' ? '204—208' : '262—271', '日盘方法与时盘有别')],
    calendarBasis: result.calendarBasis + (request.author === 'A' ? '；按最接近冬至/夏至的甲子日换遁。' : '；按实际冬至/夏至交接换遁。'),
    notes: ['仅返回本作者日家盘实际的八门、太乙等九星和喜神；没有时家天地盘干和八神，不补造局数。', '原图圈门只作为sourceCircled来源标记，不自动转换成AI吉凶。', ...(request.author === 'A' ? ['采用作者明确使用的120日盘；搬家例中的360局日盘属于另一取法，本工具不把两者混用。'] : []), ...(missing.length ? ['原图缺字、重复卦圈等问题逐项保留，不按通用算法填补作者表。'] : [])],
  };
}

function yuPeriodExample(request: MethodChartRequest, result: MethodChartResult): MethodChartResult {
  const lunar = solarAt(request.instant).getLunar();
  const year = request.kind === 'year' ? solarYear(request, result.pillars[0]) : lunar.getYear();
  const month = Math.abs(lunar.getMonth());
  const isYear = request.kind === 'year';
  result.method = isYear ? 'yu-year-book-example' : 'yu-month-book-example';
  result.period = {ganZhi: isYear ? result.pillars[0] : result.pillars[1], year, ...(isYear ? {} : {month})};
  result.sources = [source('A', 81, isYear ? '160' : '161', '1998年搬家例盘及同页正文')];
  if (year !== 1998 || (!isYear && (month !== 9 || lunar.getMonth() < 0))) return {...result,
    missing: [`余书已读资料提供1998戊寅年阴二局及该年农历九月壬戌月阴二局例盘，但未给出可外推到本${isYear ? '年' : '月'}的完整定局表。不能借用费书方法冒充余书。`],
  };
  if (isYear) return {...result, status: 'partial', yang: false, ju: 2, yuan: '下元',
    palaces: [{...position(6), star: '天冲', door: '休门', deity: '九地', heaven: '乙', earth: '癸'}],
    missing: ['只提供正文明确的乾宫事实；年盘图另有缺字和图文差异，其余宫位不凭算法补造。'],
    notes: ['此结果是1998戊寅年原书例盘，不是余书通用年盘算法。'],
  };
  const ids = [4, 9, 2, 3, 5, 7, 8, 1, 6];
  const sky = [...'庚戊壬丙丁癸乙辛己'];
  const earth = [...'丙庚戊乙丁壬辛己癸'];
  const stars = ['天英', '天芮', '天柱', '天辅', '天禽本位', '天心', '天冲', '天任', '天蓬'];
  const doors = ['景门', '死门', '惊门', '杜门', '', '开门', '伤门', '生门', '休门'];
  const gods = ['六合', '太阴', '螣蛇', '勾陈', '', '值符', '朱雀', '九地', '九天'];
  return {...result, status: 'partial', yang: false, ju: 2, yuan: '下元', period: {ganZhi: '壬戌', year, month: 9},
    palaces: ids.map((id, i) => ({...position(id), earth: earth[i], ...(id === 5 ? {star: stars[i]} : {heaven: sky[i], star: stars[i], door: doors[i], deity: gods[i]})})),
    missing: ['原例没有将天盘主干和随芮寄干分别标出，不能从单一格抄写推断寄干身份。'],
    notes: ['只复现1998农历九月原书例盘。原例使用勾陈、朱雀等作者八神名称，不替换成另一神系。'],
  };
}

export function generateMethodChart(request: MethodChartRequest): MethodChartResult {
  const result = base(request);
  if (request.kind === 'hour') {
    const c = computeChart(request.instant, request.dayPolicy || '23', request.instant, undefined, request.timeOptions);
    return {...result, status: 'ready', method: 'qinglan-current-hour', yang: c.yang, ju: c.ju, yuan: c.yuan,
      xun: c.xun, xunStem: c.xunStem, chiefStar: c.chiefStar, chiefDoor: c.chiefDoor,
      palaces: c.palaces.map(p => ({...position(p.id), earth: p.earth,
        ...(p.id === 5 ? {star: '天禽本位'} : {star: p.currentStar, door: p.currentDoor, deity: p.deity, heaven: p.heaven}),
        ...(p.residentStem ? {residentStem: p.residentStem} : {})})),
      sources: [{id: 'QINGLAN-METHOD-HOUR', bookId: 'project', bookTitle: '青岚当前时家排盘预设', author: '项目', mdAnchor: 'src/engine.ts'}],
      notes: ['复用现有时家排盘；不是另一个作者流派的独立校验盘。此工具不返回机械评分或综合断语。'],
    };
  }
  if (request.kind === 'day') return daily(request, result);
  if (request.author === 'B') return request.kind === 'year' ? feiYear(request, result) : feiMonth(request, result);
  return yuPeriodExample(request, result);
}

export const chartMethodCatalog = [
  {kind: 'hour', author: 'A', method: 'qinglan-current-hour', label: '项目现有时家预设', coverage: '1901—2099'},
  {kind: 'day', author: 'A', method: 'yu-daily-120', label: '余书120日盘', coverage: '冬夏各60盘原图转录'},
  {kind: 'day', author: 'B', method: 'fei-daily-120', label: '费书120日家盘', coverage: '冬夏各60盘原图转录'},
  {kind: 'year', author: 'B', method: 'fei-year-rotating', label: '费书年家奇门', coverage: '上中下元定局及年家紫白'},
  {kind: 'month', author: 'B', method: 'fei-month-rotating', label: '费书月家奇门', coverage: '常规农历月；闰月取法缺项'},
  {kind: 'year', author: 'A', method: 'yu-year-book-example', label: '余书1998年盘例', coverage: '仅戊寅年原文明确宫位'},
  {kind: 'month', author: 'A', method: 'yu-month-book-example', label: '余书1998九月盘例', coverage: '仅原书壬戌月例盘'},
] as const;
