import {useEffect, useMemo, useState} from 'react';
import {ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, Download, Square, Play, Check} from 'lucide-react';
import {useTimeSettings} from '../TimeSettings';
import {getAiModelStatus} from '../ai/client';
import {NativeModelSettings} from '../mobile/NativeModelSettings';
import {loadAiSettings} from '../ai/storage';
import {loadThinking} from '../ai/thinkingPreference';
import {aiKnowledgeVersion} from '../ai/knowledgeVersion';
import {timingAnswerVersion} from '../ai/timingAnswerGuide';
import {aiDayGuideVersion} from '../dayTimeline/ai';
import {AiAnswerText} from '../AiAnswerText';
import {palaceOrder, palaces} from '../knowledge';
import {supportsTimelineDate} from '../dayTimeline/dateRange';
import {validPlace, zoneWall} from '../timeBasis';
import {starSeason} from '../starSeason';
import {prepareTimingDay} from './days';
import {useTimingRecords} from './useTimingRecords';
import {timingReportKey, timingStatusLabel} from './reports';
import {
  timingTopics,
  monthDates,
  monthWeeks,
  shiftMonth,
  validMonth,
  timingRequestKey,
  timingWindow,
  timingClock,
  exactTimingClock,
  clockBasisLabel,
  dateLabel,
  defaultTimingQuestion,
  type TimingTopic,
  type TimingRequest,
  type TimingWindow,
  type TimingPick,
  type TimingDay
} from './model';
import {monthAlmanac} from './almanac';
import './calendar.css';

