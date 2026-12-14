import {deityHasWonderDoor} from './deityClassification';
import {plainCanvasText} from './canvasEmoji';
import {jadeDoorForChart} from './jadeDoor';
import {guiNetPosition} from './guiNet';
import {doorPalaceRelation} from './doorPalaceRelation';
import {starSeason, branchElements} from './starSeason';
import {starPolarity} from './starPalacePolarity';
import {stemAddition} from './stemAddition';
import {lookup, functionText} from './knowledgeBase/readerIndex';
import {extensionDisplayCells} from './extensionLayout';
import {lifeStages} from './lifeStages';
import {traditionalClass} from './traditionalClasses';

import type {CanvasDesign} from './canvasModel';
import type {WordCard} from './CanvasWordCard';
import type {CanvasMode, ChartPresentation} from './canvasPresentation';
export type WordHit = {target: EventTarget; clientX: number; clientY: number};
interface HitContext {
  presentation: ChartPresentation;
  canvasMode: CanvasMode;
  localActor: 'client' | 'master';
  lifeStem: string;
  design: CanvasDesign;
  setWordCard: (card: WordCard) => void;
}
export function showCanvasWord(e: WordHit, {presentation, canvasMode, localActor, lifeStem, design, setWordCard}: HitContext) {
  const {chart, monthContext, hourStem, effectiveHourStem, earthHourPalace, skyHourPalace} = presentation;
  const clicked = e.target as Element;
  const palaceAttributes = [
    'data-cell-palace',
    'data-event-palace',
    'data-condition-palace',
    'data-addition-palace',
    'data-square-palace',
    'data-door-palace',
    'data-net-palace',
    'data-hour-palace',
    'data-jade-door',
    'data-season-palace',
    'data-return-palace',
    'data-deity-palace'
  ];
  const place = clicked.closest(palaceAttributes.map((key) => '[' + key + ']').join(','));
  const actualPalace = place && palaceAttributes.map((key) => place.getAttribute(key)).find(Boolean);
  const openWord = (card: WordCard) => setWordCard({...card, ...(actualPalace ? {palaceId: Number(actualPalace)} : {})});
  const classTag = clicked.closest('[data-traditional-owner]');
  const deityName =
    classTag?.getAttribute('data-traditional-owner') ||
    clicked.closest('[data-term-name]')?.getAttribute('data-term-name') ||
    '';
  const deityBinding = (classTag || clicked).closest('[data-ring-binding]')?.getAttribute('data-ring-binding');
  if (deityBinding === 'deity') {
    const c = traditionalClass(
      deityName,
      'deity',
      localActor,
      chart.pillars[1]?.[1],
      deityHasWonderDoor(chart.palaces.find((p) => p.deity === deityName))
    );
    if (c) {
      openWord({
        name: deityName + '〔八神〕',
        brief: c.label + '。' + c.note,
        x: Math.max(8, Math.min(e.clientX + 10, innerWidth - 340)),
        y: Math.max(12, Math.min(e.clientY + 10, innerHeight - 360))
      });
      return;
    }
  }
  const badge = clicked.closest('[data-canvas-event]');
  if (badge) {
    const name = badge.querySelector('text')?.getAttribute('data-term-name') || badge.getAttribute('data-canvas-event') || '';
    openWord({
      name,
      brief: (badge.querySelector('title')?.textContent || '') + '\n' + (functionText(name) || ''),
      x: Math.min(e.clientX + 12, window.innerWidth - 280),
      y: Math.min(e.clientY + 12, window.innerHeight * 0.18)
    });
    return;
  }
  const returnBadge = clicked.closest('[data-return-relation]');
  const returnName = returnBadge?.getAttribute('data-return-relation');
  if (returnName) {
    openWord({
      name: returnName,
      brief: returnBadge?.querySelector('title')?.textContent || functionText(returnName) || '',
      x: Math.min(e.clientX + 12, window.innerWidth - 280),
      y: Math.min(e.clientY + 12, window.innerHeight * 0.18)
    });
    return;
  }
  const el =
    clicked.closest('[data-term-name]') ||
    clicked.closest('text') ||
    clicked.closest('tspan') ||
    (clicked.tagName.toLowerCase() === 'rect' ? clicked.parentElement?.querySelector('text') : null);
  if (!el) return;
  const name = (el.getAttribute('data-term-name') || el.getAttribute('data-canvas-plain-text') || plainCanvasText(el)).trim();
  const jadeLabel = el.closest('[data-jade-door]');
  if (jadeLabel) {
    const v = jadeDoorForChart(chart).find((v) => v.palace.id === Number(jadeLabel.getAttribute('data-jade-door')))!;
    openWord({
      name: '玉女守门',
      brief: `本旬值使${chart.chiefDoor} → ${v.palace.name}·${v.palace.direction}；同宫地盘${v.palace.earth} → ${v.status === 'matched' ? '条件成立' : '待核'}。\n${v.conditions.map((c) => c.input + '：' + c.value + '；' + c.reason).join('\n')}\n${functionText('玉女守门')}`,
      x: Math.min(e.clientX + 12, window.innerWidth - 280),
      y: Math.min(e.clientY + 12, window.innerHeight * 0.18)
    });
    return;
  }
  const netLabel = el.closest('[data-gui-net]');
  if (netLabel) {
    const p = chart.palaces.find((p) => p.id === Number(netLabel.getAttribute('data-net-palace')));
    if (p) {
      const v = guiNetPosition(p)!;
      openWord({
        name: v.label,
        teachingName: '天网',
        brief: `${v.resident ? '寄癸参考（原中五随天禽寄宫，不替代主干）' : '天盘主干癸条件成立'}。\n落宫：${p.name}·${p.direction}，固定宫数${p.id}。\n高低参考：${v.band}。\n演义该段注低高分段和八九取用有交错，宫数／尺属术数比喻。；不按越大越凶排序。\n${functionText('天网')}\n${functionText('癸')}`,
        x: Math.min(e.clientX + 12, window.innerWidth - 280),
        y: Math.min(e.clientY + 12, window.innerHeight * 0.18)
      });
      return;
    }
  }
  const doorLabel = el.closest('[data-door-control]');
  if (doorLabel) {
    const p = chart.palaces.find((p) => p.id === Number(doorLabel.getAttribute('data-door-palace')));
    if (p) {
      const v = doorPalaceRelation(p);
      openWord({
        name: v.label,
        teachingName: v.doorControls ? '门迫' : '宫制门',
        brief: `本宫：${p.name}·${p.direction}。\n本局门：${p.currentDoor}，自身${v.doorElement}；固定宫：${v.palaceElement}。\n方向：${v.relation}。\n${v.doorControls ? '门' + v.doorElement + '克宫' + v.palaceElement + '，所选口径门迫。' : '宫' + v.palaceElement + '克门' + v.doorElement + '，所选法窍口径宫迫；不是门克宫的门迫。'}\n${functionText(v.doorControls ? '门迫' : '宫制门')}\n这里只判五行关系，门不改变自身五行；先读克向再读格名，仍须结合具体事项看影响。`,
        x: Math.min(e.clientX + 12, window.innerWidth - 280),
        y: Math.min(e.clientY + 12, window.innerHeight * 0.18)
      });
      return;
    }
  }
  const seasonLabel = el.closest('[data-star-season]');
  if (seasonLabel) {
    const star = seasonLabel.getAttribute('data-season-star')!;
    const proof = starSeason(star, monthContext.branch);
    if (proof) {
      openWord({
        name: star + '·月令' + proof.state,
        teachingName: star,
        brief: `星：${star}，自身${proof.element}；${starPolarity(star)}。\n传统本性：${traditionalClass(star, 'star')?.label || '另核'}。\n月令：${monthContext.pillar}，${proof.monthBranch}月${proof.monthElement}。\n交节区间：${monthContext.startName} ${monthContext.start} 至 ${monthContext.endName} ${monthContext.end}（北京时间，不含终点）。\n关系：${proof.relation} → 月令${proof.state}。\n${canvasMode === 'base' ? '本位模式采用固定的示例日期。' : canvasMode === 'teach' ? '教学月令取参考公历日期，不由手选时柱决定。' : '按本盘时刻取节气月。'}\n所选九星口径：星生月旺、同类相、星克月休、月生星废、月克星囚。辰戌丑未按整个月支属土，不混四季末十八日口径。\n十二月支参考（按本星五行）：${[...'寅卯辰巳午未申酉戌亥子丑'].map((b) => b + '月' + branchElements[b] + '→' + starSeason(star, b)!.state).join('；')}。\n看九星时，合看星的传统性质、当月旺衰和同宫格局。`,
        x: Math.min(e.clientX + 12, window.innerWidth - 280),
        y: Math.min(e.clientY + 12, window.innerHeight * 0.18)
      });
      return;
    }
  }
  const addition = el.closest('[data-stem-addition]');
  if (addition) {
    const id = Number(addition.getAttribute('data-addition-palace'));
    const p = chart.palaces.find((p) => p.id === id);
    if (p) {
      const pair = stemAddition(p)!;
      const proof = p.results
        .filter((r) => r.status === 'matched' && (r.ruleId.startsWith('pair:') || r.ruleId.startsWith('role:')))
        .map((r) => r.name + '：' + r.conditions.map((c) => c.input + '；' + c.value + '；' + c.reason).join('。'))
        .join('\n');
      const brief = `本宫：${p.name}·${p.direction}\n结构：${pair.pairLabel}；寄干${p.residentStem || '无'}单列。\n模式：${canvasMode === 'base' ? '冻结参考，未作为当前格局判定' : '本局条件'}。\n四柱身份：${chart.pillars.join('／')}。${canvasMode === 'teach' ? '教学年、月、日来自参考日期，时柱手选。' : ''}\n格名：${pair.patterns.join('、') || '本组天盘、地盘干未见所列格局成立'}\n${canvasMode !== 'base' && pair.guidance ? pair.guidance + '\n' : ''}${proof}\n\n${pair.patterns
        .flatMap((n) => {
          const text = functionText(n);
          return text ? [n + '\n' + text] : [];
        })
        .join('\n\n')}\n\n${functionText('加')}`;
      openWord({
        name: canvasMode !== 'base' && pair.guidance ? pair.label : pair.pairLabel,
        teachingName: '加',
        brief,
        x: Math.min(e.clientX + 12, window.innerWidth - 280),
        y: Math.min(e.clientY + 12, window.innerHeight * 0.18)
      });
      return;
    }
  }
  const short: Record<string, string> = {
    '时干·定位': `时干${hourStem}按地盘${effectiveHourStem}在${earthHourPalace?.name}的位置定位值符星。`,
    '时干·落点': `时干${hourStem}在本局天盘落${skyHourPalace?.name}${skyHourPalace?.residentStem === effectiveHourStem ? '，通过寄干显示' : ''}。不是永久方位。`,
    值符星: `本参考旬的领头星是${chart.chiefStar}，不是八神值符。${chart.trace[2]}。${chart.trace[3]}`,
    值使门: `本参考旬的领头门是${chart.chiefDoor}。${chart.trace[4]}。本位绘图只标身份，演示与实时才显示实际落宫。`,
    休门: '传统象意：休息、安静、恢复。',
    生门: '传统象意：生长、财帛、机会。',
    伤门: '传统象意：损伤、竞争、捕猎。',
    杜门: '传统象意：阻隔、隐蔽、封闭。',
    景门: '传统象意：文书、名声、表现。',
    死门: '传统象意：终止、丧事、刑罚。',
    惊门: '传统象意：惊扰、口舌、诉讼。',
    开门: '传统象意：开启、工作、机会。',
    木: '五行之一。此角标表示名词自身的木属性，不表示吉凶。',
    火: '五行之一。此角标表示名词自身的火属性，不表示吉凶。',
    土: '五行之一。此角标表示名词自身的土属性，不表示吉凶。',
    金: '五行之一。此角标表示名词自身的金属性，不表示吉凶。',
    水: '五行之一。此角标表示名词自身的水属性，不表示吉凶。'
  };
  const scope = el.closest('[data-ring-system]')?.getAttribute('data-ring-system');
  if (scope === 'lifeStages' && lifeStages.some((stage) => stage === name)) {
    const n = extensionDisplayCells(design.rings.find((r) => r.system === 'lifeStages')!).indexOf(name);
    const branch =
      n >= 0 ? ['午', '未', '申', '酉', '戌', '亥', '子', '丑', '寅', '卯', '辰', '巳'][Math.floor(n / 2)] : '待核';
    openWord({
      name: name + '〔十二长生〕',
      brief:
        `参考天干${lifeStem} → ${branch}支 → ${name}。阳顺阴逆，土随火；阶段是所选干与支的关系，不是支位固定属性。\n` +
        (functionText(name + '〔十二长生〕') || functionText('十二长生')),
      x: e.clientX,
      y: e.clientY
    });
    return;
  }
  const deityScope = el.closest('[data-ring-binding="deity"]');
  const qualified = name.endsWith('〔生肖〕')
    ? name
    : scope === 'fourSymbols'
      ? name + '〔四象〕'
      : deityScope
        ? name === '值符'
          ? '八神值符'
          : name + '〔八神〕'
        : scope === 'monthGeneral'
          ? name + '〔月将〕'
          : scope === 'heavenGeneral'
            ? name + '〔十二天将〕'
            : scope === 'jianchu'
              ? name + '〔建除〕'
              : name;
  const term = lookup(
    name,
    scope === 'fourSymbols'
      ? '四象'
      : scope === 'monthGeneral'
        ? '十二月将'
        : scope === 'heavenGeneral'
          ? '十二天将'
          : scope === 'jianchu'
            ? '十二建除'
            : '奇门'
  );
  const yuan = /^([上中下])([1-9])$/.exec(name);
  const resident = /^寄([甲乙丙丁戊己庚辛壬癸])$/.exec(name);
  const explanation =
    (el.closest('[data-stem-addition]') ? functionText(name) + '\n\n' + functionText('加') : functionText(qualified)) ||
    (resident
      ? `作用：${resident[1]}是本参考盘中五的干，随天禽寄到天芮所在宫。\n怎么看：与同格主干分开记录，不是多出一种天干。\n限制：寄宫位置会随本局变化，不属于这个方位的固定属性。\n` +
        functionText('寄干')
      : functionText(
          ['天禽·吉星', '天禽·上吉星'].includes(name) ? '天禽' : /^[春夏秋冬]·[木火金水]$/.test(name) ? name[0] : name
        ));
  const brief = explanation
    ? explanation + (name === '值符星' || name === '值使门' ? '\n本盘依据：' + short[name] : '')
    : short[name] ||
      (yuan
        ? `${yuan[1]}元，对应${yuan[2]}局。当前用局须按节气交接和符头判断。局号对应戊的起布宫；三元表可结合九宫循环理解。`
        : term?.brief || '这是自定义内容或布局标记，尚无对应释义。');
  openWord({
    name: qualified,
    brief,
    x: Math.min(e.clientX + 12, window.innerWidth - 280),
    y: Math.min(e.clientY + 12, window.innerHeight - 200)
  });
}
