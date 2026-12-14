import {useAiAnalysis, AnalysisSourceSwitch} from './AiAnalysisContext';
import {AiEventCollection} from './AiReportView';
import {useScoringSystem, useQfdkPurpose} from './scoring/systemPreference';
import {analyzeOpenSource} from './scoring/openSource';
import {useEffect, useLayoutEffect, useMemo, useState, useRef} from 'react';
import type {Chart} from './domain';
import type {ActionRole} from './scoring/chartFacts';
import {collectChartEvents, type CollectionKind} from './chartEventCollection';
import {cloudEdition, cloudOrigin} from './cloud/client';
import {useCloudAnalysisState} from './cloud/useAnalysis';
import {retryCloud} from './cloud/recovery';
import {groupCollectionRows, groupPalaceLabel, type CollectionTab} from './eventCollectionPresentation';
import type {CanvasRing} from './canvasModel';
import './chartEventCollection.css';
import {useEventCollectionMotion} from './useEventCollectionMotion';
import type {ScoreReport} from './scoring/runtime';
import type {TimeOptions} from './timeBasis';
import {useLocalPurpose, useLocalPurposeDetail} from './scoring/purposePreference';
import {buildPalaceReadings} from './PalaceReading';
import {buildBriefAnalysis} from './scoring/briefAnalysis';
import {RangeExport} from './scoring/RangeExport';
import {ScoreBreakdown} from './ScoreBreakdown';
import {palaceVerdict} from './scoring/verdict';
import {formatTime} from './engine';

