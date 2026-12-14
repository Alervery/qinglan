import {eventGrade} from './eventCollectionPresentation';
import {deityHasWonderDoor} from './deityClassification';
import {eventRoleJudgment} from './eventRoleReading';
import {celestialFill, celestialColors} from './canvasCelestial';
import {FixedRingFrame} from './FixedCanvasFrame';
import {CanvasCellName} from './CanvasCellName';
import {type CanvasTypeSettings} from './canvasTypeSettings';
import {cellPaletteElements, paletteMaterials, type CanvasPalette} from './canvasPalette';
import {branchAnimals, stemTitles} from './zodiacDisplay';
import {fourSymbolElements} from './fourSymbols';
import {threeEscape, escapeSpecs} from './threeEscapes';
import {polar, sectorPath, layoutBounds, directionPalaces, type CanvasDesign, type CanvasRing} from './canvasModel';
import {juTable} from './engine';
import {extensionMarker} from './extensionRings';
import {branchLocations} from './extensionPlacement';
import {extensionDisplayCells, mountainCategory, mountainCategoryColors} from './extensionLayout';
import {tombHits} from './threeWondersTomb';
import {tombBranches} from './lifeStages';
import {threeDeception, deceptionGods} from './threeDeceptions';
import {stemPolarityLabel} from './stemClassifications';
import {deityRelativePosition} from './deityPositions';
import {strikeHits} from './strikePunishment';
import {traditionalClass} from './traditionalClasses';