const viewKey = 'qinglan.calendar.view.v1';
const topicIds = Object.keys(timingTopics) as TimingTopic[];
type TopicPick = Omit<TimingPick, 'grade'> & {topic: TimingTopic; grade: TimingPick['grade'] | '日优选'};
function initialView() {
  const current = zoneWall(Date.now(), 'Asia/Shanghai').slice(0, 7),
    fallback = {
      month: current,
      topic: 'games' as TimingTopic,
      showAll: true,
      details: {} as Partial<Record<TimingTopic, string>>
    };
  try {
    const value = JSON.parse(localStorage.getItem(viewKey) || 'null');
    if (value && validMonth(value.month) && Object.hasOwn(timingTopics, value.topic))
      return {
        ...fallback,
        month: value.month,
        topic: value.topic as TimingTopic,
        showAll: value.showAll !== false,
        details: Object.fromEntries(
          Object.entries(value.details || {}).filter(([key, v]) => Object.hasOwn(timingTopics, key) && typeof v === 'string')
        ) as Partial<Record<TimingTopic, string>>
      };
  } catch {}
  return fallback;
}
function modelContext() {
  const settings = loadAiSettings();
  return [
    settings,
    loadThinking(settings.model),
    aiKnowledgeVersion,
    timingAnswerVersion,
    aiDayGuideVersion,
    'monthly-comparison-v1'
  ];
}
import {downloadBlob} from '../fileDownload';
export default function TimingCalendar({
  dayPolicy,
  onReturn,
  onSettings,
  mobile = false
}: {
  mobile?: boolean;
  dayPolicy: '23' | '00';
  onReturn: () => void;
  onSettings: () => void;
}) {
  const {settings, sharedReady} = useTimeSettings(),
    [initial] = useState(initialView);
  const [month, setMonth] = useState(initial.month),
    [topic, setTopic] = useState<TimingTopic>(initial.topic),
    [showAll, setShowAll] = useState(initial.showAll),
    [details, setDetails] = useState(initial.details);
  const [stamp, setStamp] = useState(modelContext),
    [modelChecked, setModelChecked] = useState(false),
    [modelError, setModelError] = useState('');
  const [selection, setSelection] = useState<{context: string; date: string; id: string} | null>(null),
    [dayState, setDayState] = useState<{key: string; day: TimingDay | null; error: string}>({key: '', day: null, error: ''}),
    [dayAttempt, retryDay] = useState(0);
  const request = useMemo<TimingRequest>(
    () => ({
      timeOptions: {
        solar: settings.questionSolar,
        place: settings.questionPlace,
        reference: settings.reference,
        scene: 'question'
      },
      dayPolicy
    }),
    [settings.questionSolar, settings.questionPlace, settings.reference, dayPolicy]
  );
  const requestKey = timingRequestKey(request),
    dates = useMemo(() => monthDates(month), [month]),
    weeks = useMemo(() => monthWeeks(month), [month]),
    question = details[topic] || '';
  const keys = Object.fromEntries(
    topicIds.map((id) => [id, timingReportKey(month, id, defaultTimingQuestion(id, details[id] || ''), request, stamp)])
  ) as Record<TimingTopic, string>;
  const zone = request.timeOptions.place?.zone || 'Asia/Shanghai';
  const {records, ready, busy, progress, storageError, cancelJob, run: runJob, reload} = useTimingRecords(keys, topic);
  const record = records[topic];
  const topicPicks = Object.fromEntries(topicIds.map((id) => [id, records[id].comparison?.picks || []])) as Record<
    TimingTopic,
    TimingPick[]
  >;
  const picks = topicPicks[topic],
    firstPick = picks.find((p) => p.grade === '月首选') || picks[0];
  const visibleTopics = showAll ? topicIds : [topic],
    visiblePicks: TopicPick[] = visibleTopics.flatMap((id) => topicPicks[id].map((p) => ({...p, topic: id})));
  const selectionContext = `${month}/${showAll ? 'all' : topic}/current`;
  const today = zoneWall(Date.now(), zone).slice(0, 10);
  const current = selection?.context === selectionContext;
  const todayInView = dates.includes(today) && supportsTimelineDate(today);
  const date = current
    ? selection.date
    : mobile && todayInView
      ? today
      : firstPick?.date || (todayInView ? today : dates.find(supportsTimelineDate)!);
  const almanac = useMemo(() => monthAlmanac(dates, zone), [dates, zone]);
  const byDate = new Map<string, TopicPick[]>();
  for (const item of visiblePicks) {
    const list = byDate.get(item.date) || [];
    list.push(item);
    byDate.set(item.date, list);
  }
  const choices = byDate.get(date) || [];
  const chosenId = current ? selection.id : date === firstPick?.date ? firstPick.windowId : '';
  const canAnalyzeDate = supportsTimelineDate(date),
    canAnalyzeMonth = dates.every(supportsTimelineDate);
  const dayKey = JSON.stringify([date, requestKey]),
    day = dayState.key === dayKey ? dayState.day : null;
  const windows = useMemo(() => day?.windows.map(timingWindow) || [], [day]);
  const now = Date.now();
  const selected =
    windows.find((w) => w.id === chosenId) ||
    (mobile && date === today ? windows.find((w) => w.start <= now && now < w.end) : undefined) ||
    windows.find((w) => choices.some((item) => item.topic === topic && item.windowId === w.id)) ||
    windows[0];
  const pick = selected ? picks.find((p) => p.windowId === selected.id) : undefined;
  const dayReport = record.days[date],
    report = dayReport?.report,
    reading = report?.windows.find((w) => w.windowId === selected?.id);
  const completed = Object.values(record.days).filter((d) => d.status === 'complete').length,
    canPrepare = sharedReady && validPlace(request.timeOptions.place);

  useEffect(() => {
    try {
      localStorage.setItem(viewKey, JSON.stringify({month, topic, showAll, details}));
    } catch {}
  }, [month, topic, showAll, details]);
  useEffect(() => {
    let active = true;
    const refresh = () => {
      cancelJob();
      setModelChecked(false);
      void getAiModelStatus()
        .then((status) => {
          if (active) {
            setStamp(modelContext());
            setModelError(status.ready ? '' : '请先在模型设置中选择模型，再开始分析。');
          }
        })
        .catch(() => {
          if (active) setModelError('模型状态暂时未能读取，点击分析可重试连接。');
        })
        .finally(() => {
          if (active) setModelChecked(true);
        });
    };
    refresh();
    window.addEventListener('qinglan-ai-model-settings', refresh);
    window.addEventListener('qinglan-ai-thinking-settings', refresh);
    return () => {
      active = false;
      window.removeEventListener('qinglan-ai-model-settings', refresh);
      window.removeEventListener('qinglan-ai-thinking-settings', refresh);
    };
  }, []);
  useEffect(() => {
    if (!canPrepare || !canAnalyzeDate) return;
    const abort = new AbortController();
    setDayState({key: dayKey, day: null, error: ''});
    void prepareTimingDay(date, request, abort.signal).then(
      (value) => {
        if (!abort.signal.aborted) setDayState({key: dayKey, day: value, error: ''});
      },
      (error) => {
        if (!abort.signal.aborted) setDayState({key: dayKey, day: null, error: error.message});
      }
    );
    return () => abort.abort();
  }, [canPrepare, dayKey, dayAttempt]);

  const select = (value: Pick<TimingWindow, 'date' | 'id'>, selectedTopic: TimingTopic = topic) => {
    setTopic(selectedTopic);
    setSelection({context: selectionContext, date: value.date, id: value.id});
  };
  const selectDate = (value: string) => {
    const list = byDate.get(value);
    const item = list?.find((item) => item.topic === topic) || list?.[0];
    if (item) select({date: value, id: item.windowId}, item.topic);
    else setSelection({context: selectionContext, date: value, id: ''});
  };
  const goToday = () => {
    const month = today.slice(0, 7);
    setMonth(month);
    setSelection({
      context: [month, showAll ? 'all' : topic, 'current'].join('/'),
      date: today,
      id: ''
    });
  };
  const run = (scope: string) => canPrepare && runJob({month, topic, details: question, request, scope});
  function pickDirections(item: TopicPick) {
    const entry = records[item.topic].days[item.date];
    const reading = entry?.report?.windows.find((w) => w.windowId === item.windowId);
    const chart = windows.find((w) => w.id === item.windowId);
    return (reading?.bestDirections || [])
      .map((id) => {
        const direction = palaces.find((p) => p.id === id)?.direction;
        const door = entry?.doorsByWindow?.[item.windowId]?.[id] || chart?.palaces.find((p) => p.id === id)?.currentDoor;
        return direction ? direction + (door ? '·' + door.replace(/门$/, '') : '') : '';
      })
      .filter(Boolean);
  }
  function pickButton(item: TopicPick, compact = false) {
    const window =
      windows.find((w) => w.id === item.windowId) ??
      (item.start !== undefined && item.end !== undefined ? {start: item.start, end: item.end, date: item.date} : null);
    const start = window?.start ?? Date.parse(item.windowId);
    const clock = window ? timingClock(window, zone) : Number.isFinite(start) ? zoneWall(start, zone).slice(11, 16) : '';
    const directions = pickDirections(item);
    const label = clock + (directions.length ? '(' + directions.join('、') + ')' : '');
    return (
      <button
        type="button"
        key={`${item.topic}-${item.windowId}`}
        className={`timing-pick ${item.grade === '月首选' ? 'timing-pick-first' : ''}`}
        data-topic={item.topic}
        aria-label={`${timingTopics[item.topic]} ${dateLabel(item.date)} ${label} ${item.grade}`}
        aria-pressed={topic === item.topic && selected?.id === item.windowId}
        onClick={() => select({date: item.date, id: item.windowId}, item.topic)}
      >
        {showAll && (
          <span className="timing-pick-topic">
            {compact ? timingTopics[item.topic].replace('综合', '') : timingTopics[item.topic]}
          </span>
        )}
        {!compact && <span>{dateLabel(item.date)}</span>}
        <strong className="timing-pick-clock">
          {clock}
          {directions.map((direction) => (
            <span key={direction}>({direction})</span>
          ))}
        </strong>
        <small>{item.grade}</small>
      </button>
    );
  }
  const reason = pick?.reason || reading?.analysis || '这段尚未分析。可以先查看盘面，再点击“AI分析本日”读取具体理由。';
  const sourceRows = report?.sources.filter((s) => !reading || reading.sources.includes(s.id)) || [];
  const calendarOffset = (new Date(dates[0] + 'T12:00:00Z').getUTCDay() + 6) % 7;
  const snapshot = selected;
  function dateStatus(value: string) {
    if (!showAll) return timingStatusLabel(record.days[value]);
    const entries = topicIds.map((id) => records[id].days[value]),
      done = entries.filter((d) => d?.status === 'complete').length;
    const attention = ['running', 'failed', 'clarification', 'interrupted']
      .filter((status) => entries.some((d) => d?.status === status))
      .map((status) => timingStatusLabel({status: status as 'running' | 'failed' | 'clarification' | 'interrupted'}));
    return [...attention, done ? `${done}/4已分析` : attention.length ? '' : '未分析'].filter(Boolean).join(' · ');
  }

  const [exportError, setExportError] = useState('');
  const exportReport = async (value: unknown, month: string, topic: TimingTopic) => {
    setExportError('');
    try {
      await downloadBlob(
        new Blob([JSON.stringify(value, null, 2)], {type: 'application/json'}),
        'qinglan-calendar-' + month + '-' + topic + '.json'
      );
    } catch (error) {
      setExportError(error instanceof Error ? error.message : '导出未完成');
    }
  };
  const controls = (
    <div className="timing-ai-controls">
      {showAll && (
        <div className="timing-analysis-topic">
          <label>
            当前分析{' '}
            <select aria-label="AI分析事项" value={topic} onChange={(e) => setTopic(e.target.value as TimingTopic)}>
              {topicIds.map((id) => (
                <option key={id} value={id}>
                  {timingTopics[id]}
                </option>
              ))}
            </select>
          </label>
          <small>每次分析一项，四项已有结果会一同显示。</small>
        </div>
      )}
      <label>
        补充{timingTopics[topic]}{' '}
        <textarea
          aria-label="日历择时补充事项"
          rows={2}
          value={question}
          onChange={(e) => setDetails({...details, [topic]: e.target.value})}
          placeholder="可补充行动阶段、已定路线或对方约定；不填则按该事项综合分析。"
        />
      </label>
      <div className="timing-run-actions">
        <button
          type="button"
          className="timing-run"
          disabled={!canAnalyzeDate || !ready || !canPrepare || busy || !modelChecked || dayReport?.status === 'complete'}
          onClick={() => void run(date)}
        >
          {dayReport?.status === 'complete' ? <Check size={15} /> : <Play size={15} />}{' '}
          {dayReport?.status === 'complete' ? '本日已分析' : 'AI分析本日'}
        </button>
        <button
          type="button"
          disabled={
            !canAnalyzeMonth || !ready || !canPrepare || busy || !modelChecked || record.comparisonStatus === 'complete'
          }
          onClick={() => void run('month')}
        >
          {record.comparison
            ? '本月已完成'
            : completed === dates.length
              ? '比较本月候选'
              : completed
                ? `继续本月 · 已完成${completed}/${dates.length}天`
                : `AI分析本月 · ${dates.length}天`}
        </button>
        {busy && (
          <button type="button" onClick={cancelJob}>
            <Square size={13} />
            停止
          </button>
        )}
        <button type="button" onClick={onSettings}>
          起局设置
        </button>
        {Object.keys(record.days).length > 0 && (
          <button type="button" onClick={() => exportReport({month, topic, question, request, record}, month, topic)}>
            <Download size={14} />
            导出报告
          </button>
        )}
      </div>
      <small>
        点击才调用模型。整月逐日分析后，再比较月首选与周优选；继续分析时沿用已完成的日期。切月或离开会停止当前分析并保留进度。
      </small>
      {!busy &&
        Object.entries(record.days)
          .filter(([, d]) => d.status === 'failed')
          .map(([d, value]) => (
            <p className="timing-error" role="alert" key={d}>
              {d} 分析失败：{value.error}。已完成日期保留，可继续本月或单独重试该日。
            </p>
          ))}
      {!busy &&
        Object.entries(record.days)
          .filter(([, d]) => d.status === 'clarification')
          .map(([d, value]) => (
            <p className="timing-notice" key={d}>
              {d} 待补充：{value.report?.clarificationQuestions.join('；')} 补充上方事项后再分析。
            </p>
          ))}
      {!busy && Object.values(record.days).some((d) => d.status === 'interrupted') && (
        <p role="status">分析已停止，已完成的{completed}天结果仍保留。点击继续即可。</p>
      )}
      {!canPrepare && <p role="status">{sharedReady ? '请先确认问事地点，再准备盘面。' : '正在载入已保存的问事设置…'}</p>}
      {modelError && <p role="status">{modelError}</p>}
      {mobile && <NativeModelSettings />}
      {busy && (
        <p className="timing-progress" role="status">
          {progress || '正在开始分析…'}
        </p>
      )}
      {exportError && (
        <p className="timing-error" role="alert">
          {exportError}
        </p>
      )}
      {storageError && (
        <p className="timing-error" role="alert">
          {storageError}
          {!ready && (
            <button type="button" onClick={reload}>
              重试读取
            </button>
          )}
        </p>
      )}
      {record.comparisonStatus === 'failed' && (
        <p className="timing-error" role="alert">
          本月比较失败：{record.comparisonError}。点击“比较本月候选”重试，逐日结果仍保留。
        </p>
      )}
      {record.comparisonStatus === 'interrupted' && <p role="status">本月比较已停止，逐日结果仍保留。</p>}
      {record.comparison && <p className="timing-month-summary">{record.comparison.summary}</p>}
    </div>
  );
  return (
    <section className="timing-page" aria-label="日历择时">
      {!mobile && (
        <header className="timing-heading">
          <div>
            <span className="timing-eyebrow">
              <CalendarDays size={15} /> QINGLAN · 择时手帖
            </span>
            <h1>日历择时</h1>
            <p>把一个月的安排，落到可以细看的时段。</p>
          </div>
          <button type="button" onClick={onReturn}>
            <ArrowLeft size={15} />
            返回无限画布
          </button>
        </header>
      )}
      <div className="timing-toolbar">
        <div className="timing-month-nav">
          <button
            type="button"
            aria-label="上个月"
            disabled={month === '1901-01'}
            onClick={() => setMonth(shiftMonth(month, -1))}
          >
            <ChevronLeft size={19} />
          </button>
          <label>
            <span className="sr-only">择时月份</span>
            <input
              type="month"
              aria-label="择时月份"
              min="1901-01"
              max="2099-12"
              value={month}
              onChange={(event) => {
                if (validMonth(event.target.value)) setMonth(event.target.value);
              }}
            />
          </label>
          <button
            type="button"
            aria-label="下个月"
            disabled={month === '2099-12'}
            onClick={() => setMonth(shiftMonth(month, 1))}
          >
            <ChevronRight size={19} />
          </button>
          {mobile && (
            <button type="button" className="timing-today" onClick={goToday}>
              今天
            </button>
          )}
        </div>
        <div className="timing-topics" role="group" aria-label="择时事项">
          <button type="button" aria-pressed={showAll} onClick={() => setShowAll(true)}>
            全部
          </button>
          {topicIds.map((id) => (
            <button
              type="button"
              key={id}
              data-topic={id}
              aria-pressed={!showAll && topic === id}
              onClick={() => {
                setShowAll(false);
                setTopic(id);
              }}
              aria-label={timingTopics[id]}
            >
              {mobile ? timingTopics[id].replace('综合', '') : timingTopics[id]}
            </button>
          ))}
        </div>
      </div>
      <div className="timing-basis">
        <span className="timing-source-label">
          {(showAll ? topicIds.some((id) => Object.values(records[id].days).some((d) => d.status === 'complete')) : completed)
            ? 'AI独立分析'
            : 'AI未分析'}
        </span>
        <span>
          {request.timeOptions.place?.name || '问事地点待确认'} · {request.timeOptions.solar ? '真太阳时起盘' : '北京时间起盘'}{' '}
          · <span className="timing-day-policy">{request.dayPolicy === '00' ? '00:00' : '23:00'}换日</span>
        </span>
        <strong>时段按{clockBasisLabel(zone)}显示</strong>
      </div>
      {mobile ? (
        <details className="timing-mobile-ai">
          <summary>
            {busy ? progress || '正在分析…' : dateLabel(date) + ' · AI分析本日或本月'}
            <span>
              {completed}/{dates.length}天
            </span>
          </summary>
          {controls}
        </details>
      ) : (
        controls
      )}
      <div className="timing-layout" data-all={showAll}>
        <div className="timing-overview">
          <section className="timing-calendar" aria-label={`${month}择时月历`}>
            {!mobile && (
              <header>
                <h2>
                  {month.slice(0, 4)}年 <b>{Number(month.slice(5))}</b> 月
                </h2>
                <span>{showAll ? '四项同屏 · 各自独立解读' : `本事项已分析 ${completed}/${dates.length} 天`}</span>
              </header>
            )}
            {showAll && !mobile && (
              <div className="timing-topic-legend" aria-label="事项颜色图例">
                {topicIds.map((id) => (
                  <span data-topic={id} key={id}>
                    <i aria-hidden="true" />
                    {timingTopics[id]}
                    <small>
                      {`${Object.values(records[id].days).filter((d) => d.status === 'complete').length}/${dates.length}天已分析`}
                    </small>
                  </span>
                ))}
                <p>颜色只区分事项。点击时段，查看该事项的具体理由。</p>
              </div>
            )}
            <div className="timing-weekdays" aria-hidden="true">
              {'一二三四五六日'.split('').map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
            <div className="timing-dates">
              {Array.from({length: calendarOffset}, (_, i) => (
                <div className="timing-day-blank" key={'blank' + i} />
              ))}
              {dates.map((value) => {
                const items = byDate.get(value) || [];
                const {lunar, abbreviation, term} = almanac.get(value)!;
                if (mobile) {
                  const topics = visibleTopics.filter(
                    (id) => items.some((p) => p.topic === id) || records[id].days[value]?.report?.recommendedWindowIds.length
                  );
                  const status = topics.map((id) => timingTopics[id]).join('、') || dateStatus(value);
                  return (
                    <button
                      type="button"
                      key={value}
                      className="timing-mobile-date"
                      aria-label={'查看' + value + '全部时段'}
                      aria-description={['农历' + lunar, term, status].filter(Boolean).join('，')}
                      aria-current={today === value ? 'date' : undefined}
                      disabled={!supportsTimelineDate(value)}
                      data-today={today === value}
                      aria-pressed={date === value}
                      data-first={items.some((p) => p.grade === '月首选')}
                      onClick={() => selectDate(value)}
                    >
                      <strong>{Number(value.slice(8))}</strong>
                      <small data-term={term || undefined}>{term || abbreviation}</small>
                      <span aria-hidden="true">
                        {topics.map((id) => (
                          <i data-topic={id} key={id} />
                        ))}
                        {!topics.length && records[topic].days[value]?.status === 'complete' ? '✓' : ''}
                      </span>
                    </button>
                  );
                }
                return (
                  <div
                    className="timing-date"
                    data-selected={date === value}
                    data-first={items.some((p) => p.grade === '月首选')}
                    key={value}
                  >
                    <button
                      type="button"
                      className="timing-date-number"
                      disabled={!supportsTimelineDate(value)}
                      aria-label={`查看${value}全部时段`}
                      aria-pressed={date === value}
                      title={visibleTopics
                        .map((id) => `${timingTopics[id]}：${timingStatusLabel(records[id].days[value])}`)
                        .join('；')}
                      onClick={() => selectDate(value)}
                    >
                      <strong>{Number(value.slice(8))}</strong>
                      <span>
                        {term || abbreviation}
                        {dateStatus(value) !== '未分析' ? ' · ' + dateStatus(value) : ''}
                      </span>
                    </button>
                    <div className="timing-date-picks">
                      {items.map((item) => pickButton(item, true))}
                      {visibleTopics.map((id) => {
                        const entry = records[id].days[value],
                          recommended = entry?.report?.recommendedWindowIds.length || 0;
                        return !records[id].comparison && recommended > 0 ? (
                          <button
                            type="button"
                            key={id}
                            data-topic={id}
                            className="timing-daily-pick"
                            onClick={() => select({date: value, id: entry!.report!.recommendedWindowIds[0]}, id)}
                          >
                            {showAll ? timingTopics[id].replace('综合', '') + ' · ' : ''}日优选 · {recommended}段
                          </button>
                        ) : null;
                      })}
                    </div>
                  </div>
                );
              })}
              {mobile &&
                Array.from({length: (7 - ((calendarOffset + dates.length) % 7)) % 7}, (_, i) => (
                  <div className="timing-day-blank" key={'end' + i} aria-hidden="true" />
                ))}
            </div>
            {mobile ? (
              <footer>圆点表示推荐事项，星号表示月首选。</footer>
            ) : (
              <footer>
                <span className="timing-legend-first">月首选</span>
                <span>周优选</span>
                <span>备选</span>
                <small>优选等级是本报告的选择顺序；未入选不等于不利。</small>
              </footer>
            )}
          </section>
          {mobile && (
            <section className="timing-mobile-picks" aria-live="polite">
              <h3>
                {dateLabel(date)} · {almanac.get(date)?.lunar}{' '}
                <small>{choices.length ? choices.length + ' 段入选' : dateStatus(date)}</small>
              </h3>
              <div>{choices.map((item) => pickButton(item, true))}</div>
              {visibleTopics.map((id) => {
                const entry = records[id].days[date];
                if (records[id].comparison || !entry?.report) return null;
                return (
                  <div key={id}>
                    {entry.report.recommendedWindowIds.map((windowId) =>
                      pickButton({topic: id, date, windowId, grade: '日优选', reason: ''}, true)
                    )}
                  </div>
                );
              })}
            </section>
          )}
          <details className="timing-week-group" open={!mobile}>
            <summary>每周安排</summary>
            <section className="timing-weeks" aria-label="各周入选时段">
              <h2>
                每周安排 <small>{showAll ? '全部事项' : timingTopics[topic]}</small>
              </h2>
              {weeks.map((week, i) => {
                const items = visiblePicks.filter((p) => week.includes(p.date)),
                  weekDone = week.filter((d) => record.days[d]?.status === 'complete').length;
                return (
                  <article key={week[0]}>
                    <h3>
                      <span>第{'一二三四五六'[i]}周</span>
                      {Number(week[0].slice(8))}–{Number(week.at(-1)!.slice(8))}日
                    </h3>
                    <div>
                      <div className="timing-week-picks">
                        {items.map((item) => pickButton(item))}
                        {!items.length && (
                          <p>
                            {showAll
                              ? '本周暂无推荐时段，四项分析进度可分别查看。'
                              : record.comparison
                                ? '本周未列优先时段'
                                : weekDone
                                  ? `已逐日分析 ${weekDone}/${week.length} 天，月首选与周优选待比较。`
                                  : '本周未分析，可逐日查看盘面。'}
                          </p>
                        )}
                      </div>
                      {visibleTopics.map((id) =>
                        records[id].comparison?.weeks[i]?.summary ? (
                          <p key={id}>
                            {showAll ? timingTopics[id] + '：' : ''}
                            {records[id].comparison!.weeks[i].summary}
                          </p>
                        ) : null
                      )}
                    </div>
                  </article>
                );
              })}
            </section>
          </details>
        </div>
        <aside className="timing-inspector" aria-label="时段与具体理由">
          <header>
            <span>细看一日</span>
            <label className="timing-inspector-topic" data-topic={topic}>
              查看事项
              {showAll ? (
                <select aria-label="细看事项" value={topic} onChange={(e) => setTopic(e.target.value as TimingTopic)}>
                  {topicIds.map((id) => (
                    <option key={id} value={id}>
                      {timingTopics[id]}
                    </option>
                  ))}
                </select>
              ) : (
                <strong>{timingTopics[topic]}</strong>
              )}
            </label>
            <div>
              <button
                type="button"
                aria-label="日历上一日"
                disabled={!supportsTimelineDate(dates[dates.indexOf(date) - 1] || '')}
                onClick={() => selectDate(dates[dates.indexOf(date) - 1])}
              >
                <ChevronLeft size={15} />
              </button>
              <label>
                <span className="sr-only">逐日浏览</span>
                <select aria-label="逐日浏览" value={date} onChange={(e) => selectDate(e.target.value)}>
                  {dates.map((d) => (
                    <option key={d} disabled={!supportsTimelineDate(d)} value={d}>
                      {dateLabel(d)}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                aria-label="日历下一日"
                disabled={!supportsTimelineDate(dates[dates.indexOf(date) + 1] || '')}
                onClick={() => selectDate(dates[dates.indexOf(date) + 1])}
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </header>
          {selected && (
            <div className="timing-reason" aria-live="polite">
              <span className="timing-pick-label">
                {pick?.grade || (reading ? `AI · ${reading.grade || reading.judgment}` : timingStatusLabel(dayReport))}
              </span>
              <h2>{timingClock(selected, zone)}</h2>
              <span>
                {selected.pillars[3]}时 · {selected.term} · {selected.yang ? '阳' : '阴'}遁{selected.ju}局
              </span>
              {reading?.judgment && (
                <h3>
                  {reading.judgment}
                  {reading.score === null ? '' : ` · AI ${reading.score}分`}
                </h3>
              )}
              <p>{reason}</p>
              {mobile ? (
                <button
                  type="button"
                  className="timing-view-chart"
                  onClick={() => document.getElementById('timing-selected-chart')?.scrollIntoView({block: 'start'})}
                >
                  查看此段完整盘面 ↓
                </button>
              ) : (
                <a href="#timing-selected-chart">查看此段完整盘面 ↓</a>
              )}
              <details className="timing-sources">
                <summary>依据与取法</summary>
                <p>{report?.method || '此段尚未进行AI分析。'}</p>
                {sourceRows.map((s, i) => (
                  <article key={i}>
                    <strong>{s.title}</strong>
                    <small>{s.location}</small>
                    {s.excerpt && <p>{s.excerpt}</p>}
                  </article>
                ))}
              </details>
            </div>
          )}
          {dayReport?.error && (
            <p className="timing-error" role="alert">
              分析失败：{dayReport.error}。可点击“AI分析本日”重试。
            </p>
          )}
          {report?.clarificationQuestions.map((q) => (
            <p className="timing-notice" key={q}>
              {q}
            </p>
          ))}
          {!canAnalyzeMonth && <p role="status">完整日盘支持 1901 年 1 月 3 日至 2099 年 12 月 29 日。本月可按日查看。</p>}
          {!day && canPrepare && canAnalyzeDate && (
            <p className="timing-notice" role={dayState.error ? 'alert' : 'status'}>
              {dayState.key === dayKey && dayState.error ? (
                <>
                  {dayState.error}
                  <button type="button" onClick={() => retryDay((n) => n + 1)}>
                    重试盘面
                  </button>
                </>
              ) : (
                '正在准备这一天的实际时段…'
              )}
            </p>
          )}
          <section className="timing-day-windows" aria-label={`${date}完整时段`}>
            <h3>
              完整时段 <small>{windows.length ? `${windows.length}段` : '待准备'}</small>
            </h3>
            <ol>
              {windows.map((window) => {
                const candidate = picks.find((p) => p.windowId === window.id),
                  ai = report?.windows.find((w) => w.windowId === window.id),
                  daily = report?.recommendedWindowIds.includes(window.id);
                return (
                  <li key={window.id}>
                    <button type="button" aria-pressed={selected?.id === window.id} onClick={() => select(window)}>
                      <strong>{timingClock(window, zone)}</strong>
                      <span>{window.pillars[3]}时</span>
                      <small>{candidate?.grade || (daily ? '日优选' : ai?.grade || '未分析')}</small>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        </aside>
      </div>
      {snapshot && (
        <section className="timing-snapshot" id="timing-selected-chart" aria-label="所选时段完整盘面">
          <header>
            <div>
              <span className="timing-eyebrow">本次实际盘面</span>
              <h2>
                {dateLabel(date)} · {timingClock(selected, zone)}
              </h2>
              <p>
                {selected.pillars.join(' / ')} · {selected.term} · {selected.yang ? '阳' : '阴'}遁{selected.ju}局 ·{' '}
                {selected.yuan}
              </p>
            </div>
            <span>
              {clockBasisLabel(zone)}
              <small>南在上 · 北在下</small>
            </span>
          </header>
          {(selected.five || selected.tomb) && (
            <p className="timing-window-flags">
              {selected.five ? '五不遇时' : ''}
              {selected.five && selected.tomb ? ' · ' : ''}
              {selected.tomb ? '时干入墓' : ''}
            </p>
          )}
          <div className="timing-nine-palaces">
            {palaceOrder.map((id) => {
              const palace = selected.palaces.find((p) => p.id === id)!;
              const relevant = pick?.door ? palace.currentDoor === pick.door : reading?.bestDirections.includes(id);
              return (
                <article key={id} data-relevant={relevant || undefined}>
                  <header>
                    <strong>{palace.name}</strong>
                    <span>
                      {palace.direction} · {palace.element}
                    </span>
                  </header>
                  {id === 5 ? (
                    <>
                      <b>中五 · 天禽本位</b>
                      <p>地盘 {palace.earth}</p>
                      <small>天禽随芮，寄干见实际寄宫。</small>
                    </>
                  ) : (
                    <>
                      <b>
                        {palace.currentStar} <em>{palace.currentDoor}</em>
                      </b>
                      <p>
                        {palace.deity} · {palace.season || starSeason(palace.currentStar, selected.pillars[1][1])?.state}
                      </p>
                      <p>
                        天 {palace.heaven} ／ 地 {palace.earth}
                        {palace.residentStem ? ` ／ 寄 ${palace.residentStem}` : ''}
                      </p>
                      <small>
                        {[palace.voidBranches.length ? palace.voidBranches.join('') + '空' : '', palace.horse ? '时马' : '']
                          .filter(Boolean)
                          .join(' · ')}
                      </small>
                    </>
                  )}
                  {palace.hits.length > 0 && (
                    <details>
                      <summary>本宫标识 · {palace.hits.length}</summary>
                      <p>{palace.hits.map((h) => h.name).join('、')}</p>
                    </details>
                  )}
                </article>
              );
            })}
          </div>
          <details className="timing-exact-basis">
            <summary>实际起止与校时详情</summary>
            <p>
              {clockBasisLabel(zone)}：{exactTimingClock(selected.start, zone)} 至 {exactTimingClock(selected.end, zone)}
              ，结束时刻不含在内。
            </p>
            <p>
              北京时间：{exactTimingClock(selected.start, 'Asia/Shanghai')} 至 {exactTimingClock(selected.end, 'Asia/Shanghai')}
              。
            </p>
            {selected.timeBasis && (
              <>
                <p>
                  起点采用{selected.timeBasis.solar ? '真太阳时' : '北京时间'}：
                  {selected.timeBasis.effectiveWall.replace('T', ' ')}。换日：
                  {request.dayPolicy === '23' ? '23:00' : '00:00'}。
                </p>
                {selected.timeBasis.solar && (
                  <p>
                    经度／区时差 {selected.timeBasis.longitudeMinutes.toFixed(2)} 分，均时差{' '}
                    {selected.timeBasis.equationMinutes.toFixed(2)} 分，共校正 {selected.timeBasis.correctionMinutes.toFixed(2)}{' '}
                    分。
                  </p>
                )}
              </>
            )}
          </details>
          {report && (
            <details className="timing-day-summary">
              <summary>本日完整解读</summary>
              <AiAnswerText text={report.summary} />
              {report.actions.map((action) => (
                <p key={action}>{action}</p>
              ))}
            </details>
          )}
        </section>
      )}
      <details className="timing-help">
        <summary>？怎样使用日历择时</summary>
        <p>
          选择“全部”，四项择时用不同颜色放进同一张月历和每周安排；也可只看一项。颜色只区分事项，月首选、周优选、备选分别标明；点击时段，查看该事项的具体理由。点日期或“逐日浏览”可看当天全部时段。
        </p>
        <p>
          日历按问事地点的日期显示。农历标注对应同一公历日期，不随真太阳时和换日设置移动。节气按实际时刻交接，日时柱按所选北京时间或真太阳时与换日时间切分；遇交节或跨日时同一时辰会拆成多段，完整边界可展开盘面下方详情。
        </p>
        <p>选择整月分析后，AI 会逐日分析，再比较月首选、周优选和备选；继续分析时沿用已完成的日期。</p>
        <p>本页按已保存的问事地点起盘；切换月份、切换事项和查看已保存结果不重新调用模型。</p>
      </details>
    </section>
  );
}