const tabs = [
  ['analysis', '分析与建议'],
  ['pattern', '格局'],
  ['marker', '标识'],
  ['member', '星门神'],
  ['all', '全部']
] as const;
function MechanicalChartEventCollection({
  chart,
  actor,
  mobile,
  base,
  extensions,
  onFocus,
  motionEnabled = true,
  analysisReport,
  analysisRevision = 0,
  onReplay
}: {
  chart: Chart;
  actor: ActionRole;
  mobile: boolean;
  base: boolean;
  extensions: CanvasRing[];
  onFocus: (id: number) => void;
  motionEnabled?: boolean;
  analysisReport?: ScoreReport | null;
  analysisRevision?: number;
  onReplay?: (ms: number, options?: TimeOptions) => void;
}) {
  const [open, setOpen] = useState(!mobile),
    [type, setType] = useState<CollectionTab | 'analysis'>('analysis'),
    [kind, setKind] = useState<'all' | CollectionKind>('all'),
    [query, setQuery] = useState(''),
    [expanded, setExpanded] = useState<{id: string; key: string} | null>(null),
    [tools, setTools] = useState(false);
  const system = useScoringSystem(),
    qPurpose = useQfdkPurpose();
  const [purpose] = useLocalPurpose(),
    [variant] = useLocalPurposeDetail(purpose);
  const readKey = chart.fingerprint + '|' + actor + '|' + type + '|' + system + '|' + qPurpose,
    resultsHost = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    setOpen(!mobile);
  }, [mobile]);
  const briefHost = useRef<HTMLDivElement>(null);
  const previousRequest = useRef(analysisRevision);
  useLayoutEffect(() => {
    if (previousRequest.current === analysisRevision) return;
    if (type !== 'analysis' || !open) {
      setType('analysis');
      setOpen(true);
      return;
    }
    const panel = briefHost.current;
    if (!panel) return;
    previousRequest.current = analysisRevision;
    panel.focus({preventScroll: true});
    panel.scrollIntoView({block: 'nearest', inline: 'nearest', behavior: 'instant'});
  }, [analysisRevision, type, open]);
  useEventCollectionMotion(
    resultsHost,
    chart.fingerprint,
    motionEnabled && !base,
    JSON.stringify([open, type, kind, query, actor, expanded])
  );
  const fromCloud = cloudEdition && !!cloudOrigin(chart);
  const {data: cloud, error: analysisError} = useCloudAnalysisState(
    chart,
    {purpose, variant, actor, system, qfdkPurpose: qPurpose},
    !base
  );
  const rows = useMemo(() => {
    if (system === 'comprehensive-beta') return collectChartEvents(chart, actor, extensions);
    if (fromCloud && !base && chart.timeBasis?.scene !== 'birth')
      return (
        cloud?.nativeEvents ??
        (cloud ? [...cloud.readings.values()].flatMap((r, i) => (i ? r.items : [...r.items, ...r.globalEvents])) : [])
      );
    return analyzeOpenSource(chart, system, purpose, variant, actor, qPurpose).events;
  }, [chart, actor, extensions, system, qPurpose, purpose, variant, fromCloud, cloud, base]);
  const brief = useMemo(
    () =>
      base || chart.timeBasis?.scene === 'birth' || (fromCloud && !cloud)
        ? null
        : buildBriefAnalysis(
            chart,
            [...(cloud?.readings || buildPalaceReadings(chart, purpose, actor, variant, system, qPurpose)).values()].map(
              (r) => ({facts: r.facts, calculation: r.score})
            ),
            rows,
            purpose,
            variant
          ),
    [chart, actor, rows, purpose, variant, base, system, qPurpose, fromCloud, cloud]
  );
  const groups = useMemo(() => groupCollectionRows(rows, type === 'analysis' ? 'pattern' : type), [rows, type]);
  const matches = groups.filter(
    (g) =>
      (kind === 'all' || g.kind === kind) &&
      (!query.trim() || (g.name + g.brief + g.rows.map((r) => r.place + `${r.palace}宫`).join('')).includes(query.trim()))
  );
  const focus = (palace: number) => {
    if (mobile) setOpen(false);
    onFocus(palace);
  };
  const range =
    analysisReport?.scope === 'range' &&
    (analysisReport.system || 'comprehensive-beta') === system &&
    analysisReport.purpose === purpose &&
    analysisReport.variant === variant &&
    analysisReport.actor === actor &&
    (system !== 'qfdk' || analysisReport.qfdkPurpose === qPurpose)
      ? analysisReport
      : null;
  return (
    <section
      className="chart-event-collection"
      data-testid="chart-event-collection"
      data-chart-fingerprint={chart.fingerprint}
      data-scoring-system={system}
      data-action-role={actor}
      data-collection-tab={type}
      data-expanded={open}
      aria-label="本盘格局"
    >
      <header className="event-collection-header">
        <div className="event-collection-tabs" role="group" aria-label="格局内容">
          {tabs.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={type === value}
              onClick={() => {
                setType(value);
                setOpen(true);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {type !== 'analysis' && <small>{matches.length}项</small>}
        <div className="event-collection-header-actions">
          <AnalysisSourceSwitch compact />
          {type !== 'analysis' && (
            <button
              type="button"
              aria-label="格局筛选"
              aria-expanded={tools}
              onClick={() => {
                setTools((v) => !v);
                setOpen(true);
              }}
            >
              筛选
            </button>
          )}
          <button
            type="button"
            data-collection-toggle
            aria-label={(open ? '收起' : '展开') + (type === 'analysis' ? '分析与建议' : '格局')}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? '⌃' : '⌄'}
          </button>
        </div>
      </header>
      {open && type === 'analysis' && (
        <div
          ref={briefHost}
          tabIndex={-1}
          aria-label="分析与建议"
          className="chart-brief-analysis"
          data-testid="chart-brief-analysis"
          data-purpose={purpose}
          data-variant={variant}
        >
          {range && (
            <div className="analysis-range-results">
              <b>所选日期 · {range.windows}个时段</b>
              <RangeExport report={range} />
              <p>以下是所选日期的比较；各宫能量与整件事指数分别看。</p>
              <ol>
                {range.directions.map((r) => (
                  <li key={r.id}>
                    <button type="button" onClick={() => onReplay?.(Date.parse(r.start), range.timeOptions)}>
                      {formatTime(r.start, range.timeOptions?.place?.zone || chart.timeZone)} · {r.direction}
                    </button>{' '}
                    · {palaceVerdict(r.calculation, r.facts.actor).label}{' '}
                    <ScoreBreakdown facts={r.facts} score={r.calculation} />
                  </li>
                ))}
              </ol>
            </div>
          )}
          {brief ? (
            <>
              <div className="chart-brief-heading">
                <span>{brief.purposeName} · 当前盘</span>
              </div>
              <p className="chart-brief-chiefs">{brief.chiefText}</p>
              <p className="chart-brief-overall">
                <b>总体判断：</b>
                {brief.overall}
              </p>
              <p className="chart-brief-direction">
                <b>最佳方位：</b>
                {brief.bestDirections.length
                  ? brief.bestDirections.map((d, i) => (
                      <span key={d.id}>
                        {i > 0 ? '、' : ''}
                        <button type="button" onClick={() => focus(d.id)}>
                          {d.place}
                        </button>{' '}
                        · {d.grade}
                      </span>
                    ))
                  : brief.directionText}
                {brief.bestDirections.length > 1 ? '（并列）' : ''}
              </p>
              <ul>
                {brief.suggestions.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </>
          ) : analysisError ? (
            <p role="alert">
              {analysisError}{' '}
              <button type="button" onClick={retryCloud}>
                重试分析
              </button>
            </p>
          ) : (
            <p>
              {base
                ? '本位图展示固定位置，切换实时或演示模式后显示本盘建议。'
                : chart.timeBasis?.scene === 'birth'
                  ? '出生盘不作本次用事择方，切换问事盘后显示建议。'
                  : '正在读取本盘分析…'}
            </p>
          )}
        </div>
      )}
      {open && type !== 'analysis' && (
        <div className="event-collection-body">
          {base && (
            <details className="event-base-help">
              <summary>本位图说明</summary>
              <p>以下为参考时间排盘的格局；本位底图另列固定位置。</p>
            </details>
          )}
          {tools && (
            <div className="event-collection-controls">
              <select aria-label="事件吉凶筛选" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
                <option value="all">全部吉凶</option>
                <option value="good">吉</option>
                <option value="bad">凶</option>
                <option value="condition">平与未分级</option>
              </select>
              <input
                aria-label="搜索本盘事件"
                placeholder="名称、宫位"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button
                type="button"
                onClick={() => {
                  setKind('all');
                  setQuery('');
                  setTools(false);
                }}
              >
                清除
              </button>
            </div>
          )}
          <div ref={resultsHost} className="event-collection-results">
            <ul>
              {matches.map((group) => {
                const showing = expanded?.id === group.id && expanded.key === readKey,
                  first = group.rows[0],
                  palaces = [...new Set(group.rows.map((r) => r.palace))],
                  toggle = () => setExpanded(showing ? null : {id: group.id, key: readKey});
                return (
                  <li
                    key={group.id}
                    data-collection-event={group.id}
                    data-event-members={JSON.stringify(group.rows.map((r) => r.id))}
                    data-event-kind={group.kind}
                    data-event-type={first.type}
                  >
                    <div className="event-collection-row">
                      <span
                        className="event-kind-label"
                        data-kind={group.kind}
                        title={group.grade === '—' ? first.missingConditions?.join('\n') : undefined}
                      >
                        {group.grade}
                      </span>
                      <span className="event-collection-copy">
                        <b>{group.name}</b>
                        {palaces.length === 1 && first.palace !== null ? (
                          <button
                            className="event-palace-link"
                            type="button"
                            aria-label={`定位${group.name}所在${first.place}`}
                            onClick={() => focus(first.palace!)}
                          >
                            （{groupPalaceLabel(group)}）
                          </button>
                        ) : (
                          <button
                            className="event-palace-link"
                            type="button"
                            aria-label={`查看${group.name}命中宫位`}
                            onClick={toggle}
                          >
                            （{groupPalaceLabel(group)}）
                          </button>
                        )}
                        <span className="event-collection-brief"> — {group.brief}</span>
                      </span>
                      <button
                        type="button"
                        className="event-detail-toggle"
                        aria-label={`${showing ? '收起' : '查看'}${group.name}详情`}
                        aria-expanded={showing}
                        onClick={toggle}
                      >
                        ···
                      </button>
                    </div>
                    {showing && (
                      <div className="event-collection-evidence">
                        <div className="event-detail-palaces">
                          {group.rows.map((row) => (
                            <span key={row.id}>
                              {row.palace !== null ? (
                                <button type="button" onClick={() => focus(row.palace!)}>
                                  {row.place} ↗
                                </button>
                              ) : (
                                row.place
                              )}
                            </span>
                          ))}
                        </div>
                        {group.rows.map((row) => (
                          <div key={row.id}>
                            {group.rows.length > 1 && <b>{row.place}</b>}
                            {row.missingConditions?.length ? (
                              <div className="event-missing-conditions">
                                <b>还缺的条件</b>
                                {row.missingConditions.map((m, i) => (
                                  <p key={i}>{m}</p>
                                ))}
                              </div>
                            ) : null}
                            {row.conditions.map((c, i) => (
                              <p key={i}>
                                {c.input}：
                                {({matched: '成立', not_matched: '未成立', true: '是', false: '否'} as Record<string, string>)[
                                  c.value
                                ] || c.value}
                                。{c.reason}
                              </p>
                            ))}
                          </div>
                        ))}
                        <p className="event-collection-source">{first.source}</p>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            {matches.length === 0 && (
              <p className="event-collection-empty">{kind === 'all' && !query ? '本盘无此类项目。' : '没有匹配项。'}</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export function ChartEventCollection(props: Parameters<typeof MechanicalChartEventCollection>[0]) {
  const {source} = useAiAnalysis();
  return source === 'ai' ? (
    <AiEventCollection base={props.base} chart={props.chart} mobile={props.mobile} onFocus={props.onFocus} />
  ) : (
    <MechanicalChartEventCollection {...props} />
  );
}