import {memo} from 'react';
import {color, polygon, canvasRingState, elementOf, type CanvasMode, type ChartPresentation} from './canvasPresentation';
const elementColors: Record<string, [string, string]> = {
  木: ['#f1e7dd', '#946d4f'],
  火: ['#fae8e2', '#ad7463'],
  土: ['#f5efdd', '#a18b52'],
  金: ['#f7edcf', '#b08d3e'],
  水: ['#e6f2f8', '#678ea4']
};
interface RingSceneProps {
  presentation: ChartPresentation;
  canvasMode: CanvasMode;
  moving: number | null;
  target: number | null;
  tool: 'select' | 'pan';
  design: CanvasDesign;
  displayRings: CanvasRing[];
  bounds: ReturnType<typeof layoutBounds>;
  palette: CanvasPalette;
  selected: string;
  typeSettings: CanvasTypeSettings;
  showStemAddition: boolean;
  showZodiac: boolean;
  showStemTitles: boolean;
  scale: number;
  localActor: 'client' | 'master';
  localFocusDoors: string[];
}
export const CanvasRingScene = memo(function CanvasRingScene({
  presentation,
  canvasMode,
  moving,
  target,
  tool,
  design,
  displayRings,
  bounds,
  palette,
  selected,
  typeSettings,
  showStemAddition,
  showZodiac,
  showStemTitles,
  scale,
  localActor,
  localFocusDoors
}: RingSceneProps) {
  const {chart, readingPlate, hourStem, effectiveHourStem, earthHourPalace, skyHourPalace} = presentation;
  const ringState = (r: CanvasRing) => canvasRingState(r, canvasMode);
  return (
    <>
      {displayRings.map((r, i) => {
        const {inner, outer} = bounds[i];
        return (
          <g
            key={r.id}
            data-ring-id={r.id}
            data-ring-binding={r.binding}
            data-reading-plate={r.binding === readingPlate ? 'priority' : undefined}
            data-ring-index={i}
            data-ring-name={r.name}
            data-ring-system={r.fixedKind === 'fourSymbols' ? 'fourSymbols' : r.system}
            data-insertion-preview={moving !== null && target === i ? 'true' : undefined}
            data-ring-state={ringState(r)}
            className={'ring-state-' + ringState(r)}
            onPointerDown={(e) => e.stopPropagation()}
            style={{
              cursor: tool === 'pan' ? 'grab' : 'move',
              opacity: moving !== null && design.rings[moving]?.id === r.id ? 0.78 : 1
            }}
          >
            {(r.name === '二十四节气 · 一气统三'
              ? r.cells.flatMap((c) => c.split('\n').slice(0, 3))
              : extensionDisplayCells(r)
            ).map((cell, n) => {
              const subdivided = r.name === '二十四节气 · 一气统三';
              const seasonRing = r.name === '四季';
              const parts = r.system ? 24 : r.cells.length;
              const angle = subdivided
                ? ((n - 1) * Math.PI) / 12
                : seasonRing
                  ? ((n - 0.5) * Math.PI) / 4
                  : (n * Math.PI * 2) / parts;
              const delta = angle - (Math.round(angle / (Math.PI / 4)) * Math.PI) / 4;
              const position = polar(
                (subdivided ? inner + (outer - inner) * 0.78 : (inner + outer) / 2) *
                  (design.shape === 'octagon' ? Math.cos(Math.PI / 8) / Math.cos(delta) : 1),
                angle
              );
              const labelX = position.x;
              return (
                <g
                  key={n}
                  data-canvas-cell={n}
                  data-cell-angle={angle}
                  data-cell-palace={directionPalaces[((Math.round(angle / (Math.PI / 4)) % 8) + 8) % 8]}
                  data-cell-center-x={position.x}
                  data-cell-center-y={position.y}
                  data-cell-ring={r.id}
                  data-cell-name={cell}
                  data-mountain-category={r.system === 'branch' ? mountainCategory(cell) : undefined}
                >
                  <path
                    data-auspice-cell-shape
                    d={sectorPath(design.shape, inner, outer, subdivided ? n - 1 : n, subdivided ? 24 : parts)}
                    fill={
                      palette === 'celestial'
                        ? r.system === 'branch'
                          ? ({branch: '#EEF0EA', stem: '#E6ECF1', corner: '#EDE4CF'} as Record<string, string>)[
                              mountainCategory(cell)
                            ] || celestialColors.paper
                          : celestialColors.paper
                        : r.system === 'branch'
                          ? mountainCategoryColors[mountainCategory(cell)].background
                          : seasonRing
                            ? elementColors[({春: '木', 夏: '火', 秋: '金', 冬: '水'} as Record<string, string>)[cell]]?.[0] ||
                              color[r.tone][0]
                            : r.system && !cell
                              ? '#f8faf7'
                              : color[r.tone][0]
                    }
                    stroke={seasonRing ? 'none' : target === i ? '#87b86b' : selected === r.id ? '#acc997' : '#b4c5aa'}
                    strokeWidth={target === i ? 2.2 : selected === r.id ? 1.2 : 0.9}
                    vectorEffect="non-scaling-stroke"
                  />
                  {palette !== 'original' &&
                    palette !== 'solid' &&
                    (() => {
                      const values = cellPaletteElements(r, cell, elementOf),
                        distinct = values.filter((v, j) => values.findIndex((other) => other.element === v.element) === j);
                      return distinct.map((v, j) => {
                        const path = sectorPath(design.shape, inner, outer, n * distinct.length + j, parts * distinct.length);
                        return (
                          <g
                            key={'palette-' + j}
                            data-palette-cell={v.element}
                            data-palette-owner={values
                              .filter((x) => x.element === v.element)
                              .map((x) => x.owner)
                              .join('／')}
                            style={{pointerEvents: 'none'}}
                          >
                            <path
                              d={path}
                              fill={
                                palette === 'textures'
                                  ? 'url(#element-texture-' + v.element + ')'
                                  : celestialFill(palette, v.element, paletteMaterials[v.element].color)
                              }
                              fillOpacity={1}
                            />
                            {palette === 'textures' && (
                              <path d={path} fill="#fffef9" fillOpacity={paletteMaterials[v.element].wash} />
                            )}
                          </g>
                        );
                      });
                    })()}
                  {!seasonRing && palette !== 'original' && palette !== 'solid' && (
                    <path
                      data-sector-border
                      d={sectorPath(design.shape, inner, outer, subdivided ? n - 1 : n, subdivided ? 24 : parts)}
                      fill="none"
                      stroke={target === i ? '#87b86b' : selected === r.id ? '#acc997' : '#b4c5aa'}
                      strokeWidth={target === i ? 2.2 : selected === r.id ? 1.2 : 0.9}
                      vectorEffect="non-scaling-stroke"
                      style={{pointerEvents: 'none'}}
                    />
                  )}
                  {ringState(r) === 'fixed' && (
                    <path
                      d={sectorPath(design.shape, inner + 1, outer - 1, subdivided ? n - 1 : n, subdivided ? 24 : parts)}
                      fill={`url(#fixed-grid-${r.id})`}
                      stroke="none"
                      style={{pointerEvents: 'none'}}
                    />
                  )}
                  {subdivided && (
                    <g data-term-yuan={cell}>
                      {['上', '中', '下'].map((yuan, k) => {
                        const start = inner + 38;
                        const end = (inner + outer) / 2;
                        const mid = (start + end) / 2;
                        const slotIndex = 3 * (n - 1) + k - 1;
                        const slotAngle = (slotIndex * Math.PI) / 36;
                        const slotDelta = slotAngle - (Math.round(slotAngle / (Math.PI / 4)) * Math.PI) / 4;
                        const pos = polar(
                          mid * (design.shape === 'octagon' ? Math.cos(Math.PI / 8) / Math.cos(slotDelta) : 1),
                          slotAngle
                        );
                        return (
                          <g key={yuan} data-yuan={yuan + '元'} data-ju={juTable[cell.trim()]?.[k] ?? '待核'}>
                            <path
                              d={sectorPath(design.shape, start, end, slotIndex, 72)}
                              fill={k % 2 ? '#fffaf2' : '#f7efe5'}
                              stroke="#e2d5c3"
                              strokeWidth={0.6}
                            />
                            <text
                              x={pos.x}
                              y={pos.y}
                              textAnchor="middle"
                              dominantBaseline="middle"
                              fill="#a59883"
                              fontSize={12}
                              fontFamily="Microsoft YaHei, sans-serif"
                            >
                              {yuan}
                              {juTable[cell.trim()]?.[k] ?? '·'}
                            </text>
                            <title>
                              {cell} · {yuan}元 · {juTable[cell.trim()]?.[k] ?? '待核'}局；当前用局另按符头计算。
                            </title>
                          </g>
                        );
                      })}
                    </g>
                  )}
                  <g
                    data-motion-token={r.binding === 'patterns' ? undefined : cell.split('\n')[0]}
                    data-motion-event={r.binding === 'patterns' ? true : undefined}
                    data-event-palace={r.binding === 'patterns' ? directionPalaces[n] : undefined}
                  >
                    {!seasonRing && (!r.system || !!cell) && (!r.fixedKind || !!cell) && (
                      <CanvasCellName
                        ring={r}
                        cell={cell}
                        n={n}
                        x={labelX}
                        y={position.y}
                        settings={design.shape === 'square' ? {...typeSettings, orientation: 'horizontal'} : typeSettings}
                        readingPlate={readingPlate}
                        xunStem={chart.xunStem}
                        showStemAddition={showStemAddition}
                      />
                    )}
                    {showStemTitles &&
                      (r.binding === 'heaven' || r.binding === 'earth') &&
                      cell.split('\n').map((part, k) => {
                        const stem = part.replace(/^寄/, '');
                        const title = stemTitles[stem];
                        if (!title) return null;
                        return (
                          <text
                            key={'title-' + k}
                            data-stem-title={stem}
                            data-term-name={stem}
                            x={position.x + (cell.includes('\n') ? (k === 0 ? -45 : 45) : 0)}
                            y={position.y + 176}
                            textAnchor="middle"
                            fontSize={12}
                            fill="#7c8c79"
                            onPointerDown={(e) => e.stopPropagation()}
                          >
                            〔{cell.includes('\n') ? (k === 0 ? '主·' : '寄·') : ''}
                            {title}〕<title>{stem}的所选古籍别称；不是八神或生肖，主干寄干分开。</title>
                          </text>
                        );
                      })}
                    {showZodiac && r.system === 'branch' && branchAnimals[cell] && (
                      <text
                        data-zodiac-branch={cell}
                        data-term-name={branchAnimals[cell] + '〔生肖〕'}
                        x={position.x}
                        y={position.y + 32}
                        textAnchor="middle"
                        fontSize={14}
                        fill="#6e8b7b"
                        onPointerDown={(e) => e.stopPropagation()}
                      >
                        {branchAnimals[cell]}
                        <title>
                          {cell}对应生肖{branchAnimals[cell]}；固定地支位置。
                        </title>
                      </text>
                    )}
                    {cell &&
                      (canvasMode !== 'base' || r.system === 'lifeStages') &&
                      ['monthGeneral', 'jianchu', 'heavenGeneral', 'lifeStages'].includes(r.system || '') && (
                        <text
                          data-extension-location={branchLocations[Math.floor(n / 2)].branch}
                          x={position.x}
                          y={position.y + 32}
                          textAnchor="middle"
                          fontSize={12}
                          fill="#748579"
                        >
                          {branchLocations[Math.floor(n / 2)].branch}·{branchLocations[Math.floor(n / 2)].direction}·
                          {branchLocations[Math.floor(n / 2)].palace}
                          <title>
                            当前落支：{branchLocations[Math.floor(n / 2)].branch}；方位：
                            {branchLocations[Math.floor(n / 2)].direction}；所属宫：{branchLocations[Math.floor(n / 2)].palace}
                            。对应固定支位；每宫三个15°小格，八宫边界贯穿拓展圈。
                          </title>
                        </text>
                      )}
                    {!subdivided &&
                      r.system !== 'jianchu' &&
                      cell.split('\n').map(
                        (part, partIndex) =>
                          (r.system === 'heavenGeneral'
                            ? (
                                {
                                  贵人: '土',
                                  螣蛇: '火',
                                  朱雀: '火',
                                  六合: '木',
                                  勾陈: '土',
                                  青龙: '木',
                                  天空: '土',
                                  白虎: '金',
                                  太常: '土',
                                  玄武: '水',
                                  太阴: '金',
                                  天后: '水'
                                } as Record<string, string>
                              )[part]
                            : r.fixedKind === 'fourSymbols'
                              ? fourSymbolElements[part]
                              : elementOf(part)) &&
                          (() => {
                            const element =
                              r.system === 'heavenGeneral'
                                ? (
                                    {
                                      贵人: '土',
                                      螣蛇: '火',
                                      朱雀: '火',
                                      六合: '木',
                                      勾陈: '土',
                                      青龙: '木',
                                      天空: '土',
                                      白虎: '金',
                                      太常: '土',
                                      玄武: '水',
                                      太阴: '金',
                                      天后: '水'
                                    } as Record<string, string>
                                  )[part]
                                : r.fixedKind === 'fourSymbols'
                                  ? fourSymbolElements[part]
                                  : elementOf(part)!;
                            const [bg, fg] = elementColors[element];
                            return (
                              <g
                                key={partIndex}
                                data-element={element}
                                data-element-owner={part}
                                style={{pointerEvents: 'none'}}
                                transform={`translate(${position.x + (cell.includes('\n') ? 105 : 42)} ${position.y + (cell.includes('\n') ? (partIndex === 0 ? -14 : 14) : -35)})`}
                              >
                                <rect x={-10} y={-8} width={20} height={16} rx={4} fill={bg} />
                                <text
                                  textAnchor="middle"
                                  dominantBaseline="middle"
                                  fill={fg}
                                  fontSize={14}
                                  fontFamily="Microsoft YaHei, sans-serif"
                                >
                                  {element}
                                </text>
                              </g>
                            );
                          })()
                      )}
                  </g>
                </g>
              );
            })}
            <g data-motion-annotations>
              {r.binding === 'deity' && (
                <g data-deity-relative-labels>
                  {directionPalaces.map((id, n) => {
                    const relative = deityRelativePosition(chart, id);
                    if (!relative) return null;
                    const pos = polar(
                      ((inner + outer) / 2) * (design.shape === 'octagon' ? Math.cos(Math.PI / 8) : 1),
                      (n * Math.PI) / 4
                    );
                    const p = chart.palaces.find((p) => p.id === id)!;
                    return (
                      <g
                        key={id}
                        data-deity-name={p.deity}
                        data-deity-palace={id}
                        data-deity-relative={relative.label}
                        transform={`translate(${pos.x} ${pos.y + 31})`}
                      >
                        <rect x={-29} y={-7} width={58} height={14} rx={4} fill="#f5f1e7" stroke="#b8ae94" strokeWidth={0.6} />
                        <text textAnchor="middle" dominantBaseline="middle" fontSize={12} fill="#84775f">
                          {relative.label}
                        </text>
                        <title>
                          八神{p.deity}落{p.name}；从{relative.anchor}的八神值符按{chart.yang ? '顺时针' : '逆时针'}
                          为前，反方向为后；基准0不计中五。{canvasMode === 'base' ? '这里显示示例盘中的位置。' : ''}
                        </title>
                      </g>
                    );
                  })}
                </g>
              )}
              {r.system === 'branch' && (
                <g data-mountain-stem-polarities style={{pointerEvents: 'none'}}>
                  {extensionDisplayCells(r).map((cell, n) => {
                    const label = stemPolarityLabel(cell);
                    if (!label) return null;
                    const angle = (n * Math.PI) / 12;
                    const delta = angle - (Math.round(angle / (Math.PI / 4)) * Math.PI) / 4;
                    const pos = polar(
                      ((inner + outer) / 2) * (design.shape === 'octagon' ? Math.cos(Math.PI / 8) / Math.cos(delta) : 1),
                      angle
                    );
                    return (
                      <text
                        key={cell}
                        data-mountain-stem-polarity={label}
                        x={pos.x}
                        y={pos.y + 32}
                        textAnchor="middle"
                        fontSize={12}
                        fill="#7e7890"
                      >
                        {label}
                        <title>
                          {cell}为普通{label}；这是固定山名，不是时柱或动态天盘干。
                        </title>
                      </text>
                    );
                  })}
                </g>
              )}
              {r.system === 'branch' && (
                <g data-fixed-tombs>
                  {tombBranches.map((branch) => {
                    const n = extensionDisplayCells(r).indexOf(branch);
                    const angle = (n * Math.PI) / 12;
                    const delta = angle - (Math.round(angle / (Math.PI / 4)) * Math.PI) / 4;
                    const pos = polar(
                      ((inner + outer) / 2) * (design.shape === 'octagon' ? Math.cos(Math.PI / 8) / Math.cos(delta) : 1),
                      angle
                    );
                    return (
                      <g key={branch} data-tomb-site={branch} transform={`translate(${pos.x} ${pos.y + 58})`}>
                        <rect x={-22} y={-7} width={44} height={14} rx={4} fill="#f5f1e7" stroke="#9c927b" strokeWidth={0.6} />
                        <text textAnchor="middle" dominantBaseline="middle" fontSize={12} fill="#82785f">
                          墓库位
                        </text>
                        <title>{branch}是固定墓库支位，具体哪个天干入墓按所用入墓表查。</title>
                      </g>
                    );
                  })}
                </g>
              )}
              {r.system && (
                <g data-extension-markers>
                  {r.cells.map((cell, n) => {
                    const marker = extensionMarker(r.system, cell);
                    if (!marker) return null;
                    const angle = (n * Math.PI * 2) / 12;
                    const delta = angle - (Math.round(angle / (Math.PI / 4)) * Math.PI) / 4;
                    const pos = polar(
                      ((inner + outer) / 2) * (design.shape === 'octagon' ? Math.cos(Math.PI / 8) / Math.cos(delta) : 1),
                      angle
                    );
                    return (
                      <g
                        key={cell}
                        data-extension-marker={marker}
                        data-extension-owner={cell}
                        data-event-palace={directionPalaces[((Math.round(angle / (Math.PI / 4)) % 8) + 8) % 8]}
                        transform={`translate(${pos.x} ${pos.y + 60})`}
                      >
                        <rect
                          x={marker.includes('天马方') ? -47 : -25}
                          y={-7}
                          width={marker.includes('天马方') ? 94 : 50}
                          height={14}
                          rx={4}
                          fill="#edf3df"
                          stroke="#b1c894"
                          strokeWidth={0.6}
                        />
                        <text textAnchor="middle" dominantBaseline="middle" fontSize={12} fill="#8aa269">
                          {marker}
                        </text>
                        <title>
                          {marker}成员身份；
                          {canvasMode === 'base'
                            ? '本位模式是目录，位置不代表落支。'
                            : '按所选规则显示当前落支，不独立判吉凶。'}
                        </title>
                      </g>
                    );
                  })}
                </g>
              )}
              {ringState(r) === 'fixed' && (
                <g data-fixed-grid style={{pointerEvents: 'none'}}>
                  <defs>
                    <pattern id={`fixed-grid-${r.id}`} width={16} height={16} patternUnits="userSpaceOnUse">
                      <path d="M 16 0 H 0 V 16" fill="none" stroke="#8d9e80" strokeWidth={1.1} strokeOpacity={0.55} />
                    </pattern>
                  </defs>
                  {design.shape === 'circle' ? (
                    <>
                      <circle r={inner + 1} fill="none" stroke="#9baa8f" strokeWidth={1.2} />
                      <circle r={outer - 1} fill="none" stroke="#9baa8f" strokeWidth={1.2} />
                    </>
                  ) : (
                    <>
                      <polygon points={polygon(inner + 1)} fill="none" stroke="#9baa8f" strokeWidth={1.2} />
                      <polygon points={polygon(outer - 1)} fill="none" stroke="#9baa8f" strokeWidth={1.2} />
                    </>
                  )}
                </g>
              )}
              {r.cells.flatMap((cell, n) =>
                cell.split('\n').map((name, k) => {
                  const cls = traditionalClass(
                    name,
                    r.binding,
                    localActor,
                    chart.pillars[1]?.[1],
                    deityHasWonderDoor(chart.palaces.find((p) => p.id === directionPalaces[n]))
                  );
                  if (!cls) return null;
                  const angle = (n * Math.PI) / 4;
                  const pos = polar(((inner + outer) / 2) * (design.shape === 'octagon' ? Math.cos(Math.PI / 8) : 1), angle);
                  if (
                    cls.kind === 'bad' &&
                    r.binding === 'door' &&
                    ringState(r) === 'dynamic' &&
                    localFocusDoors.includes(name)
                  )
                    return null;
                  const kind = cls.kind;
                  const tone =
                    kind === 'good' ? ['#e7f1df', '#7d9d60'] : kind === 'bad' ? ['#eee8f2', '#9983a8'] : ['#edf0eb', '#99a18f'];
                  const classLabel = eventGrade(kind === 'neutral' ? 'condition' : kind, cls.label, name);
                  const width = Math.max(24, classLabel.length * 12 + 8);
                  return (
                    <g
                      key={n + '-' + k}
                      data-traditional-kind={kind}
                      data-traditional-owner={name}
                      transform={`translate(${pos.x + (cell.includes('\n') ? (k === 0 ? -36 : 36) : -42)} ${pos.y + (cell.includes('\n') ? -42 : -35)})`}
                    >
                      <rect
                        x={-width / 2}
                        y={-7}
                        width={width}
                        height={14}
                        rx={4}
                        fill={tone[0]}
                        stroke={tone[1]}
                        strokeWidth={0.5}
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize={12}
                        fill={tone[1]}
                        fontFamily="Microsoft YaHei, sans-serif"
                      >
                        {classLabel}
                      </text>
                      <title>{cls.note}</title>
                    </g>
                  );
                })
              )}
              {(r.binding === 'earth' || r.binding === 'heaven') &&
                r.cells.flatMap((cell, n) =>
                  cell.split('\n').map((name, k) => {
                    if (name.replace(/^寄/, '') !== chart.xunStem) return null;
                    const angle = (n * Math.PI) / 4;
                    const pos = polar(((inner + outer) / 2) * (design.shape === 'octagon' ? Math.cos(Math.PI / 8) : 1), angle);
                    return (
                      <g
                        key={n + '-' + k}
                        data-current-xun-stem={chart.xunStem}
                        transform={`translate(${pos.x + (cell.includes('\n') ? (k === 0 ? -36 : 36) : -42)} ${pos.y + (cell.includes('\n') ? -42 : -35)})`}
                      >
                        <rect x={-21} y={-7} width={42} height={14} rx={4} fill="#e7f1df" stroke="#94b279" strokeWidth={1} />
                        <text textAnchor="middle" dominantBaseline="middle" fontSize={12} fill="#7d9d60">
                          旬首仪
                        </text>
                        <title>
                          {chart.xun}遁{chart.xunStem}，当前旬首所遁之干。
                        </title>
                      </g>
                    );
                  })
                )}
              {(r.binding === 'earth' || r.binding === 'heaven') &&
                (() => {
                  const palace = r.binding === 'earth' ? earthHourPalace : skyHourPalace;
                  if (!palace || palace.id === 5) return null;
                  const n = directionPalaces.indexOf(palace.id);
                  const angle = (n * Math.PI) / 4;
                  const pos = polar(((inner + outer) / 2) * (design.shape === 'octagon' ? Math.cos(Math.PI / 8) : 1), angle);
                  return (
                    <g
                      data-hour-marker={r.binding}
                      data-hour-palace={palace.id}
                      transform={`translate(${pos.x} ${pos.y + 67})`}
                    >
                      <rect
                        x={-29}
                        y={-6}
                        width={58}
                        height={13}
                        rx={5}
                        fill={r.binding === 'earth' ? '#e6ede0' : '#e0eff3'}
                        stroke={r.binding === 'earth' ? '#95b07c' : '#82b0bd'}
                        strokeWidth={1}
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="#688b85"
                        fontSize={12}
                        fontFamily="Microsoft YaHei, sans-serif"
                      >
                        {r.binding === 'earth' ? '时干·定位' : '时干·落点'}
                      </text>
                      <title>
                        {hourStem}时；{palace.name}；
                        {r.binding === 'heaven' && palace.residentStem === effectiveHourStem ? '通过寄干定位' : '主干定位'}。
                      </title>
                    </g>
                  );
                })()}
              {(r.binding === 'earth' || r.binding === 'heaven') && (
                <g data-six-jia-layer style={{pointerEvents: 'none'}}>
                  {r.cells.flatMap((cell, n) =>
                    cell.split('\n').map((part, k) => {
                      const stem = part.replace(/^寄/, '').trim();
                      const xun = (
                        {戊: '甲子', 己: '甲戌', 庚: '甲申', 辛: '甲午', 壬: '甲辰', 癸: '甲寅'} as Record<string, string>
                      )[stem];
                      if (!xun) return null;
                      const angle = (n * Math.PI) / 4;
                      const pos = polar(
                        ((inner + outer) / 2) * (design.shape === 'octagon' ? Math.cos(Math.PI / 8) : 1),
                        angle
                      );
                      return (
                        <g
                          key={n + '-' + k}
                          data-six-jia={xun}
                          data-six-jia-stem={stem}
                          transform={`translate(${pos.x + (cell.includes('\n') ? (k === 0 ? -30 : 30) : 0)} ${pos.y + 39})`}
                        >
                          <rect
                            x={-19}
                            y={-7}
                            width={38}
                            height={14}
                            rx={4}
                            fill="#f3efe3"
                            stroke="#ddd4bb"
                            strokeWidth={0.5}
                          />
                          <text
                            textAnchor="middle"
                            dominantBaseline="middle"
                            fill="#a08e65"
                            fontSize={12}
                            fontFamily="Microsoft YaHei, sans-serif"
                          >
                            {xun}
                          </text>
                          <title>
                            {part}对应{xun}；六甲对应固定，落宫随干变化。
                          </title>
                        </g>
                      );
                    })
                  )}
                </g>
              )}
              {(r.binding === 'star' || r.binding === 'door') &&
                (() => {
                  const name = r.binding === 'star' ? chart.chiefStar : chart.chiefDoor;
                  const n = r.cells.findIndex((c) => c.split('\n').includes(name));
                  if (n < 0) return null;
                  const angle = (n * Math.PI) / 4;
                  const pos = polar(((inner + outer) / 2) * (design.shape === 'octagon' ? Math.cos(Math.PI / 8) : 1), angle);
                  const label = r.binding === 'star' ? '值符星' : '值使门';
                  return (
                    <g
                      data-chief-badge={label}
                      data-chief-palace={directionPalaces[n]}
                      data-chief-name={name}
                      transform={`translate(${pos.x} ${pos.y + (r.cells[n].includes('\n') ? 47 : 33)})`}
                    >
                      <rect
                        x={-23}
                        y={-8}
                        width={46}
                        height={16}
                        rx={5}
                        fill={r.binding === 'star' ? '#e4eed7' : '#e0eff0'}
                        stroke={r.binding === 'star' ? '#a9c58e' : '#a1c6c9'}
                        strokeWidth={0.8}
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize={12}
                        fontFamily="Microsoft YaHei, sans-serif"
                        fill="#708961"
                      >
                        {label}
                      </text>
                      <title>
                        {canvasMode === 'base' ? '本旬身份标在固定本位，不代表已移动后的落宫' : '本局实际落宫'}：{name}；旬首
                        {chart.xun}遁{chart.xunStem}。
                      </title>
                    </g>
                  );
                })()}
              {r.system && (
                <g data-extension-palace-borders style={{pointerEvents: 'none'}}>
                  {Array.from({length: 8}, (_, n) => (
                    <path
                      key={n}
                      d={sectorPath(design.shape, inner, outer, n, 8)}
                      fill="none"
                      stroke="#8fa682"
                      strokeWidth={1.35}
                      vectorEffect="non-scaling-stroke"
                    />
                  ))}
                </g>
              )}
              {canvasMode !== 'base' && (r.binding === 'star' || r.binding === 'door') && (
                <g data-return-relations>
                  {directionPalaces.map((id, n) => {
                    const p = chart.palaces.find((p) => p.id === id)!;
                    const hit = p.results.find(
                      (x) =>
                        x.status === 'matched' &&
                        x.name.startsWith(r.binding === 'star' ? '星' : '门') &&
                        /反吟|伏吟/.test(x.name)
                    );
                    if (!hit) return null;
                    const pos = polar(
                      ((inner + outer) / 2) * (design.shape === 'octagon' ? Math.cos(Math.PI / 8) : 1),
                      (n * Math.PI) / 4
                    );
                    const judgment = eventRoleJudgment(hit.name, p.heaven + p.earth, p.currentDoor, localActor);
                    const label = judgment
                      ? hit.name +
                        '·' +
                        eventGrade(judgment.kind === 'neutral' ? 'condition' : judgment.kind, judgment.label, hit.name)
                      : hit.name;
                    const labelWidth = Math.max(48, label.length * 12 + 12);
                    return (
                      <g
                        key={id}
                        data-event-name={hit.name}
                        data-event-palace={id}
                        data-return-relation={hit.name}
                        data-return-palace={id}
                        transform={`translate(${pos.x} ${pos.y + (r.cells[n].includes('\n') ? 79 : 63)})`}
                      >
                        <rect
                          x={-labelWidth / 2}
                          y={-7}
                          width={labelWidth}
                          height={14}
                          rx={4}
                          fill="#f5f1e7"
                          stroke="#b8ae94"
                          strokeWidth={0.6}
                        />
                        <text textAnchor="middle" dominantBaseline="middle" fontSize={12} fill="#84775f">
                          {label}
                        </text>
                        <title>
                          {judgment?.description}
                          {hit.conditions.map((c) => c.input + '；' + c.reason).join('。')}
                          。这是当前单宫关系，不等于全盘成立，不独立判吉凶。
                        </title>
                      </g>
                    );
                  })}
                </g>
              )}
              {canvasMode !== 'base' && r.binding === 'heaven' && (
                <g data-true-deception-layer data-three-escape-layer>
                  {directionPalaces.map((id, n) => {
                    const p = chart.palaces.find((p) => p.id === id)!;
                    const v = threeDeception(
                      p,
                      Object.keys(deceptionGods).find((name) => deceptionGods[name] === p.deity) || '真诈'
                    );
                    const escape = escapeSpecs.map((s) => threeEscape(p, s.name)).find((v) => v.matched);
                    if (!escape && !v.matched && !v.residentReference) return null;
                    const label =
                      [v.matched ? v.name : '', escape?.name || ''].filter(Boolean).join('·') || '寄奇·' + v.name + '参考';
                    const width = label.length > 2 ? 72 : 46;
                    const pos = polar(
                      ((inner + outer) / 2) * (design.shape === 'octagon' ? Math.cos(Math.PI / 8) : 1),
                      (n * Math.PI) / 4
                    );
                    return (
                      <g
                        key={id}
                        data-condition-palace={id}
                        data-three-escape={escape?.name}
                        data-three-deception={v.matched || v.residentReference ? v.name : undefined}
                        data-deception-status={v.matched ? 'matched' : v.residentReference ? 'resident_reference' : undefined}
                        transform={`translate(${pos.x} ${pos.y - 70})`}
                      >
                        <rect
                          x={-width / 2}
                          y={-7}
                          width={width}
                          height={14}
                          rx={4}
                          fill="#f5f1e7"
                          stroke="#9b927d"
                          strokeWidth={0.6}
                        />
                        <text textAnchor="middle" dominantBaseline="middle" fontSize={12} fill="#82775f">
                          {label}
                        </text>
                        <title>
                          {p.name}·{p.direction}：{p.currentDoor}／天盘主干{p.heaven}／地盘{p.earth}／八神{p.deity}。
                          {escape
                            ? escape.name + '：' + escape.conditions.map((c) => c.input + '=' + c.value).join('；') + '。'
                            : ''}
                          {v.matched ? v.name + '同宫条件成立。' : v.residentReference ? '寄奇三诈仅作参考，不替代主干。' : ''}
                          三遁与三诈分别判，可同时成立；还须并看刑墓迫制等限制条件。
                        </title>
                      </g>
                    );
                  })}
                </g>
              )}
              {canvasMode !== 'base' && r.binding === 'heaven' && (
                <g data-heaven-condition-layer>
                  {directionPalaces.map((id) => {
                    const strikes = strikeHits(chart).filter((h) => h.palace === id),
                      tombs = tombHits(chart).filter((h) => h.palace === id);
                    if (!strikes.length && !tombs.length) return null;
                    const n = directionPalaces.indexOf(id);
                    const pos = polar(
                      ((inner + outer) / 2) * (design.shape === 'octagon' ? Math.cos(Math.PI / 8) : 1),
                      (n * Math.PI) / 4
                    );
                    const labels = [
                      ...strikes.map((h) => (h.resident ? '寄' : '') + h.stem + '击刑'),
                      ...tombs.map((h) => (h.resident ? '寄' : '') + h.stem + '入墓')
                    ];
                    return (
                      <g
                        key={id}
                        data-condition-palace={id}
                        data-strike-count={strikes.length}
                        data-tomb-count={tombs.length}
                        transform={`translate(${pos.x} ${pos.y + 95})`}
                      >
                        <rect x={-49} y={-7} width={98} height={14} rx={4} fill="#f5f1e7" stroke="#b8ae94" strokeWidth={0.6} />
                        <text textAnchor="middle" dominantBaseline="middle" fontSize={12} fill="#84775f">
                          {labels.join('·')}
                        </text>
                        <title>
                          {[
                            ...strikes.map(
                              (h) => `${h.resident ? '寄干' : '主干'}${h.stem}遁${h.jia}落${h.name}：${h.relation}`
                            ),
                            ...tombs.map(
                              (h) =>
                                `${h.resident ? '寄干' : '主干'}${h.stem}落${h.name}·${h.direction}，墓支${h.branch}：三奇入墓`
                            )
                          ].join('。')}
                          。两类条件独立判定，不独立判全盘吉凶。
                        </title>
                      </g>
                    );
                  })}
                </g>
              )}
              {r.binding === readingPlate && (
                <g data-reading-outline style={{pointerEvents: 'none'}}>
                  {design.shape === 'circle' ? (
                    <>
                      <circle r={inner + 2} fill="none" stroke="#738da1" strokeWidth={2.2} />
                      <circle r={outer - 2} fill="none" stroke="#738da1" strokeWidth={2.2} />
                    </>
                  ) : (
                    <>
                      <polygon points={polygon(inner + 2)} fill="none" stroke="#738da1" strokeWidth={2.2} />
                      <polygon points={polygon(outer - 2)} fill="none" stroke="#738da1" strokeWidth={2.2} />
                    </>
                  )}
                </g>
              )}
              {selected === r.id && (
                <g data-selection-highlight style={{pointerEvents: 'none'}}>
                  {Array.from({length: 8}, (_, n) => (
                    <path
                      key={n}
                      d={sectorPath(design.shape, inner + 1, outer - 1, n)}
                      fill="#a8c78b"
                      fillOpacity={0.12}
                      stroke="none"
                    />
                  ))}
                  {design.shape === 'circle' ? (
                    <>
                      <circle r={inner + 1} fill="none" stroke="#88b16a" strokeWidth={2.5} />
                      <circle r={outer - 1} fill="none" stroke="#88b16a" strokeWidth={2.5} />
                    </>
                  ) : (
                    <>
                      <polygon points={polygon(inner + 1)} fill="none" stroke="#88b16a" strokeWidth={2.5} />
                      <polygon points={polygon(outer - 1)} fill="none" stroke="#88b16a" strokeWidth={2.5} />
                    </>
                  )}
                </g>
              )}
              {r.name === '四季' && (
                <g data-season-labels style={{pointerEvents: 'none'}}>
                  {[
                    {name: '夏', el: '火', n: 0},
                    {name: '秋', el: '金', n: 2},
                    {name: '冬', el: '水', n: 4},
                    {name: '春', el: '木', n: 6}
                  ].map(({name, el, n}) => {
                    const angle = ((n - 0.5) * Math.PI) / 4;
                    const delta = angle - (Math.round(angle / (Math.PI / 4)) * Math.PI) / 4;
                    const pos = polar(
                      ((inner + outer) / 2) * (design.shape === 'octagon' ? Math.cos(Math.PI / 8) / Math.cos(delta) : 1),
                      angle
                    );
                    return (
                      <CanvasCellName
                        key={name}
                        ring={r}
                        cell={name + '·' + el}
                        n={n}
                        x={pos.x}
                        y={pos.y}
                        settings={design.shape === 'square' ? {...typeSettings, orientation: 'horizontal'} : typeSettings}
                        readingPlate={readingPlate}
                        xunStem={chart.xunStem}
                        showStemAddition={showStemAddition}
                      />
                    );
                  })}
                </g>
              )}
              {r.name === '二十四节气 · 一气统三' && (
                <g data-dun-arrows style={{pointerEvents: 'none'}}>
                  <defs>
                    <marker
                      id={`dun-head-${i}`}
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="5"
                      markerHeight="5"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 0 L 10 5 L 0 10 Z" fill="#8eaa75" />
                    </marker>
                  </defs>
                  {[
                    {label: '阳遁', start: (Math.PI * 7) / 8, color: '#ba9365'},
                    {label: '阴遁', start: -Math.PI / 8, color: '#659eac'}
                  ].map(({label, start, color}) => {
                    const radius = inner + 6;
                    const gap = Math.PI / 40;
                    const point = (angle: number) => {
                      const delta = angle - (Math.round(angle / (Math.PI / 4)) * Math.PI) / 4;
                      return polar(radius * (design.shape === 'octagon' ? Math.cos(Math.PI / 8) / Math.cos(delta) : 1), angle);
                    };
                    const pts = Array.from({length: 37}, (_, n) => point(start + gap + (n * (Math.PI - 2 * gap)) / 36));
                    const path =
                      design.shape === 'circle'
                        ? `M ${pts[0].x} ${pts[0].y} A ${radius} ${radius} 0 0 1 ${pts[36].x} ${pts[36].y}`
                        : pts.map((p, n) => `${n ? 'L' : 'M'} ${p.x} ${p.y}`).join(' ');
                    const mid = start + Math.PI / 2;
                    const delta = mid - (Math.round(mid / (Math.PI / 4)) * Math.PI) / 4;
                    const pos = polar(
                      (inner + 17) * (design.shape === 'octagon' ? Math.cos(Math.PI / 8) / Math.cos(delta) : 1),
                      mid
                    );
                    return (
                      <g key={label}>
                        <defs>
                          <marker
                            id={`dun-head-${i}-${label}`}
                            viewBox="0 0 10 10"
                            refX="8"
                            refY="5"
                            markerWidth="6"
                            markerHeight="6"
                            orient="auto"
                          >
                            <path d="M 0 0 L 10 5 L 0 10 Z" fill={color} />
                          </marker>
                        </defs>
                        <circle cx={pts[0].x} cy={pts[0].y} r={3.5} fill={color} />
                        <path
                          data-dun={label}
                          d={path}
                          fill="none"
                          stroke={color}
                          strokeWidth={3}
                          strokeLinecap="round"
                          markerEnd={`url(#dun-head-${i}-${label})`}
                        />
                        <rect
                          x={pos.x - 19}
                          y={pos.y - 9}
                          width={38}
                          height={18}
                          rx={7}
                          fill="#fffefb"
                          stroke={color}
                          strokeWidth={0.7}
                        />
                        <text
                          x={pos.x}
                          y={pos.y}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fontSize={12}
                          fontFamily="Microsoft YaHei, sans-serif"
                          fill={color}
                        >
                          {label}期
                        </text>
                        <title>
                          {label === '阳遁' ? '冬至起，夏至交节前' : '夏至起，冬至交节前'}
                          ；这里只表示历法时间推进，阴遁期也按夏至→小暑→大暑继续顺时针；不是八神排布方向。
                        </title>
                      </g>
                    );
                  })}
                </g>
              )}
            </g>
          </g>
        );
      })}
      <g
        data-ring-boundaries
        pointerEvents="none"
        fill="none"
        stroke="#87967c"
        strokeOpacity={0.72}
        strokeWidth={0.9}
        vectorEffect="non-scaling-stroke"
      >
        {bounds.flatMap(({inner, outer, gap}, i) =>
          (i === 0 || gap > 0 ? [inner, outer] : [outer]).map((radius) =>
            design.shape === 'circle' ? (
              <circle key={i + '-' + radius} r={radius} vectorEffect="non-scaling-stroke" />
            ) : (
              <polygon key={i + '-' + radius} points={polygon(radius)} vectorEffect="non-scaling-stroke" />
            )
          )
        )}
      </g>
      {design.shape !== 'square' &&
        displayRings.map((r, i) =>
          ringState(r) === 'fixed' ? (
            <FixedRingFrame
              ring={r}
              palette={palette}
              key={'fixed-frame-' + r.id}
              id={r.id}
              inner={bounds[i].inner}
              outer={bounds[i].outer}
              shape={design.shape as 'circle' | 'octagon'}
              scale={scale}
            />
          ) : null
        )}
    </>
  );
});
