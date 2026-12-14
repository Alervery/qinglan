import {useCanvasLayout} from './useCanvasLayout';
import {useCanvasBearing, useCanvasGestures} from './useCanvasGestures';
import {useCanvasFiles} from './useCanvasFiles';
import {projectionPreferences, type DesktopProjectionSession} from './desktopProjectionSession';
import {retryCloud, useCloudIssue} from './cloud/recovery';
import {DesktopProjectionControls} from './DesktopProjectionControls';
import {useDesktopProjectionPublisher} from './useDesktopProjectionPublisher';
import {useCanvasPreferences, type CanvasPreferences} from './canvasPreferences';
import {initialCanvasDesign, baseCenter} from './canvasInitialDesign';
import type {WordCard} from './CanvasWordCard';
import {NativeModelSettings} from './mobile/NativeModelSettings';
import {NativeCompassDriver} from './NativeCompassControl';
import {sourceCanvasTextFacingElement} from './canvasTextFacing';
import {resolveCompassGlyphHit} from './compassGlyphAtlas';
import {MobileUpright, UprightModeSetting, UprightModeToggle} from './mobile/MobileUpright';
import './mobile/mobileUprightHost.css';
import {useAiAnalysis, useCurrentAiReport} from './AiAnalysisContext';
import {MapPanel, readMapState, type MapCandidate} from './mobile';
import {bestDirectionPalaces} from './directionHighlight';
import {specialistFocusDoors} from './purposeGold';
import {useLocalPurpose, useLocalPurposeDetail} from './scoring/purposePreference';
import {useScoringSystem, useQfdkPurpose} from './scoring/systemPreference';
import {ChartTimeControls} from './ChartTimeControls';
import {rangeMinDate, rangeMaxDate, supportsDemoInstant} from './dayTimeline/dateRange';
import {MobileCalendar} from './mobile/MobileCalendar';
import {MobileCanvasNavigation, MobileFeaturePanel} from './MobileCanvasNavigation';
import {PalaceReading, buildPalaceReadings} from './PalaceReading';
import {DayTimeline} from './DayTimeline';
import {ScoringSettings} from './scoring/ScoringSettings';
import type {ScoreReport} from './scoring/runtime';
import {ChartEventCollection} from './CanvasEventCollectionPanel';
import {mechanicalActor} from './mechanicalRolePreferences';
import {CanvasSnapshotBoundary} from './CanvasSnapshotBoundary';
import {useProjectedCanvasDesign} from './useProjectedCanvasDesign';
import {PersonProfile} from './PersonProfile';
import {useTimeSettings, TimeControls} from './TimeSettings';
import {basisLabel, basisOptions, type TimeOptions} from './timeBasis';
import {CanvasAuspiceEffects} from './CanvasAuspiceEffects';
import {MechanicalRoleSettings, useMechanicalRoleConfirmation} from './mechanicalRolePreferences';
import {CanvasEventBadges} from './CanvasMatchedEvents';
import {CelestialCompassFrame} from './CelestialCompassFrame';
import {celestialMobileScenes, validateCelestialMobileScene, fitCelestialMobileView} from './canvasCelestialMobile';
import {AppTimeInfo} from './AppTimeInfo';
import {CompassPurposeHighlight} from './CompassPurposeHighlight';
import type {IntentReading} from './intent';
import {mobileCanvasShape} from './canvasDisplayMode';
import {CompassSensor} from './CompassSensor';
import {CompassAppDock} from './CompassAppDock';
import {CanvasPhoneReader, PhoneCompassLabels, phoneReadingRings} from './CanvasPhoneReader';
import {celestialFill, celestialColors, celestialSvgStyles} from './canvasCelestial';
import './canvasCelestial.css';
import {projectCanvasRing, currentCenterNote, canvasAuditSnapshot} from './canvasScene';
import {validateMotionStyle} from './canvasMotion';
import {useWorkingChart} from './useWorkingChart';
import {SquareCanvas, squareMetrics, squareOrigin} from './SquareCanvas';
import {CanvasCenter, centerRingValue} from './CanvasCenter';
import {canvasCenterRadius, ringThickness, timeStableRingWidth} from './canvasModel';
import {CanvasPerformancePanel} from './CanvasPerformancePanel';
import {CalendarDays, UserRound, SlidersHorizontal, BookOpen} from 'lucide-react';
import {useCanvasViewport, useResponsiveCanvasViewport, fitCanvasView, fitMobileCanvasView} from './canvasViewport';
import {useCanvasViewportTransition} from './useCanvasViewportTransition';
import {paletteMaterials, validatePalette, validateSolidFill, validateSolidColor, solidSvgStyles} from './canvasPalette';
import {jadeDoorForChart} from './jadeDoor';
import {guiNetPosition} from './guiNet';
import {doorPalaceRelation} from './doorPalaceRelation';
import {starSeason} from './starSeason';
import {ensureFourSymbols} from './fourSymbols';
import {stemAddition} from './stemAddition';
import {lazy, Suspense, memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {
  Circle,
  Octagon,
  Plus,
  Minus,
  Move,
  MousePointer2,
  Maximize2,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Download,
  Upload,
  Bookmark,
  Trash2,
  Leaf,
  Undo2,
  Redo2
} from 'lucide-react';
import type {Chart} from './domain';
import {
  newRing,
  moveRing,
  polar,
  layoutBounds,
  zoomAt,
  directions,
  directionPalaces,
  type CanvasDesign,
  type CanvasRing
} from './canvasModel';
import {palaces, jiazi} from './knowledge';
import {lookup, functionText} from './knowledgeBase/readerIndex';
import {formatTime, solarAt} from './engine';
import './canvas.css';
import './compassApp.css';
import {cloudEdition, cloudOrigin} from './cloud/client';
import {CloudConnectionButton} from './cloud/CloudGate';
import {CloudSuggestionButton} from './cloud/CloudSuggestions';
import {useCloudAnalysis} from './cloud/useAnalysis';
import {generalWindow} from './monthGeneral';
import {extensionTemplates, makeExtensionRing} from './extensionRings';
import {extensionDisplayCells} from './extensionLayout';
import {hourTomb, stagesFor, lifeStarts} from './lifeStages';
import {fiveNotMeet, fiveNotMeetProof} from './fiveNotMeet';
import {stemPolarityLabel, qimenHourGroup} from './stemClassifications';
import {CanvasRingScene} from './CanvasRingScene';
import {canvasRingState, color, elementOf, polygon, describeCanvasChart, type CanvasMode} from './canvasPresentation';
import {showCanvasWord, type WordHit} from './canvasWordHit';
const CanvasLearningGuide = lazy(() => import('./CanvasLearningGuide'));
const CanvasWordCard = lazy(() => import('./CanvasWordCard'));
const canvasModeLabels: Record<CanvasMode, string> = {base: '本位绘图', teach: '教学排盘', demo: '变化演示', live: '实时模式'};
const canvasModeDescriptions: Record<CanvasMode, string> = {
  base: '显示固定宫位和星门本位，天地盘干沿用示例盘的位置。',
  teach: '在固定底图上手选阴阳遁、局数和时柱，排一张教学盘；不代表实际公历时间。',
  demo: '按所选公历时间计算，手动切换时辰观察变化，不自动追随设备时钟。',
  live: '按当前时间与节气、时辰边界自动更新。'
};
function loadCanvasModes(storage: CanvasPreferences): CanvasMode[] {
  const defaults: CanvasMode[] = ['base', 'teach', 'demo', 'live'];
  try {
    const raw = JSON.parse(storage.getItem('qinglan-canvas-mode-order') || 'null');
    return Array.isArray(raw) && raw.length === 4 && new Set(raw).size === 4 && raw.every((m) => defaults.includes(m))
      ? raw
      : defaults;
  } catch {
    return defaults;
  }
}
import {useCanvasTypography, useCanvasAppearance} from './useCanvasAppearance';
import {useMobileCanvas} from './useMobileCanvas';
export const PalaceCanvas = memo(function PalaceCanvas({
  chart: incomingChart,
  questionPolicy,
  phoneReading = false,
  onDisplay,
  onOpenLibrary,
  workbenchActive = true,
  cloudProblem = '',
  projectionSession,
  projectionRevision = 0
}: {
  phoneReading?: boolean;
  onDisplay?: (mobile: boolean) => void;
  questionPolicy?: '23' | '00';
  projectionRevision?: number;
  projectionSession?: DesktopProjectionSession;
  chart: Chart;
  cloudProblem?: string;
  onOpenLibrary?: () => void;
  workbenchActive?: boolean;
}) {
  const storage = useCanvasPreferences();
  const {
    appLearning,
    setAppLearning,
    mobileSection,
    openMobileSection,
    appSettings,
    readingPalace,
    chooseAppPalace,
    readerVisible,
    showOuterLabels,
    setOuterLabels,
    openMobileAsk,
    mobileAskOpen,
    uprightChat,
    setUprightChat,
    mobileLightHost,
    setMobileLightHost,
    uprightLightHost,
    setUprightLightHost
  } = useMobileCanvas(phoneReading, onDisplay);
  const bearing = useCanvasBearing(phoneReading);
  const {compassTracking, bearingFrame, gestureActive, lastGestureWasDrag, updateHeading} = bearing;
  const timing = useTimeSettings();
  const {profile: personProfile, setProfile: setPersonProfile} = timing;
  const [purposeReading, setPurposeReading] = useState<IntentReading | null>(null);
  const readingRestore = useRef<{x: number; y: number; scale: number} | null>(null);
  const [desktopPanel, setDesktopPanel] = useState<'setup' | 'profile' | 'appearance' | 'help' | null>(null);
  const desktopDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = desktopDialog.current;
    if (desktopPanel && !phoneReading) {
      if (!dialog?.open) dialog?.showModal();
    } else if (dialog?.open) dialog.close();
  }, [desktopPanel, phoneReading]);
  const appearance = useCanvasAppearance(phoneReading);
  const {
    palette,
    setPalette,
    edgeFit,
    setEdgeFit,
    solidFill,
    setSolidFill,
    solidColor,
    setSolidColor,
    mobileCelestialScene,
    setMobileCelestialScene,
    motionStyle,
    setMotionStyle,
    emojiEnabled,
    setEmojiEnabled,
    showStemAddition,
    setShowStemAddition,
    showZodiac,
    setShowZodiac,
    showStemTitles,
    setShowStemTitles,
    typePanelOpen,
    setTypePanelOpen
  } = appearance;
  const [wordCard, updateWordCard] = useState<WordCard | null>(null);
  const setWordCard = (value: WordCard | null) =>
    updateWordCard(
      value ? {...value, exampleChart: value.exampleChart || chart, exampleMode: value.exampleMode || canvasMode} : null
    );
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setWordCard(null);
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, []);
  const showWord = (event: WordHit) =>
    showCanvasWord(event, {presentation, canvasMode, localActor, lifeStem, design, setWordCard});
  const [snapshot, setSnapshot] = useState<Chart | null>(() =>
    projectionSession && !projectionSession.live ? projectionSession.chart : null
  );
  const [workingBasis, setWorkingBasis] = useState<{options: TimeOptions; dayPolicy: '23' | '00'} | null>(null);
  const [livePreview, setLivePreview] = useState<{ms: number; options: TimeOptions; dayPolicy: '23' | '00'} | null>(null);
  const [gentleMotion, setGentleMotion] = useState(
    () => !projectionSession && storage.getItem('qinglan-canvas-motion') !== 'false'
  );
  const [teachGeneral, setTeachGeneral] = useState('登明');
  const [teachYang, setTeachYang] = useState(true);
  const [teachJu, setTeachJu] = useState(1);
  const [teachTime, setTeachTime] = useState('甲子');
  const [canvasMode, setCanvasModeState] = useState<CanvasMode>(projectionSession?.mode || 'live');
  const [demoTime, setDemoTime] = useState(Date.parse(incomingChart.inputTime));
  const setCanvasMode = (mode: CanvasMode) => {
    setSnapshot(null);
    setWorkingBasis(null);
    setLivePreview(null);
    setCanvasModeState(mode);
  };
  const connectionIssue = useCloudIssue();
  const {chart, cloudReading, cloudReadError} = useWorkingChart({
    incoming: incomingChart,
    mode: canvasMode,
    snapshot,
    preview: livePreview,
    demoTime,
    basis: workingBasis,
    timing,
    teaching: {yang: teachYang, ju: teachJu, timePillar: teachTime},
    beforeReplace: () => captureMotion()
  });
  const switchSolarTime = () => {
    captureMotion();
    if (snapshot) {
      const options = basisOptions(snapshot.timeBasis);
      setDemoTime(Date.parse(snapshot.inputTime));
      setWorkingBasis(options ? {options, dayPolicy: snapshot.dayPolicy as '23' | '00'} : null);
      setSnapshot(null);
      setCanvasModeState('demo');
    }
  };
  const setDemoInstant = (instant: number) => {
    if (!supportsDemoInstant(instant)) return;
    captureMotion();
    const options = basisOptions(chart.timeBasis);
    setWorkingBasis(options ? {options, dayPolicy: chart.dayPolicy as '23' | '00'} : null);
    setSnapshot(null);
    setLivePreview(null);
    setCanvasModeState('demo');
    setDemoTime(instant);
  };
  const demoMs = Date.parse(chart.inputTime);
  const demoControls = (
    <>
      <button disabled={!supportsDemoInstant(demoMs - 7200000)} onClick={() => setDemoInstant(demoMs - 7200000)}>
        上一时辰
      </button>
      <input
        aria-label="演示时间（北京时间）"
        type="datetime-local"
        title={'演示支持' + rangeMinDate + '至' + rangeMaxDate + '，边缘日期为校时留出跨日空间'}
        value={new Date(demoMs + 28800000).toISOString().slice(0, 16)}
        min={rangeMinDate + 'T00:00'}
        max={rangeMaxDate + 'T23:59'}
        onChange={(e) => setDemoInstant(Date.parse(e.target.value + '+08:00'))}
      />
      <button disabled={!supportsDemoInstant(demoMs + 7200000)} onClick={() => setDemoInstant(demoMs + 7200000)}>
        下一时辰
      </button>
    </>
  );
  const previewHour = (ms: number, options: TimeOptions) => {
    captureMotion();
    setSnapshot(null);
    setWorkingBasis(null);
    setLivePreview({ms, options, dayPolicy: chart.dayPolicy as '23' | '00'});
    setCanvasModeState('live');
  };
  const returnLive = () => {
    captureMotion();
    setSnapshot(null);
    setWorkingBasis(null);
    setLivePreview(null);
    setCanvasModeState('live');
    window.dispatchEvent(new Event('qinglan-return-live'));
  };
  const replayTime = (ms: number, options?: TimeOptions, original?: Chart) => {
    captureMotion();
    setLivePreview(null);
    setDemoTime(ms);
    setSnapshot(original || null);
    setWorkingBasis(options ? {options, dayPolicy: chart.dayPolicy === '00' ? '00' : '23'} : null);
    setCanvasModeState('demo');
    if (readerVisible) openMobileSection('compass');
  };
  const [canvasModeOrder, setCanvasModeOrder] = useState(() => loadCanvasModes(storage));
  const modeDrag = useRef<CanvasMode | null>(null);
  const insertMode = (to: CanvasMode) => {
    const from = modeDrag.current;
    if (!from || from === to) return;
    const next = canvasModeOrder.filter((m) => m !== from);
    next.splice(next.indexOf(to), 0, from);
    setCanvasModeOrder(next);
    try {
      storage.setItem('qinglan-canvas-mode-order', JSON.stringify(next));
    } catch {}
    modeDrag.current = null;
    setMessage('模式顺序已保存；刷新后始终进入实时模式。');
  };
  const [urgency, setUrgency] = useState<'none' | 'urgent' | 'flexible'>('none');
  const presentation = useMemo(() => describeCanvasChart(chart), [chart]);
  const {monthContext, alignment, hourStem, readingPlate, readingName, effectiveHourStem, earthHourPalace, skyHourPalace} =
    presentation;
  useEffect(() => {
    const refresh = () => {
      captureMotion();
      setSnapshot(null);
      setLivePreview(null);
      setWorkingBasis(null);
      setCanvasModeState('live');
      window.dispatchEvent(new Event('qinglan-return-live'));
    };
    window.addEventListener('qinglan-force-chart-refresh', refresh);
    return () => window.removeEventListener('qinglan-force-chart-refresh', refresh);
  }, [incomingChart.dayPolicy, timing.key]);
  const analysisState = useAiAnalysis(),
    aiReport = useCurrentAiReport(chart);
  const [mapCandidates, setMapCandidates] = useState<MapCandidate[]>(() => readMapState().candidates);
  const mapLocations = useMemo(() => ({pivot: readMapState().pivot, candidates: mapCandidates}), [mapCandidates]);
  const [mapPurpose] = useLocalPurpose(),
    [mapVariant] = useLocalPurposeDetail(mapPurpose);
  const mapSystem = useScoringSystem(),
    mapQfdkPurpose = useQfdkPurpose();
  const localFocusDoors = useMemo(
    () =>
      analysisState.source === 'local' && canvasMode !== 'base' && chart.timeBasis?.scene !== 'birth'
        ? specialistFocusDoors(mapPurpose, mapVariant, mapSystem)
        : [],
    [analysisState.source, canvasMode, chart.timeBasis?.scene, mapPurpose, mapVariant, mapSystem]
  );
  const [localAnalysisReport, setLocalAnalysisReport] = useState<ScoreReport | null>(null),
    [localAnalysisRevision, setLocalAnalysisRevision] = useState(0);
  const receiveLocalAnalysis = useCallback((r: ScoreReport | 'current' | null) => {
    setLocalAnalysisReport(r === 'current' ? null : r);
    if (r) setLocalAnalysisRevision((v) => v + 1);
  }, []);
  const [actionRole, setActionRole] = useState<'none' | 'guest' | 'host'>('guest');
  const confirmMechanicalRole = useMechanicalRoleConfirmation();
  const localActor =
    projectionSession?.actor || mechanicalActor(confirmMechanicalRole, actionRole === 'host' ? 'master' : 'client');
  useEffect(() => {
    if (!confirmMechanicalRole) setActionRole('guest');
  }, [confirmMechanicalRole]);
  const isCloudChart = cloudEdition && !!cloudOrigin(chart) && chart.timeBasis?.scene !== 'birth';
  const cloudReadingModel = useCloudAnalysis(
    chart,
    {purpose: mapPurpose, variant: mapVariant, actor: localActor, system: mapSystem, qfdkPurpose: mapQfdkPurpose},
    canvasMode !== 'base' && analysisState.source === 'local'
  );
  const mobileReadings = useMemo(
    () =>
      readerVisible
        ? isCloudChart
          ? cloudReadingModel?.readings || null
          : buildPalaceReadings(chart, mapPurpose, localActor, mapVariant, mapSystem, mapQfdkPurpose)
        : null,
    [readerVisible, chart, mapPurpose, localActor, mapVariant, mapSystem, mapQfdkPurpose, isCloudChart, cloudReadingModel]
  );
  const mapDirections = useMemo(
    () =>
      analysisState.source === 'ai'
        ? aiReport?.bestDirections || []
        : isCloudChart
          ? cloudReadingModel?.best || []
          : bestDirectionPalaces(chart, localActor, mapPurpose, mapVariant, mapSystem, mapQfdkPurpose),
    [
      analysisState.source,
      aiReport,
      chart,
      localActor,
      mapPurpose,
      mapVariant,
      mapSystem,
      mapQfdkPurpose,
      isCloudChart,
      cloudReadingModel
    ]
  );
  const [lifeReference, setLifeReference] = useState<'hour' | 'day' | 'manual'>(() => {
    const r = storage.getItem('qinglan-life-reference');
    return r === 'day' || r === 'manual' ? r : 'hour';
  });
  const [manualLifeStem, setManualLifeStem] = useState(() => {
    const v = storage.getItem('qinglan-life-stem') || '甲';
    return lifeStarts[v] ? v : '甲';
  });
  const lifeStem =
    lifeReference === 'hour' ? chart.pillars[3][0] : lifeReference === 'day' ? chart.pillars[2][0] : manualLifeStem;
  const timeTomb = hourTomb(chart.pillars[3]);
  const fiveCondition = fiveNotMeet(chart.pillars[2][0], chart.pillars[3][0]);
  useEffect(() => {
    if (storage.readOnly) return;
    try {
      storage.setItem('qinglan-life-reference', lifeReference);
      storage.setItem('qinglan-life-stem', manualLifeStem);
    } catch {
      setMessage('本次十二长生设置未能保存，请检查本机剩余空间。');
    }
  }, [storage, lifeReference, manualLifeStem]);
  const generalInfo = useMemo(() => generalWindow(Date.parse(chart.inputTime)), [chart.inputTime]);
  const activeGeneral = canvasMode === 'teach' ? teachGeneral : generalInfo.name;
  const aiDisplay = useMemo(
    () => ({lifeReference, lifeStem, monthGeneral: activeGeneral}),
    [lifeReference, lifeStem, activeGeneral]
  );
  const ringState = (ring: CanvasRing) => canvasRingState(ring, canvasMode);
  const lunar = useMemo(() => solarAt(Date.parse(chart.inputTime)).getLunar(), [chart.inputTime]);
  const projectDesign = useCallback(
    (d: CanvasDesign) => ({
      ...d,
      centerText: canvasMode === 'base' ? baseCenter(chart) : currentCenterNote(chart),
      rings: d.rings.map((r) => projectCanvasRing(r, {chart, base: canvasMode === 'base', general: activeGeneral, lifeStem}))
    }),
    [canvasMode, chart, activeGeneral, lifeStem]
  );
  const [design, setDesign] = useProjectedCanvasDesign(
    () => {
      const d = projectionSession?.design || initialCanvasDesign(chart, storage);
      if (!phoneReading) return d;
      let shape: CanvasDesign['shape'] = 'octagon';
      try {
        shape = mobileCanvasShape(storage.getItem('qinglan-mobile-shape'));
      } catch {}
      return {...d, shape};
    },
    chart.fingerprint + '|' + canvasMode + '|' + activeGeneral + '|' + lifeStem,
    projectDesign
  );
  const [selected, setSelected] = useState<string | 'center'>('center');
  const viewport = useCanvasViewport();
  const {stage, svg, viewRef, setView, endPan} = viewport;
  const view = viewRef.current;
  const [tool, setTool] = useState<'select' | 'pan'>(() => {
    try {
      return storage.getItem('qinglan-canvas-tool-v1') === 'pan' ? 'pan' : 'select';
    } catch {
      return 'select';
    }
  });
  useEffect(() => {
    try {
      storage.setItem('qinglan-canvas-tool-v1', tool);
    } catch {}
  }, [tool]);
  const [target, setTarget] = useState<number | null>(null);
  const [moving, setMoving] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [past, setPast] = useState<CanvasDesign[]>([]);
  const [future, setFuture] = useState<CanvasDesign[]>([]);
  const [template, setTemplate] = useState('自定义圈');
  const uprightActive = useRef(false);
  const updateUprightMode = useCallback((active: boolean) => {
    if (uprightActive.current === active) return;
    uprightActive.current = active;
    const workspace = stage.current?.closest('.canvas-workspace');
    workspace?.setAttribute('data-upright-active', String(active));
    if (active) svg.current?.pauseAnimations();
    else svg.current?.unpauseAnimations();
    window.dispatchEvent(new CustomEvent('qinglan-upright-mode', {detail: {active}}));
  }, []);
  const layoutChartKey = chart.fingerprint + '|' + canvasMode + '|' + analysisState.source + '|' + (aiReport?.id || '');
  const {typeSettings, setTypeSettings, resetTypeSettings} = useCanvasTypography(phoneReading, design.shape);
  const fillCenter = () => {
    change({...design, centerText: baseCenter(chart)});
    setMessage('已填写本位中宫。');
  };
  const lifeEnabled = design.rings.some((r) => r.system === 'lifeStages');
  const toggleLife = () => {
    if (lifeEnabled) {
      change({...design, rings: design.rings.filter((r) => r.system !== 'lifeStages')});
      if (design.rings.find((r) => r.id === selected)?.system === 'lifeStages') setSelected('center');
    } else if (design.rings.length < 24)
      change({
        ...design,
        rings: [...design.rings, {...newRing(`十二长生 · 参考${lifeStem}`, stagesFor(lifeStem), 'ivory'), system: 'lifeStages'}]
      });
  };
  const displayRings = useMemo(() => {
    const rings = moving !== null && target !== null ? moveRing(design, moving, target).rings : design.rings;
    return phoneReading
      ? phoneReadingRings(rings)
      : rings.map((r) => ({...r, width: r.width ?? timeStableRingWidth(r, design.ringWidth)}));
  }, [design, moving, target, phoneReading]);
  const bounds = useMemo(() => layoutBounds(design, displayRings), [design, displayRings]);
  const outerRadius = useMemo(
    () => (design.shape === 'square' ? squareMetrics(displayRings).extent : bounds.at(-1)?.outer || design.centerRadius),
    [design.shape, design.centerRadius, bounds, displayRings]
  );
  const {
    captureMotion,
    beforeSceneChange,
    layoutRenderKey,
    layoutRevision,
    readerReady,
    readerContent,
    additionObstacles,
    drawAdditions,
    canvasSearch,
    setCanvasSearch,
    searchHits,
    searchIndex,
    locateSearch
  } = useCanvasLayout({
    viewport,
    appearance,
    presentation,
    typeSettings,
    design,
    displayRings,
    bounds,
    phoneReading,
    readerVisible,
    canvasMode,
    gentleMotion,
    layoutChartKey,
    localActor,
    localFocusDoors,
    lifeStem,
    activeGeneral,
    gestureActive,
    moving,
    target
  });
  useDesktopProjectionPublisher(svg, !phoneReading && workbenchActive && !cloudEdition, {
    radius: outerRadius * (design.shape === 'square' ? Math.SQRT2 : 1) + 48,
    centerRadius: canvasCenterRadius(design),
    layoutKey:
      layoutRenderKey +
      '|' +
      layoutRevision +
      '|' +
      mapSystem +
      '|' +
      mapQfdkPurpose +
      '|' +
      mapPurpose +
      '|' +
      mapVariant +
      '|' +
      solidFill +
      '|' +
      solidColor,
    session: () => ({
      version: 1,
      chart,
      design,
      mode: canvasMode,
      live: canvasMode === 'live' && !snapshot && !livePreview && chart.timeBasis?.scene !== 'birth',
      actor: localActor,
      preferences: projectionSession?.preferences ?? projectionPreferences(localStorage),
      analysis: {source: analysisState.source, report: aiReport}
    }),
    sessionRevision: projectionSession ? projectionRevision : undefined
  });
  const additionRadius =
    Math.max(
      design.centerRadius,
      ...displayRings.flatMap((r, i) => (['heaven', 'earth'].includes(r.binding || '') ? [bounds[i].outer] : []))
    ) + 32;
  const change = (next: CanvasDesign) => {
    if (phoneReading && next.shape !== design.shape) {
      try {
        storage.setItem('qinglan-mobile-shape', next.shape);
      } catch {}
    }
    setPast((p) => [...p, design].slice(-60));
    setFuture([]);
    setDesign(next);
  };
  const fitGeometryKey = useMemo(
    () => JSON.stringify([design.shape, design.centerRadius, bounds, design.shape === 'square' ? outerRadius : null]),
    [design.shape, design.centerRadius, bounds, outerRadius]
  );
  const fitForSize = (width: number, height: number) => {
    const outer = outerRadius;
    const radius = outer + 32;
    return phoneReading && palette === 'celestial' && !edgeFit
      ? fitCelestialMobileView(width, height, radius, mobileCelestialScene, design.shape === 'square')
      : phoneReading
        ? fitMobileCanvasView(
            width,
            height,
            palette === 'celestial' ? (outer + 18) * 1.035 : outer,
            design.shape,
            compassTracking
          )
        : fitCanvasView(width, height, radius);
  };
  const fit = () => {
    const el = stage.current;
    if (el) setView(fitForSize(el.clientWidth, el.clientHeight));
  };
  useLayoutEffect(() => {
    if (phoneReading && stage.current) fit();
  }, [phoneReading, fitGeometryKey, palette, mobileCelestialScene, compassTracking, edgeFit]);
  useLayoutEffect(() => {
    if (!phoneReading) {
      if (readingRestore.current) {
        setView(readingRestore.current);
        readingRestore.current = null;
      } else fit();
    }
  }, [phoneReading]);
  const toggleAppFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
      openMobileSection('compass');
    } catch {
      setWordCard({name: '全屏显示', brief: '当前浏览器没有允许全屏。可以继续使用当前页面。', x: 12, y: 70});
    }
  };
  const openMobile = () => {
    readingRestore.current = {...viewRef.current};
    onDisplay?.(true);
    setWordCard(null);
  };
  const readable = () => {
    const el = stage.current;
    if (el) setView({x: el.clientWidth / 2, y: el.clientHeight / 2, scale: 1.25});
  };
  const focusRing = (id: string) => {
    setSelected(id);
  };
  useResponsiveCanvasViewport({
    stage,
    viewRef,
    setView,
    endPan,
    phone: phoneReading,
    geometryKey: JSON.stringify([fitGeometryKey, palette, mobileCelestialScene, compassTracking, edgeFit]),
    fitForSize
  });
  useCanvasViewportTransition(stage, phoneReading);
  const {down, move, release, listDrag, suppressClick} = useCanvasGestures({
    viewport,
    bearing,
    design,
    bounds,
    phoneReading,
    tool,
    target,
    showWord,
    change,
    setSelected,
    setMoving,
    setTarget,
    setMessage
  });
  const add = () => {
    if (template === '四象〔固定方位〕') {
      const next = ensureFourSymbols(design);
      change(next);
      setMessage(next === design ? '四象圈已存在或圈数已达上限。' : '已添加四象固定圈。');
      return;
    }
    if (design.rings.length >= 24) {
      setMessage('最多24圈。');
      return;
    }
    const extension = extensionTemplates.find((t) => t.name === template);
    if (extension) {
      const ring = makeExtensionRing(extension);
      change({...design, rings: [...design.rings, ring]});
      setSelected(ring.id);
      return;
    }
    let cells = Array(8).fill('');
    if (template === '本局格局')
      cells = directionPalaces.map((id) =>
        chart.palaces
          .find((p) => p.id === id)!
          .results.filter((r) => r.status === 'matched')
          .map((r) => r.name)
          .join('\n')
          .slice(0, 100)
      );
    else if (template === '八方位') cells = directions;
    else if (template === '后天八卦' || template === '宫名')
      cells = directionPalaces.map((id) => chart.palaces.find((p) => p.id === id)!.name);
    else if (template !== '自定义圈') {
      const key = {
        本位九星: 'currentStar',
        本位八门: 'currentDoor',
        本局九星: 'currentStar',
        本局八门: 'currentDoor',
        本局八神: 'deity',
        天盘干: 'heaven',
        地盘干: 'earth'
      }[template] as 'currentStar' | 'currentDoor' | 'deity' | 'heaven' | 'earth';
      cells = directionPalaces.map((id) => {
        const p = chart.palaces.find((p) => p.id === id)!;
        return key === 'currentStar'
          ? palaces.find((x) => x.id === id)!.star
          : key === 'currentDoor'
            ? palaces.find((x) => x.id === id)!.door
            : p[key];
      });
    }
    const ring = newRing(template, cells, (['mint', 'ivory', 'blue', 'peach'] as const)[design.rings.length % 4]);
    const binding = (
      {
        宫名: 'palace',
        本位九星: 'star',
        本位八门: 'door',
        本局九星: 'star',
        本局八门: 'door',
        本局八神: 'deity',
        天盘干: 'heaven',
        地盘干: 'earth',
        本局格局: 'patterns'
      } as Record<string, CanvasRing['binding']>
    )[template];
    if (binding) ring.binding = binding;
    change({...design, rings: [...design.rings, ring]});
    setSelected(ring.id);
    setMessage(
      template.startsWith('本局') || template.includes('盘干')
        ? `已复制 ${formatTime(chart.inputTime)} 的静态内容，画布不会被实时换盘覆盖。`
        : '已添加一圈，可编辑八个分区。'
    );
  };
  const ring = design.rings.find((r) => r.id === selected);
  const index = design.rings.findIndex((r) => r.id === selected);
  const updateRing = (patch: Partial<CanvasRing>) =>
    change({...design, rings: design.rings.map((r) => (r.id === selected ? {...r, ...patch} : r))});
  const undo = () => {
    if (!past.length) return;
    setFuture((f) => [design, ...f]);
    setDesign(past[past.length - 1]);
    setPast((p) => p.slice(0, -1));
  };
  const redo = () => {
    if (!future.length) return;
    setPast((p) => [...p, design]);
    setDesign(future[0]);
    setFuture((f) => f.slice(1));
  };
  const {save, exportSvg, exportDesign, load, input} = useCanvasFiles({
    viewport,
    design,
    chart,
    displayRings,
    change,
    setSelected,
    setMessage,
    onReplay: (replay) => {
      setLivePreview(null);
      setWorkingBasis(null);
      setSnapshot(replay);
      setCanvasModeState('demo');
      setDemoTime(Date.parse(replay.inputTime));
    }
  });
  const ringScene = (
    <CanvasRingScene
      presentation={presentation}
      canvasMode={canvasMode}
      displayRings={displayRings}
      bounds={bounds}
      moving={moving}
      target={target}
      tool={tool}
      design={design}
      palette={palette}
      selected={selected}
      typeSettings={typeSettings}
      showStemAddition={showStemAddition}
      showZodiac={showZodiac}
      showStemTitles={showStemTitles}
      scale={view.scale}
      localActor={localActor}
      localFocusDoors={localFocusDoors}
    />
  );
  const wordCardView = wordCard && (
    <Suspense
      fallback={
        <p role="status" className="canvas-word-card">
          正在读取词条…
        </p>
      }
    >
      <CanvasWordCard
        key={[wordCard.name, wordCard.x, wordCard.y].join('/')}
        initial={wordCard}
        chart={chart}
        mode={canvasMode}
        close={() => setWordCard(null)}
      />
    </Suspense>
  );
  const renderLearningGuide = () => (
    <Suspense fallback={<p role="status">正在读取学习资料…</p>}>
      <CanvasLearningGuide
        presentation={presentation}
        appLearning={appLearning}
        close={() => {
          setAppLearning(false);
          setDesktopPanel(null);
        }}
        showStemAddition={showStemAddition}
        setShowStemAddition={setShowStemAddition}
        showZodiac={showZodiac}
        setShowZodiac={setShowZodiac}
        showStemTitles={showStemTitles}
        setShowStemTitles={setShowStemTitles}
        setWordCard={setWordCard}
        canvasMode={canvasMode}
        teachGeneral={teachGeneral}
        setTeachGeneral={setTeachGeneral}
        urgency={urgency}
        lifeReference={lifeReference}
        setLifeReference={setLifeReference}
        manualLifeStem={manualLifeStem}
        setManualLifeStem={setManualLifeStem}
        lifeStem={lifeStem}
        activeGeneral={activeGeneral}
        design={design}
        lifeEnabled={lifeEnabled}
        toggleLife={toggleLife}
      />
    </Suspense>
  );
  const desktopPanelTitle =
    desktopPanel === 'setup'
      ? '起局设置'
      : desktopPanel === 'profile'
        ? '命主资料'
        : desktopPanel === 'appearance'
          ? '画布外观'
          : '使用帮助';
  const scene = (
    <CanvasSnapshotBoundary changeKey={layoutRenderKey} beforeChange={beforeSceneChange}>
      <div className="compass-bearing" ref={bearingFrame}>
        <div className="canvas-viewport">
          <svg
            ref={svg}
            data-square-mode={design.shape === 'square' ? 'true' : undefined}
            data-canvas-palette={palette}
            data-solid-fill={palette === 'solid' ? solidFill : undefined}
            data-solid-color={palette === 'solid' ? solidColor : undefined}
            data-overview={view.scale < 0.65 ? 'true' : 'false'}
            width="100%"
            height="100%"
            style={{display: 'block'}}
            onClick={(e) => {
              if (performance.now() > suppressClick.current) showWord(e);
            }}
            role="img"
            aria-label={`${design.shape === 'square' ? '正方形九宫' : design.shape === 'circle' ? '圆形' : '八边形'}嵌套宫盘`}
          >
            <defs>
              {palette === 'solid' && <style>{solidSvgStyles(solidColor)}</style>}
              {palette === 'celestial' && (
                <>
                  <style>{celestialSvgStyles}</style>
                  <pattern id="celestial-paper" width={180} height={180} patternUnits="userSpaceOnUse">
                    <rect width={180} height={180} fill={celestialColors.paper} />
                    <path
                      d="M0 30 Q45 27 90 30 T180 30 M0 110 Q60 107 120 110 T180 110"
                      fill="none"
                      stroke="#BEA16B"
                      strokeOpacity={0.045}
                      strokeWidth={2}
                    />
                  </pattern>
                </>
              )}
              {palette === 'textures' &&
                Object.entries(paletteMaterials).map(([element, m]) => (
                  <pattern
                    key={element}
                    id={'element-texture-' + element}
                    patternUnits="objectBoundingBox"
                    patternContentUnits="objectBoundingBox"
                    width={1}
                    height={1}
                  >
                    <rect width={1} height={1} fill={m.color} />
                    <image
                      data-palette-texture={element}
                      href={'/assets/five-elements/' + m.file}
                      width={1}
                      height={1}
                      preserveAspectRatio="xMidYMid slice"
                    />
                  </pattern>
                ))}
            </defs>
            <g data-world transform={`translate(${view.x} ${view.y}) scale(${view.scale})`}>
              {import.meta.env.DEV && (
                <metadata data-canvas-audit>{JSON.stringify(canvasAuditSnapshot(chart, displayRings))}</metadata>
              )}
              {palette === 'celestial' &&
                (() => {
                  const radius =
                    (design.shape === 'square'
                      ? squareMetrics(displayRings).extent
                      : bounds.at(-1)?.outer || canvasCenterRadius(design)) + 18;
                  return (
                    <g
                      data-theme-backplate
                      aria-hidden="true"
                      fill="url(#celestial-paper)"
                      stroke={celestialColors.gold}
                      strokeWidth={2}
                      vectorEffect="non-scaling-stroke"
                    >
                      {design.shape === 'circle' ? (
                        <circle r={radius} />
                      ) : design.shape === 'square' ? (
                        <rect x={-radius} y={-radius} width={radius * 2} height={radius * 2} rx={30} />
                      ) : (
                        <polygon points={polygon(radius)} />
                      )}
                    </g>
                  );
                })()}
              {palette === 'celestial' && (
                <CelestialCompassFrame
                  radius={
                    (design.shape === 'square'
                      ? squareMetrics(displayRings).extent
                      : bounds.at(-1)?.outer || canvasCenterRadius(design)) + 18
                  }
                  shape={design.shape}
                />
              )}
              {design.shape === 'square' && (
                <SquareCanvas
                  fixedIds={new Set(displayRings.filter((r) => ringState(r) === 'fixed').map((r) => r.id))}
                  scale={view.scale}
                  palette={palette}
                  elementOf={elementOf}
                  rings={displayRings}
                  chart={chart}
                  base={canvasMode === 'base'}
                  onFocus={(id) => {
                    const el = stage.current;
                    if (el) {
                      const {size} = squareMetrics(displayRings),
                        o = squareOrigin(id, size),
                        scale = Math.min(el.clientWidth, el.clientHeight) / (size * 1.05);
                      el.scrollIntoView({block: 'center', behavior: 'instant'});
                      setView({
                        x: el.clientWidth / 2 - (o.x + size / 2) * scale,
                        y: el.clientHeight / 2 - (o.y + size / 2) * scale,
                        scale
                      });
                    }
                  }}
                />
              )}
              {ringScene}
              <g data-jade-door-layer>
                {canvasMode !== 'base' &&
                  displayRings.map((r, i) =>
                    r.binding !== 'door'
                      ? null
                      : jadeDoorForChart(chart)
                          .filter((v) => v.status === 'matched')
                          .map((v) => {
                            const n = directionPalaces.indexOf(v.palace.id);
                            const pos = polar(
                              ((bounds[i].inner + bounds[i].outer) / 2) *
                                (design.shape === 'octagon' ? Math.cos(Math.PI / 8) : 1),
                              (n * Math.PI) / 4
                            );
                            return (
                              <g
                                key={r.id + '-' + v.palace.id}
                                data-jade-door={v.palace.id}
                                data-event-palace={v.palace.id}
                                data-ring-state="dynamic"
                                data-motion-event
                                data-ring-id={r.id}
                                data-ring-binding="door"
                                data-ring-name={r.name}
                                transform={`translate(${pos.x} ${pos.y - 49})`}
                                onPointerDown={(e) => e.stopPropagation()}
                              >
                                <rect
                                  x={-32}
                                  y={-7}
                                  width={64}
                                  height={14}
                                  rx={4}
                                  fill="#f5f1e7"
                                  stroke="#b8ae94"
                                  strokeWidth={0.6}
                                />
                                <text textAnchor="middle" dominantBaseline="middle" fontSize={12} fill="#84775f">
                                  玉女守门
                                </text>
                                <title>
                                  值使{chart.chiefDoor}在{v.palace.name}，同宫地盘丁。
                                </title>
                              </g>
                            );
                          })
                  )}
              </g>
              <g data-gui-net-layer>
                {canvasMode !== 'base' &&
                  displayRings.map((r, i) =>
                    r.binding !== 'heaven'
                      ? null
                      : chart.palaces.flatMap((p) => {
                          const v = guiNetPosition(p);
                          if (!v) return [];
                          const n = directionPalaces.indexOf(p.id);
                          const pos = polar(
                            ((bounds[i].inner + bounds[i].outer) / 2) *
                              (design.shape === 'octagon' ? Math.cos(Math.PI / 8) : 1),
                            (n * Math.PI) / 4
                          );
                          return [
                            <g
                              key={r.id + '-' + p.id}
                              data-event-name={v.resident ? undefined : '天盘癸天网'}
                              data-gui-net={v.resident ? 'resident_reference' : 'main'}
                              data-ring-state="dynamic"
                              data-motion-event
                              data-net-palace={p.id}
                              data-event-palace={p.id}
                              data-ring-id={r.id}
                              data-ring-binding="heaven"
                              data-ring-name={r.name}
                              transform={`translate(${pos.x} ${pos.y - 98})`}
                              onPointerDown={(e) => e.stopPropagation()}
                            >
                              <rect
                                x={-55}
                                y={-7}
                                width={110}
                                height={14}
                                rx={4}
                                fill="#f5f1e7"
                                stroke="#b8ae94"
                                strokeWidth={0.6}
                              />
                              <text textAnchor="middle" dominantBaseline="middle" fontSize={12} fill="#84775f">
                                {v.label}
                              </text>
                              <title>
                                {v.band}；{p.name}·{p.direction}；原宫数与寄干身份单列参考。
                              </title>
                            </g>
                          ];
                        })
                  )}
              </g>
              <g data-door-control-layer>
                {canvasMode !== 'base' &&
                  displayRings.map((r, i) =>
                    r.binding !== 'door'
                      ? null
                      : directionPalaces.map((id, n) => {
                          const p = chart.palaces.find((p) => p.id === id)!;
                          const v = doorPalaceRelation(p);
                          if (!v.doorControls && !v.palaceControls) return null;
                          const pos = polar(
                            ((bounds[i].inner + bounds[i].outer) / 2) *
                              (design.shape === 'octagon' ? Math.cos(Math.PI / 8) : 1),
                            (n * Math.PI) / 4
                          );
                          return (
                            <g
                              key={r.id + '-' + id}
                              data-event-name={v.doorControls ? '门迫' : '宫制门'}
                              data-door-control={v.relation}
                              data-ring-state="dynamic"
                              data-motion-event
                              data-door-palace={id}
                              data-event-palace={id}
                              data-ring-id={r.id}
                              data-ring-binding="door"
                              data-ring-name={r.name}
                              transform={`translate(${pos.x} ${pos.y + 66})`}
                              onPointerDown={(e) => e.stopPropagation()}
                            >
                              <rect
                                x={-48}
                                y={-7}
                                width={96}
                                height={14}
                                rx={4}
                                fill="#f5f1e7"
                                stroke="#b8ae94"
                                strokeWidth={0.6}
                              />
                              <text textAnchor="middle" dominantBaseline="middle" fontSize={12} fill="#84775f">
                                {v.palaceControls ? '宫克门·宫制门' : v.label}
                              </text>
                              <title>
                                {p.currentDoor}自身{v.doorElement}与{p.name}
                                {v.palaceElement}：{v.relation}。仅判方向与所选名目，不表示整宫吉凶。
                              </title>
                            </g>
                          );
                        })
                  )}
              </g>
              {canvasMode !== 'base' && (
                <CanvasEventBadges actor={localActor} chart={chart} rings={displayRings} bounds={bounds} shape={design.shape} />
              )}
              <g data-star-season-layer>
                {displayRings.map((r, i) =>
                  r.binding !== 'star'
                    ? null
                    : directionPalaces.flatMap((id, n) => {
                        const stars = r.cells[n].split('\n');
                        const pos = polar(
                          ((bounds[i].inner + bounds[i].outer) / 2) * (design.shape === 'octagon' ? Math.cos(Math.PI / 8) : 1),
                          (n * Math.PI) / 4
                        );
                        return stars.map((star, k) => {
                          const v = starSeason(star, monthContext.branch);
                          if (!v) return null;
                          return (
                            <g
                              key={r.id + '-' + id + '-' + k}
                              data-star-season={v.state}
                              data-ring-state="dynamic"
                              data-motion-event
                              data-season-star={star}
                              data-season-palace={id}
                              data-event-palace={id}
                              data-ring-id={r.id}
                              data-ring-binding="star"
                              data-ring-name={r.name}
                              transform={`translate(${pos.x} ${pos.y + (stars.length > 1 ? 111 : 94) + k * 32})`}
                              onPointerDown={(e) => e.stopPropagation()}
                            >
                              <rect
                                x={-30}
                                y={-7}
                                width={60}
                                height={14}
                                rx={4}
                                fill="#f5f1e7"
                                stroke="#b8ae94"
                                strokeWidth={0.6}
                              />
                              <text textAnchor="middle" dominantBaseline="middle" fontSize={12} fill="#84775f">
                                {stars.length > 1 ? star.slice(1) : ''}月令{v.state}
                              </text>
                              <title>
                                {star}自身{v.element}；{v.monthBranch}月{v.monthElement} → {v.relation} → {v.state}
                                。九星月令口径，非普通五行旺相休囚死。
                              </title>
                            </g>
                          );
                        });
                      })
                )}
              </g>
              {drawAdditions && (
                <g data-stem-addition-layer>
                  <defs>
                    <mask
                      id="addition-clearance"
                      maskUnits="objectBoundingBox"
                      maskContentUnits="userSpaceOnUse"
                      x="-10%"
                      y="-10%"
                      width="120%"
                      height="120%"
                    >
                      <rect
                        x={-additionRadius}
                        y={-additionRadius}
                        width={additionRadius * 2}
                        height={additionRadius * 2}
                        fill="white"
                      />
                      {additionObstacles
                        .filter(
                          (b) =>
                            b.x < additionRadius &&
                            b.y < additionRadius &&
                            b.x + b.width > -additionRadius &&
                            b.y + b.height > -additionRadius
                        )
                        .map((b, i) => (
                          <rect key={i} x={b.x} y={b.y} width={b.width} height={b.height} fill="black" />
                        ))}
                    </mask>
                  </defs>
                  {(() => {
                    const h = displayRings.findIndex((r) => r.binding === 'heaven'),
                      e = displayRings.findIndex((r) => r.binding === 'earth');
                    if (h < 0 || e < 0) return null;
                    const factor = design.shape === 'octagon' ? Math.cos(Math.PI / 8) : 1;
                    const hr = ((bounds[h].inner + bounds[h].outer) / 2) * factor,
                      er = ((bounds[e].inner + bounds[e].outer) / 2) * factor;
                    return directionPalaces.map((id, n) => {
                      const p = chart.palaces.find((p) => p.id === id)!;
                      const pair = stemAddition(p);
                      if (!pair) return null;
                      const angle = (n * Math.PI) / 4;
                      const start = polar(hr, angle),
                        end = polar(er, angle);
                      const distance = Math.hypot(end.x - start.x, end.y - start.y);
                      const ux = (end.x - start.x) / distance,
                        uy = (end.y - start.y) / distance;
                      const padding = Math.min(38, distance / 2);
                      const from = {x: start.x + ux * padding, y: start.y + uy * padding},
                        to = {x: end.x - ux * padding, y: end.y - uy * padding};
                      const path = `M ${from.x} ${from.y} L ${to.x} ${to.y}`;
                      return (
                        <g key={id} data-stem-addition={pair.label} data-addition-palace={id}>
                          <g mask="url(#addition-clearance)" style={{pointerEvents: 'none'}}>
                            <path d={path} fill="none" stroke="#fffef9" strokeWidth={4} style={{pointerEvents: 'none'}} />
                            <path
                              d={path}
                              fill="none"
                              stroke="#b08d3e"
                              strokeWidth={1}
                              strokeDasharray="3 3"
                              style={{pointerEvents: 'none'}}
                            />
                            <circle cx={from.x} cy={from.y} r={2} fill="#b08d3e" />
                            <circle cx={to.x} cy={to.y} r={2} fill="#b08d3e" />
                          </g>
                          <g
                            data-event-palace={id}
                            data-motion-event
                            data-ring-state="dynamic"
                            data-term-name={pair.pattern || '加'}
                            onPointerDown={(e) => e.stopPropagation()}
                            data-ring-id={displayRings[h].id}
                            data-ring-binding="heaven"
                            data-ring-name={displayRings[h].name}
                            transform={`translate(${start.x} ${start.y + 126})`}
                          >
                            <rect
                              x={-42}
                              y={-10}
                              width={84}
                              height={20}
                              rx={4}
                              fill="#fffaf0"
                              stroke="#b08d3e"
                              strokeWidth={0.7}
                            />
                            <text
                              data-term-name="加"
                              textAnchor="middle"
                              dominantBaseline="middle"
                              fontSize={12}
                              fill="#725c30"
                            >
                              {pair.pairLabel}
                            </text>
                            {canvasMode !== 'base' && pair.patterns.length > 0 && (
                              <text
                                data-term-name="加"
                                y={20}
                                textAnchor="middle"
                                dominantBaseline="middle"
                                fontSize={12}
                                fill="#82775f"
                              >
                                {pair.patterns.slice(0, 2).join('·') +
                                  (pair.patterns.length > 2 ? '等' + pair.patterns.length + '项' : '')}
                              </text>
                            )}
                            <title>
                              {p.name}·{p.direction}：天盘主干{pair.top}加同宫地盘{pair.bottom}。
                              {canvasMode !== 'base' && pair.guidance ? pair.pattern + '：' + pair.guidance : ''}
                              {canvasMode === 'base' ? '本位模式显示示例盘的干对。' : ''}
                              虚线连接同一宫的天盘干与地盘干。寄干单列，不替代主干。
                            </title>
                          </g>
                        </g>
                      );
                    });
                  })()}
                </g>
              )}
              <g
                data-center-shell
                onPointerDown={(e) => {
                  e.stopPropagation();
                  if (tool === 'pan') down(e);
                  else setSelected('center');
                }}
                style={{cursor: tool === 'pan' ? 'grab' : 'pointer'}}
              >
                {design.shape === 'circle' ? (
                  <circle
                    r={canvasCenterRadius(design)}
                    fill="#fffefb"
                    stroke={selected === 'center' ? '#a5c58d' : '#b4c5aa'}
                    strokeWidth={1.1}
                    vectorEffect="non-scaling-stroke"
                  />
                ) : (
                  <polygon
                    points={polygon(canvasCenterRadius(design))}
                    fill="#fffefb"
                    stroke={selected === 'center' ? '#a5c58d' : '#b4c5aa'}
                    strokeWidth={1.1}
                    vectorEffect="non-scaling-stroke"
                  />
                )}
                {design.rings.length >= 4 ? (
                  <CanvasCenter
                    rings={displayRings}
                    chart={chart}
                    base={canvasMode === 'base'}
                    radius={canvasCenterRadius(design)}
                    note={design.centerText}
                  />
                ) : design.centerText ? (
                  <text
                    textAnchor="middle"
                    fill="#8b9e78"
                    fontFamily="Microsoft YaHei, sans-serif"
                    fontSize={14}
                    style={{pointerEvents: 'none'}}
                  >
                    {design.centerText
                      .split('\n')
                      .flatMap((l) => l.match(/.{1,10}/g) || [''])
                      .slice(0, 8)
                      .map((l, i, a) => (
                        <tspan x={0} y={(i - (a.length - 1) / 2) * 21} key={i}>
                          {l}
                        </tspan>
                      ))}
                  </text>
                ) : (
                  <g data-ui style={{pointerEvents: 'none'}}>
                    <text textAnchor="middle" y={-4} fontSize={16} fill="#a1b28e" fontFamily="Microsoft YaHei, sans-serif">
                      中宫留白
                    </text>
                    <text textAnchor="middle" y={20} fontSize={14} fill="#c0cbb5" fontFamily="Microsoft YaHei, sans-serif">
                      点击填写你的笔记
                    </text>
                  </g>
                )}
              </g>
              {design.rings.length < 4 && earthHourPalace?.id === 5 && (
                <g data-hour-marker="earth" data-hour-palace="5" transform="translate(0 80)">
                  <rect x={-29} y={-7} width={58} height={14} rx={5} fill="#e6ede0" stroke="#95b07c" />
                  <text textAnchor="middle" dominantBaseline="middle" fontSize={12} fill="#688b85">
                    时干·定位
                  </text>
                </g>
              )}
              {design.rings.length < 4 && canvasMode === 'base' && (
                <g data-traditional-kind="good" data-traditional-owner="天禽" transform="translate(0 -80)">
                  <rect x={-25} y={-7} width={50} height={14} rx={4} fill="#e7f1df" stroke="#a6c38b" strokeWidth={0.5} />
                  <text textAnchor="middle" dominantBaseline="middle" fontSize={12} fill="#7d9d60">
                    天禽·上吉星
                  </text>
                </g>
              )}
              {<CompassPurposeHighlight reading={purposeReading} rings={displayRings} bounds={bounds} shape={design.shape} />}
              <g data-search-highlights data-ui style={{pointerEvents: 'none'}}>
                {searchHits.map((h, n) => (
                  <rect
                    key={n}
                    data-search-hit={h.label}
                    x={h.x - 4}
                    y={h.y - 4}
                    width={h.width + 8}
                    height={h.height + 8}
                    rx={3}
                    fill="#f3c76b"
                    fillOpacity={n === searchIndex ? 0.18 : 0.08}
                    stroke={n === searchIndex ? '#a96919' : '#b99860'}
                    strokeWidth={n === searchIndex ? 2.5 : 1.3}
                  />
                ))}
              </g>
            </g>
          </svg>
        </div>
        {phoneReading && showOuterLabels && (
          <PhoneCompassLabels
            rings={displayRings}
            chart={chart}
            palace={readingPalace}
            onPalace={(id) => {
              if (lastGestureWasDrag.current) return;
              const p = chart.palaces.find((p) => p.id === id);
              if (p)
                setWordCard({
                  name: p.name,
                  palaceId: id,
                  brief: functionText(p.name) || '',
                  x: Math.max(8, innerWidth / 2 - 220),
                  y: Math.max(12, innerHeight * 0.12)
                });
            }}
          />
        )}
        <span className="compass-north" aria-hidden="true">
          北 ▲
        </span>
      </div>
    </CanvasSnapshotBoundary>
  );
  const effects = (
    <CanvasAuspiceEffects
      onTerm={(name) =>
        setWordCard({name, brief: '', x: Math.max(8, innerWidth / 2 - 220), y: Math.max(12, innerHeight * 0.12)})
      }
      controlsTarget={phoneReading ? uprightLightHost || mobileLightHost : undefined}
      actor={localActor}
      svg={svg}
      chart={chart}
      layoutKey={layoutChartKey + '|' + JSON.stringify([design.shape, typeSettings, palette, bounds])}
      active={canvasMode !== 'base'}
      shape={design.shape}
      inner={canvasCenterRadius(design)}
      outer={bounds.at(-1)?.outer || canvasCenterRadius(design)}
      motion={gentleMotion}
    />
  );
  if (projectionSession)
    return (
      <section className="canvas-page" data-canvas-theme={palette} data-canvas-view="desktop">
        <div className="canvas-workspace" data-phone-reading={false}>
          <div className="canvas-main">
            <div className="infinite-stage" ref={stage}>
              {scene}
              {effects}
            </div>
          </div>
        </div>
      </section>
    );
  const dayTimeline = (
    <DayTimeline
      chart={chart}
      mode={livePreview ? 'preview' : canvasMode}
      actor={localActor}
      timeOptions={basisOptions(chart.timeBasis)}
      display={aiDisplay}
      onSelectTime={previewHour}
      onReturnLive={returnLive}
      placement={phoneReading ? 'strip' : 'rail'}
    />
  );
  const mapPanel = (
    <MapPanel
      layoutKey={layoutRenderKey + '|' + layoutRevision + '|' + solidFill + '|' + solidColor}
      analysisKey={
        analysisState.source === 'ai' ? aiReport?.id : mapPurpose + '|' + mapVariant + '|' + mapSystem + '|' + mapQfdkPurpose
      }
      chart={chart}
      source={analysisState.source}
      bestDirections={mapDirections}
      onCandidatesChange={setMapCandidates}
    />
  );
  const mobileAnalysisContent = (
    <ChartEventCollection
      analysisReport={localAnalysisReport}
      analysisRevision={localAnalysisRevision}
      onReplay={replayTime}
      motionEnabled={gentleMotion}
      chart={chart}
      actor={mechanicalActor(confirmMechanicalRole, actionRole === 'host' ? 'master' : 'client')}
      mobile={phoneReading}
      base={canvasMode === 'base'}
      extensions={canvasMode === 'base' ? [] : displayRings}
      onFocus={(id) => {
        if (phoneReading) chooseAppPalace(id);
        else {
          const palace = chart.palaces.find((p) => p.id === id);
          if (palace) setCanvasSearch(palace.name);
        }
      }}
    />
  );
  return (
    <section
      className="canvas-page"
      data-canvas-theme={palette}
      data-app-learning={appLearning}
      data-canvas-view={phoneReading ? 'mobile' : 'desktop'}
      data-mobile-celestial-scene={mobileCelestialScene}
    >
      {!desktopPanel && wordCardView}
      {!phoneReading && (
        <div>
          <header className="desktop-workbench-heading">
            <div>
              <div className="workbench-eyebrow">
                <span />
                QINGLAN · 宫盘工作台
              </div>
              <h1>
                观时，知方<span>。</span>
              </h1>
              <p>让盘面清楚，让每个名字都有出处。</p>
            </div>
            <div className="desktop-header-actions">
              {workbenchActive && !cloudEdition && <DesktopProjectionControls />}
              <button type="button" onClick={() => setDesktopPanel('help')}>
                <BookOpen size={16} />
                使用帮助
              </button>
              <button type="button" onClick={save}>
                <Bookmark size={16} />
                保存宫盘
              </button>
              <button type="button" className="desktop-export" onClick={exportDesign}>
                <Download size={16} />
                导出
              </button>
            </div>
          </header>
          <section className="desktop-chart-summary" aria-label="当前宫盘摘要">
            <div className="desktop-chart-time">
              <span className="workbench-section-label">
                {canvasMode === 'teach' ? '教学条件' : livePreview ? '预览时间' : '参考时间'}
              </span>
              {livePreview && (
                <button className="return-preview-now" type="button" onClick={returnLive}>
                  回到现在
                </button>
              )}
              <ChartTimeControls
                chart={chart}
                live={canvasMode === 'live' && !snapshot && !livePreview && timing.settings.scene !== 'birth'}
                onBeforeChange={switchSolarTime}
              />
              {canvasMode === 'teach' && <strong>{`${teachYang ? '阳遁' : '阴遁'}${teachJu}局 · ${teachTime}时`}</strong>}
              <small title={basisLabel(chart.timeBasis)}>
                {canvasMode === 'teach'
                  ? '手动条件，不对应当前公历时间'
                  : basisLabel(chart.timeBasis).split(' · ').slice(0, 2).join(' · ')}
                {canvasMode !== 'teach' && chart.timeBasis?.place && (
                  <> · {chart.timeBasis.place.name.split(/\s*\/\s*/).at(-1)}</>
                )}
                <button type="button" onClick={() => setDesktopPanel('setup')} aria-label="编辑起局时间与地点">
                  <CalendarDays size={14} />
                </button>
              </small>
            </div>
            <div className="desktop-chart-pillars">
              {chart.pillars.map((pillar, i) => (
                <div key={i}>
                  <small>{['年柱', '月柱', '日柱', '时柱'][i]}</small>
                  <strong>{pillar}</strong>
                </div>
              ))}
            </div>
            <div className="desktop-chart-identity">
              <strong>
                {chart.yang ? '阳遁' : '阴遁'}
                {chart.ju}局{' '}
                <span>
                  {chart.term} · {chart.yuan}
                </span>
              </strong>
              <small>
                值符 {chart.chiefStar}
                <i />
                值使 {chart.chiefDoor}
              </small>
            </div>
            <div className="desktop-summary-actions">
              <button type="button" onClick={() => setDesktopPanel('setup')}>
                <CalendarDays size={16} />
                起局设置
              </button>
              <button type="button" onClick={() => setDesktopPanel('profile')}>
                <UserRound size={16} />
                {timing.birth.status === 'ready' ? `命主 · ${timing.birth.dayMaster}` : '命主资料'}
              </button>
              <button type="button" aria-label="打开画布外观设置" onClick={() => setDesktopPanel('appearance')}>
                <SlidersHorizontal size={16} />
              </button>
            </div>
          </section>
          <div className="desktop-session-controls">
            <div className="canvas-mode-controls" onChangeCapture={captureMotion}>
              <label className="motion-toggle">
                <input
                  aria-label="换盘动画"
                  type="checkbox"
                  checked={gentleMotion}
                  onChange={(e) => setGentleMotion(e.target.checked)}
                />
                换盘动画
              </label>
              <label className="motion-toggle">
                样式
                <select
                  aria-label="换盘动画样式"
                  value={motionStyle}
                  onChange={(e) => setMotionStyle(validateMotionStyle(e.target.value))}
                >
                  <option value="rings">{design.shape === 'square' ? '宫位联动 · 沿宫移动' : '年轮联动'}</option>
                  <option value="tokens">文字移宫 · 宫格不动</option>
                </select>
              </label>
              {canvasModeOrder
                .map((mode) => [mode, canvasModeLabels[mode]] as const)
                .map(([mode, label]) => (
                  <button
                    className={canvasMode === mode ? 'primary' : ''}
                    key={mode}
                    data-canvas-mode={mode}
                    draggable
                    title={canvasModeDescriptions[mode] + ' · 拖动调整顺序；刷新后始终进入实时模式'}
                    onDragStart={(e) => {
                      modeDrag.current = mode;
                      e.dataTransfer.setData('text/plain', mode);
                    }}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      insertMode(mode);
                    }}
                    onDragEnd={() => {
                      modeDrag.current = null;
                    }}
                    onClick={() => {
                      if (mode !== canvasMode || livePreview !== null) {
                        captureMotion();
                        setCanvasMode(mode);
                      }
                    }}
                  >
                    {label}
                  </button>
                ))}
              {canvasMode === 'teach' && (
                <>
                  <select
                    aria-label="教学阴阳遁"
                    value={teachYang ? 'yang' : 'yin'}
                    onChange={(e) => setTeachYang(e.target.value === 'yang')}
                  >
                    <option value="yang">阳遁</option>
                    <option value="yin">阴遁</option>
                  </select>
                  <select aria-label="教学局数" value={teachJu} onChange={(e) => setTeachJu(+e.target.value)}>
                    {Array.from({length: 9}, (_, i) => (
                      <option key={i + 1} value={i + 1}>
                        {i + 1}局
                      </option>
                    ))}
                  </select>
                  <select aria-label="教学时柱" value={teachTime} onChange={(e) => setTeachTime(e.target.value)}>
                    {jiazi.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </>
              )}
              {canvasMode === 'demo' && (chart.timeBasis?.scene || timing.settings.scene) !== 'birth' && demoControls}
            </div>
            <div className="desktop-matter-controls">
              <label>
                事项急缓
                <select
                  aria-label="桌面事项急缓"
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value as typeof urgency)}
                >
                  <option value="none">未选择</option>
                  <option value="urgent">急 · 来不及择时</option>
                  <option value="flexible">缓 · 可以择时</option>
                </select>
              </label>
              {confirmMechanicalRole && (
                <label>
                  行动角色
                  <select
                    aria-label="桌面行动角色"
                    value={actionRole}
                    onChange={(e) => setActionRole(e.target.value as 'none' | 'guest' | 'host')}
                  >
                    <option value="none">未选择</option>
                    <option value="guest">客 · 先动</option>
                    <option value="host">主 · 后应</option>
                  </select>
                </label>
              )}
            </div>
          </div>
        </div>
      )}
      <div
        className="canvas-workspace"
        data-phone-reading={phoneReading}
        data-covered={phoneReading && (mobileSection !== 'compass' || mobileAskOpen || !!wordCard)}
        data-app-settings={appSettings}
        data-fold-info={readerVisible}
      >
        <div className="canvas-main">
          <div className="canvas-toolbar">
            {phoneReading && (
              <div className="app-topline">
                <MobileCanvasNavigation
                  modeControl={<UprightModeToggle />}
                  section={mobileSection}
                  onSection={openMobileSection}
                  time={
                    <AppTimeInfo
                      compact
                      timeline={dayTimeline}
                      onSolarChange={switchSolarTime}
                      chart={chart}
                      live={canvasMode === 'live' && !snapshot && !livePreview && timing.settings.scene !== 'birth'}
                      mode={
                        livePreview
                          ? '实时预览'
                          : (chart.timeBasis?.scene || timing.settings.scene) === 'birth'
                            ? '出生盘'
                            : canvasModeLabels[canvasMode]
                      }
                      alignment={alignment.state}
                      month={monthContext.branch + '月 · ' + monthContext.element}
                    />
                  }
                />
              </div>
            )}
            {!phoneReading && (
              <>
                <div className="canvas-shapes">
                  <button
                    className={design.shape === 'circle' ? 'chosen' : ''}
                    onClick={() => change({...design, shape: 'circle'})}
                  >
                    <Circle size={15} />
                    圆形
                  </button>
                  <button
                    className={design.shape === 'octagon' ? 'chosen' : ''}
                    onClick={() => change({...design, shape: 'octagon'})}
                  >
                    <Octagon size={15} />
                    八边形
                  </button>
                </div>
                <button
                  type="button"
                  className={design.shape === 'square' ? 'chosen' : ''}
                  onClick={() => {
                    change({...design, shape: 'square'});
                    const el = stage.current;
                    if (el)
                      setView({
                        x: el.clientWidth / 2,
                        y: el.clientHeight / 2,
                        scale: Math.min(el.clientWidth - 70, el.clientHeight - 90) / (squareMetrics(displayRings).extent * 2)
                      });
                  }}
                >
                  正方形九宫
                </button>
                <div className="canvas-text-search">
                  <input
                    aria-label="搜索画布文字"
                    placeholder="文字／别名：青龙、直使…"
                    value={canvasSearch}
                    onChange={(e) => setCanvasSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') locateSearch(searchHits, searchIndex + 1);
                      if (e.key === 'Escape') setCanvasSearch('');
                    }}
                  />
                  <span role="status" aria-live="polite">
                    {canvasSearch.trim()
                      ? searchHits.length
                        ? `${searchIndex + 1}/${searchHits.length}`
                        : '当前图无文字／已核别名命中'
                      : ''}
                  </span>
                  <button
                    aria-label="上一个搜索落点"
                    disabled={!searchHits.length}
                    onClick={() => locateSearch(searchHits, searchIndex - 1)}
                  >
                    ↑
                  </button>
                  <button
                    aria-label="下一个搜索落点"
                    disabled={!searchHits.length}
                    onClick={() => locateSearch(searchHits, searchIndex + 1)}
                  >
                    ↓
                  </button>
                  {canvasSearch && (
                    <button aria-label="清空画布搜索" onClick={() => setCanvasSearch('')}>
                      ×
                    </button>
                  )}
                </div>
                <div className="canvas-tools">
                  <span className="static-canvas-label">固定圈不动 · 换盘移动落点</span>
                  <button
                    onClick={() => {
                      change(moveRing(design, design.rings.length - 1, 0));
                      setMessage('最外圈已移到最内，其余圈依次向外推。');
                    }}
                    disabled={design.rings.length < 2}
                  >
                    最外移到最内
                  </button>
                  <button
                    aria-label="选择与插入圈层"
                    className={tool === 'select' ? 'chosen' : ''}
                    onClick={() => setTool('select')}
                  >
                    <MousePointer2 size={16} />
                  </button>
                  <button aria-label="平移画布" className={tool === 'pan' ? 'chosen' : ''} onClick={() => setTool('pan')}>
                    <Move size={16} />
                  </button>
                  <span />
                  <button aria-label="撤销" disabled={!past.length} onClick={undo}>
                    <Undo2 size={16} />
                  </button>
                  <button aria-label="重做" disabled={!future.length} onClick={redo}>
                    <Redo2 size={16} />
                  </button>
                  <button className="canvas-phone-toggle" aria-label="切换到手机版" onClick={openMobile}>
                    手机版
                  </button>
                  <button
                    aria-label="阅读比例"
                    title="125% 大字阅读比例，拖动查看各圈"
                    onClick={() => {
                      stage.current?.scrollIntoView({block: 'center', behavior: 'instant'});
                      readable();
                    }}
                  >
                    阅读
                  </button>
                  <button aria-label="适应画布" title="全盘概览" onClick={fit}>
                    <Maximize2 size={16} />
                  </button>
                </div>
              </>
            )}
          </div>
          <div
            className={'infinite-stage tool-' + tool}
            ref={stage}
            onPointerDownCapture={(e) => {
              const origin =
                resolveCompassGlyphHit(svg.current, e.clientX, e.clientY) || sourceCanvasTextFacingElement(e.target as Element);
              if (origin.closest('[data-canvas-control],[data-square-focus]')) return;
              const ringEl = origin.closest('[data-ring-index]');
              down(e, ringEl && design.shape !== 'square' ? Number(ringEl.getAttribute('data-ring-index')) : undefined, origin);
            }}
            onPointerMove={move}
            onPointerUp={(e) => release(e)}
            onPointerCancel={(e) => release(e, true)}
            aria-label="无限宫盘画布"
          >
            {import.meta.env.DEV && !phoneReading && <CanvasPerformancePanel />}
            {scene}
            {!phoneReading && dayTimeline}
            {phoneReading && <NativeCompassDriver onHeading={updateHeading} />}
            {effects}
            {!phoneReading && (
              <>
                <div className="canvas-overview-note" hidden={view.scale >= 0.65}>
                  {design.shape === 'square'
                    ? '九宫总览 · 点击宫名放大单宫'
                    : '全盘概览 · 点击名词查看释义，使用阅读或滚轮放大'}
                </div>
                <div className="canvas-watermark">
                  <Leaf size={13} />
                  青岚 / 宫盘工坊
                </div>
                <div className="canvas-position">南在上 · 北在下</div>
                <div className="canvas-view-controls" data-canvas-control>
                  <div className="canvas-type-controls">
                    <small>{design.shape === 'square' ? '正方形九宫 · 独立字体' : '圆形 / 八边形字体'}</small>
                    <div className="canvas-type-heading">
                      <label htmlFor="canvas-font-size">主字填充</label>
                      <output htmlFor="canvas-font-size" aria-label="当前主字填充比例">
                        {typeSettings.percent}%
                      </output>
                      <button type="button" aria-label="重置画布字体" onClick={resetTypeSettings}>
                        重置
                      </button>
                      <button
                        type="button"
                        className="canvas-type-collapse"
                        aria-label={typePanelOpen ? '收起字号设置' : '展开字号设置'}
                        onClick={() => setTypePanelOpen((v) => !v)}
                      >
                        {typePanelOpen ? '▾' : '▴'}
                      </button>
                    </div>
                    {typePanelOpen && (
                      <>
                        <input
                          id="canvas-font-size"
                          aria-label="主字填充比例"
                          type="range"
                          min={design.shape === 'square' ? 50 : 40}
                          max={design.shape === 'square' ? 150 : 100}
                          step={5}
                          value={typeSettings.percent}
                          onChange={(e) => setTypeSettings((v) => ({...v, percent: Number(e.target.value)}))}
                        />
                        <label className="canvas-type-field">
                          辅标 / 主字 <output>{typeSettings.auxPercent ?? 50}%</output>
                          <input
                            aria-label="辅标相对主字比例"
                            type="range"
                            min={design.shape === 'square' ? 40 : 30}
                            max={design.shape === 'square' ? 180 : 80}
                            step={5}
                            value={typeSettings.auxPercent ?? 50}
                            onChange={(e) => setTypeSettings((v) => ({...v, auxPercent: Number(e.target.value)}))}
                          />
                        </label>
                        <label className="canvas-type-field">
                          标识 / 主字 <output>{typeSettings.emojiPercent ?? 65}%</output>
                          <input
                            aria-label="标识相对主字比例"
                            type="range"
                            min={30}
                            max={design.shape === 'square' ? 150 : 100}
                            step={5}
                            value={typeSettings.emojiPercent ?? 65}
                            onChange={(e) => setTypeSettings((v) => ({...v, emojiPercent: Number(e.target.value)}))}
                          />
                        </label>
                        <label className="canvas-type-field">
                          文字方向
                          <select
                            disabled={design.shape === 'square'}
                            title={design.shape === 'square' ? '九宫采用水平横排' : undefined}
                            aria-label="画布文字方向"
                            value={typeSettings.orientation || 'tangent'}
                            onChange={(e) =>
                              setTypeSettings((v) => ({
                                ...v,
                                orientation: e.target.value as
                                  'tangent' | 'horizontal' | 'vertical' | 'adaptive' | 'radial' | 'radial-horizontal'
                              }))
                            }
                          >
                            <option value="tangent">沿格横排</option>
                            <option value="horizontal">水平横排</option>
                            <option value="vertical">正立竖排</option>
                            <option value="adaptive">自适应横竖</option>
                            <option value="radial">径向竖排 · 朝向圆心</option>
                            <option value="radial-horizontal">径向横排 · 朝向圆心</option>
                          </select>
                        </label>
                        <label className="canvas-type-field">
                          辅标布局
                          <select
                            disabled={design.shape === 'square'}
                            title={design.shape === 'square' ? '九宫采用分层辅标栏' : undefined}
                            aria-label="辅标布局"
                            value={typeSettings.annotationStyle || 'classic'}
                            onChange={(e) =>
                              setTypeSettings((v) => ({...v, annotationStyle: e.target.value as 'ordered' | 'classic'}))
                            }
                          >
                            <option value="ordered">分类分区 · 整齐</option>
                            <option value="classic">原有自由徽标</option>
                          </select>
                        </label>
                        <label className="canvas-type-field">
                          名称字体
                          <select
                            aria-label="画布名称字体"
                            value={typeSettings.font || 'kai'}
                            onChange={(e) => setTypeSettings((v) => ({...v, font: e.target.value as 'kai' | 'song' | 'sans'}))}
                          >
                            <option value="kai">楷体 · 书卷</option>
                            <option value="song">宋体 · 刻本</option>
                            <option value="sans">黑体 · 清晰</option>
                          </select>
                        </label>
                        <details className="canvas-type-help">
                          <summary>？比例如何计算</summary>
                          <small>
                            同圈主字使用统一字号。辅标按主字单字高度配比，并在完整宫格内排布；五行、配对与其他辅标使用同一文字尺度。长标签需要更多宽度，空间不足时整组辅标协调缩小。状态说明见画布外的模式帮助。
                          </small>
                        </details>
                      </>
                    )}
                  </div>
                  <div className="canvas-zoom">
                    <button
                      aria-label="缩小画布"
                      onClick={() =>
                        setView((v) =>
                          zoomAt(v, {x: stage.current!.clientWidth / 2, y: stage.current!.clientHeight / 2}, v.scale / 1.2)
                        )
                      }
                    >
                      <Minus size={14} />
                    </button>
                    <span data-canvas-zoom>{Math.round(view.scale * 100)}%</span>
                    <button
                      aria-label="放大画布"
                      onClick={() =>
                        setView((v) =>
                          zoomAt(v, {x: stage.current!.clientWidth / 2, y: stage.current!.clientHeight / 2}, v.scale * 1.2)
                        )
                      }
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
          {phoneReading && mobileSection === 'calendar' && (
            <MobileCalendar
              dayPolicy={questionPolicy || (incomingChart.dayPolicy === '00' ? '00' : '23')}
              onClose={() => openMobileSection('compass')}
              onSettings={() => openMobileSection('settings')}
            />
          )}
          {phoneReading && appSettings && (
            <MobileFeaturePanel title="设置" onClose={() => openMobileSection('compass')}>
              <div className="app-settings mobile-settings-content" role="dialog" aria-label="App设置">
                <CloudConnectionButton />
                <CloudSuggestionButton />
                <details className="mobile-setting-group">
                  <summary>起局与时间</summary>
                  <TimeControls chart={chart} />
                  {snapshot && (
                    <p>
                      保存盘固定回放 · {basisLabel(chart.timeBasis)}
                      <button onClick={() => setCanvasMode('live')}>应用设置重新起局</button>
                    </p>
                  )}
                </details>
                <details className="mobile-setting-group">
                  <summary>命主资料</summary>
                  <PersonProfile
                    value={personProfile}
                    onChange={setPersonProfile}
                    onSave={timing.saveProfile}
                    onClear={timing.clearProfile}
                    onReload={timing.reloadShared}
                    expanded
                    sharedStatus={timing.sharedStatus}
                    sharedReady={timing.sharedReady}
                    sharedBusy={timing.sharedBusy}
                    birth={timing.birth}
                    settings={timing.settings}
                    onSettings={timing.setSettings}
                  />
                </details>
                <details className="mobile-setting-group">
                  <summary>分析与评分</summary>
                  <ScoringSettings />
                  <MechanicalRoleSettings />
                </details>
                <details className="mobile-setting-group" open>
                  <summary>光效开关</summary>
                  <p>吉光、用事金光、避凶和最佳方位沿用当前分析来源。</p>
                  <div className="mobile-light-controls" ref={setMobileLightHost} />
                </details>
                <details className="mobile-setting-group">
                  <summary>罗盘方向</summary>
                  <CompassSensor onHeading={updateHeading} />
                  <UprightModeSetting />
                </details>
                <details className="mobile-setting-group">
                  <summary>外观与显示</summary>
                  <button onClick={() => void toggleAppFullscreen()}>切换沉浸全屏</button>
                  <label className="app-label-toggle">
                    <input
                      type="checkbox"
                      aria-label="显示外圈宫位标签"
                      checked={showOuterLabels}
                      onChange={(e) => setOuterLabels(e.target.checked ? 'on' : 'off')}
                    />
                    外圈宫位标签
                  </label>
                  <button onClick={() => setOuterLabels('auto')}>随屏幕自动</button>
                  <button
                    onClick={() => {
                      fit();
                      openMobileSection('compass');
                    }}
                  >
                    全盘归位
                  </button>
                  <button
                    onClick={() => {
                      setCanvasMode('live');
                      openMobileSection('compass');
                    }}
                  >
                    回到当前实时盘
                  </button>
                  <button
                    onClick={() => {
                      openMobileSection('compass');
                      setAppLearning(true);
                    }}
                  >
                    学习资料与规则来源
                  </button>
                  {onOpenLibrary && (
                    <button
                      onClick={() => {
                        openMobileSection('compass');
                        onOpenLibrary();
                      }}
                    >
                      核心知识库 · 查作者与页码
                    </button>
                  )}
                  <select aria-label="App皮肤" value={palette} onChange={(e) => setPalette(validatePalette(e.target.value))}>
                    <option value="original">青岚</option>
                    <option value="elements">五行纯色</option>
                    <option value="textures">写实纹理</option>
                    <option value="celestial">月白鎏金</option>
                    <option value="solid">纯色</option>
                  </select>
                  {palette === 'solid' && (
                    <label>
                      盘面填充
                      <select
                        aria-label="App纯色盘面填充"
                        value={solidFill}
                        onChange={(e) => setSolidFill(validateSolidFill(e.target.value))}
                      >
                        <option value="white">白色 · 默认</option>
                        <option value="clear">透明</option>
                        <option value="color">彩色</option>
                      </select>
                    </label>
                  )}
                  {palette === 'solid' && solidFill === 'color' && (
                    <label>
                      填充颜色
                      <input
                        aria-label="App纯色盘面颜色"
                        type="color"
                        value={solidColor}
                        onChange={(e) => setSolidColor(validateSolidColor(e.target.value))}
                      />
                    </label>
                  )}
                  {palette === 'celestial' && (
                    <label className="app-label-toggle">
                      <input
                        type="checkbox"
                        aria-label="罗盘贴边显示"
                        checked={edgeFit}
                        onChange={(e) => setEdgeFit(e.target.checked)}
                      />
                      罗盘贴边显示（关闭后匹配插画留白）
                    </label>
                  )}
                  {palette === 'celestial' && (
                    <label className="app-mobile-scene">
                      手机方正构图
                      <select
                        aria-label="月白鎏金手机构图"
                        value={mobileCelestialScene}
                        onChange={(e) => setMobileCelestialScene(validateCelestialMobileScene(e.target.value))}
                      >
                        {Object.entries(celestialMobileScenes).map(([id, scene]) => (
                          <option key={id} value={id}>
                            {scene.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <button onClick={() => change({...design, shape: 'circle'})}>圆盘</button>
                  <button onClick={() => change({...design, shape: 'octagon'})}>八边形</button>
                  <button onClick={() => change({...design, shape: 'square'})}>九宫</button>
                  <button
                    onClick={() => {
                      openMobileSection('compass');
                      onDisplay?.(false);
                    }}
                  >
                    PC版工作台 · 完整设置
                  </button>
                  <p>
                    设备时区：{Intl.DateTimeFormat().resolvedOptions().timeZone}。{basisLabel(chart.timeBasis)}。
                  </p>
                </details>
                <details className="mobile-setting-group">
                  <summary>字号与阅读</summary>
                  <label>
                    主字填充 <output>{typeSettings.percent}%</output>
                    <input
                      aria-label="手机主字填充比例"
                      type="range"
                      min={design.shape === 'square' ? 50 : 40}
                      max={design.shape === 'square' ? 150 : 100}
                      step={5}
                      value={typeSettings.percent}
                      onChange={(event) => setTypeSettings((value) => ({...value, percent: Number(event.target.value)}))}
                    />
                  </label>
                  <label>
                    辅标相对比例 <output>{typeSettings.auxPercent ?? 50}%</output>
                    <input
                      aria-label="手机辅标比例"
                      type="range"
                      min={30}
                      max={design.shape === 'square' ? 180 : 80}
                      step={5}
                      value={typeSettings.auxPercent ?? 50}
                      onChange={(event) => setTypeSettings((value) => ({...value, auxPercent: Number(event.target.value)}))}
                    />
                  </label>
                  <label>
                    名称字体
                    <select
                      aria-label="手机名称字体"
                      value={typeSettings.font || 'kai'}
                      onChange={(event) =>
                        setTypeSettings((value) => ({...value, font: event.target.value as 'kai' | 'song' | 'sans'}))
                      }
                    >
                      <option value="kai">楷体</option>
                      <option value="song">宋体</option>
                      <option value="sans">黑体</option>
                    </select>
                  </label>
                  <button onClick={resetTypeSettings}>重置当前形状字体</button>
                </details>
                <details className="mobile-setting-group">
                  <summary>保存与导出</summary>
                  <button onClick={save}>保存宫盘</button>
                  <button onClick={exportDesign}>导出宫盘数据</button>
                  <button type="button" onClick={() => input.current?.click()}>
                    导入宫盘数据
                  </button>
                </details>
              </div>
            </MobileFeaturePanel>
          )}
          {phoneReading && (
            <MobileUpright
              timeControls={
                <div className="upright-controls">
                  <div className="upright-time-bar">
                    <ChartTimeControls
                      chart={chart}
                      live={canvasMode === 'live' && !snapshot && !livePreview && timing.settings.scene !== 'birth'}
                      onBeforeChange={switchSolarTime}
                    />
                  </div>
                  {dayTimeline}
                </div>
              }
              settingsControls={
                <div className="upright-controls upright-settings">
                  <TimeControls chart={chart} />
                  <ScoringSettings />
                  <MechanicalRoleSettings />
                  <UprightModeSetting />
                  <section className="upright-light-settings">
                    <h3>光效与提示音</h3>
                    <div className="mobile-light-controls" ref={setUprightLightHost} />
                  </section>
                  <NativeModelSettings />
                </div>
              }
              covered={mobileAskOpen && uprightChat}
              onAsk={() => {
                setUprightChat(true);
                openMobileAsk(true);
                analysisState.setSource('ai');
              }}
              enabled={mobileSection === 'compass' && (!mobileAskOpen || uprightChat) && !appLearning && !wordCard}
              chart={chart}
              purpose={mapPurpose}
              variant={mapVariant}
              actor={localActor}
              system={mapSystem}
              qfdkPurpose={mapQfdkPurpose}
              remote={isCloudChart ? cloudReadingModel : undefined}
              display={aiDisplay}
              bestDirections={mapDirections}
              onModeChange={updateUprightMode}
            />
          )}
          {!phoneReading && <div>{mobileAnalysisContent}</div>}
          {
            <CompassAppDock
              upright={uprightChat}
              mobile={phoneReading}
              mobileOpen={mobileAskOpen}
              onMobileOpen={openMobileAsk}
              analysisContent={mobileAnalysisContent}
              base={canvasMode === 'base'}
              display={aiDisplay}
              liveMode={canvasMode === 'live' && !livePreview}
              locations={mapLocations}
              onLocalAnalysis={receiveLocalAnalysis}
              chart={chart}
              actionRole={actionRole === 'guest' ? 'client' : actionRole === 'host' ? 'master' : 'unknown'}
              onActionRole={(v) => setActionRole(v === 'client' ? 'guest' : v === 'master' ? 'host' : 'none')}
              onReading={setPurposeReading}
              onReplay={replayTime}
            />
          }
          {phoneReading
            ? mobileSection === 'map' && (
                <MobileFeaturePanel title="地图套盘" onClose={() => openMobileSection('compass')}>
                  {mapPanel}
                </MobileFeaturePanel>
              )
            : mapPanel}{' '}
          {readerVisible && readerContent && (
            <MobileFeaturePanel title="九宫详解" onClose={() => openMobileSection('compass')}>
              <CanvasPhoneReader
                comprehensive={
                  mobileReadings?.get(readingPalace) ? (
                    <PalaceReading
                      chart={readerContent.chart}
                      reading={mobileReadings.get(readingPalace)!}
                      purpose={mapPurpose}
                    />
                  ) : undefined
                }
                rings={readerContent.rings}
                chart={readerContent.chart}
                base={readerContent.base}
                preparing={!readerReady}
                palace={readingPalace}
                onPalace={chooseAppPalace}
                annotations={readerContent.annotations}
                onTerm={(name, detail) =>
                  setWordCard({
                    name,
                    brief: detail || functionText(name) || lookup(name)?.brief || '此项沿用当前盘面，请结合所属圈层阅读。',
                    x: Math.max(8, Math.min(innerWidth - 460, innerWidth / 2 - 220)),
                    y: Math.max(12, innerHeight * 0.12)
                  })
                }
              />
            </MobileFeaturePanel>
          )}
          {!phoneReading && (
            <>
              <div className="canvas-attribute-note">
                宫位与方位是固定底图；星、门、神、干的落点会变。五行角标属于名词，随名词移动，不由所在格子决定。五行颜色不表示吉凶。四季圈表示春木、夏火、秋金、冬水的季节之气，不是宫五行。
              </div>
              <div className="canvas-hint">
                {moving !== null && target !== null
                  ? `松开后插入第${target + 1}圈位置 · 其余圈已让位预览`
                  : '拖动平移 · 滚轮缩放 · 点击名词查看释义'}
              </div>
            </>
          )}
        </div>
        {!phoneReading && (
          <aside className="canvas-inspector">
            <div className="inspector-title">
              <h2>圈层与内容</h2>
              <span>{design.rings.length} 圈</span>
            </div>
            <button
              className={'center-select ' + (selected === 'center' ? 'chosen' : '')}
              onClick={() => setSelected('center')}
            >
              <span className="center-empty" />
              中宫信息 <small>始终在最内侧</small>
            </button>
            <p className="layer-order">从内到外 · 拖动列表可调整内外顺序</p>
            <div className="canvas-layer-list">
              {displayRings.map((r, i) => (
                <div
                  key={r.id}
                  className={'canvas-layer ' + (selected === r.id ? 'chosen' : '')}
                  draggable
                  onDragStart={(e) => {
                    listDrag.current = r.id;
                    setMoving(design.rings.findIndex((x) => x.id === r.id));
                    setSelected(r.id);
                    e.dataTransfer.setData('text/plain', r.id);
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    const from = design.rings.findIndex((x) => x.id === listDrag.current);
                    if (from < 0 || r.id === listDrag.current) return;
                    const box = e.currentTarget.getBoundingClientRect();
                    const original = design.rings.findIndex((x) => x.id === r.id);
                    const slot = original + (e.clientY > box.top + box.height / 2 ? 1 : 0);
                    setTarget(Math.max(0, Math.min(design.rings.length - 1, slot > from ? slot - 1 : slot)));
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const from = design.rings.findIndex((r) => r.id === listDrag.current);
                    if (from >= 0) {
                      const to = target ?? i;
                      change(moveRing(design, from, to));
                      setMessage(`已插入第${to + 1}圈位置，其余圈依次让位`);
                    }
                    listDrag.current = null;
                    setMoving(null);
                    setTarget(null);
                  }}
                  onDragEnd={() => {
                    listDrag.current = null;
                    setMoving(null);
                    setTarget(null);
                  }}
                >
                  <button onClick={() => focusRing(r.id)} aria-label={`选择第${i + 1}圈 ${r.name}`}>
                    <GripVertical size={13} />
                    <i style={{background: color[r.tone][0]}} />
                    <span>{String(i + 1).padStart(2, '0')}</span>
                    <span className="layer-label" title={r.name}>
                      {r.name}
                    </span>
                    <small className={'ring-status ' + ringState(r)}>
                      {r.binding === readingPlate
                        ? '读奇重点'
                        : ringState(r) === 'fixed'
                          ? '固定'
                          : ringState(r) === 'catalog'
                            ? '待排方'
                            : canvasMode === 'base'
                              ? '动态·暂停'
                              : '动态'}
                    </small>
                  </button>
                  <div>
                    <button
                      aria-label={`第${i + 1}圈向内移动`}
                      disabled={i === 0}
                      onClick={() => change(moveRing(design, i, i - 1))}
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      aria-label={`第${i + 1}圈向外移动`}
                      disabled={i === design.rings.length - 1}
                      onClick={() => change(moveRing(design, i, i + 1))}
                    >
                      <ArrowDown size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="add-layer">
              <select aria-label="新增圈层类型" value={template} onChange={(e) => setTemplate(e.target.value)}>
                {[
                  '四象〔固定方位〕',
                  '自定义圈',
                  '八方位',
                  '宫名',
                  '后天八卦',
                  '本局格局',
                  '本位九星',
                  '本位八门',
                  '本局八神',
                  '天盘干',
                  '地盘干',
                  ...extensionTemplates.map((t) => t.name)
                ].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <button onClick={add} className="primary" disabled={design.rings.length >= 24}>
                <Plus size={14} />
                添加圈层
              </button>
            </div>
            <div className="canvas-editor">
              {selected === 'center' ? (
                <>
                  <h3>中五宫 · 本局信息</h3>
                  <button onClick={fillCenter}>填入本位中宫信息</button>
                  <textarea
                    aria-label="中宫信息"
                    rows={5}
                    maxLength={400}
                    placeholder="这里不放阴阳图。\n写下中宫、日期或你的学习笔记…"
                    value={design.centerText}
                    onChange={(e) => change({...design, centerText: e.target.value})}
                  />
                  <small>笔记在此编辑，导出保留全文。</small>
                  <details>
                    <summary>？各圈中宫对应</summary>
                    {displayRings.map((r) => (
                      <p key={r.id}>
                        {r.name}：{centerRingValue(r, chart, canvasMode === 'base')}
                      </p>
                    ))}
                  </details>
                </>
              ) : ring ? (
                <>
                  <div className="ring-editor-title">
                    <h3>第{index + 1}圈 · 编辑内容</h3>
                    <button
                      aria-label="删除所选圈层"
                      disabled={design.rings.length === 1}
                      onClick={() => {
                        change({...design, rings: design.rings.filter((r) => r.id !== selected)});
                        setSelected('center');
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <label>
                    圈名
                    <input
                      aria-label="圈层名称"
                      maxLength={40}
                      value={ring.name}
                      onChange={(e) => updateRing({name: e.target.value})}
                    />
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      aria-label="自动圈宽"
                      checked={ring.width === undefined}
                      onChange={(e) =>
                        updateRing({width: e.target.checked ? undefined : ringThickness(displayRings[index], design.ringWidth)})
                      }
                    />{' '}
                    自动圈宽 · 按内容量
                  </label>
                  <label>
                    本圈厚度 {Math.round(bounds[index].outer - bounds[index].inner)}
                    <input
                      aria-label="本圈厚度"
                      type="range"
                      min={100}
                      max={1800}
                      step={20}
                      value={ring.width ?? ringThickness(displayRings[index], design.ringWidth)}
                      onChange={(e) => updateRing({width: Number(e.target.value)})}
                    />
                  </label>
                  <small>拖动后改为手动；勾选自动可恢复。圆形调整径向厚度，八边形同步调整边距。</small>
                  <div className="tone-picker">
                    {(['mint', 'ivory', 'blue', 'peach'] as const).map((t) => (
                      <button
                        aria-label={`圈层配色 ${t}`}
                        className={ring.tone === t ? 'chosen' : ''}
                        key={t}
                        style={{background: color[t][0]}}
                        onClick={() => updateRing({tone: t})}
                      />
                    ))}
                  </div>
                  <div className="cell-editor">
                    {(ring.system === 'branch' ? extensionDisplayCells(ring) : ring.cells).map((c, i) => (
                      <label key={i}>
                        {ring.system === 'branch'
                          ? c + '方〔固定〕'
                          : ring.system === 'monthGeneral'
                            ? ['午', '未', '申', '酉', '戌', '亥', '子', '丑', '寅', '卯', '辰', '巳'][i] + '原支'
                            : ring.system === 'lifeStages'
                              ? ['午', '未', '申', '酉', '戌', '亥', '子', '丑', '寅', '卯', '辰', '巳'][i] + '支'
                              : ring.cells.length === 12
                                ? '目录' + (i + 1)
                                : directions[i] + '区'}
                        <textarea
                          title={ring.binding || ring.system ? '本圈内容随排盘自动更新；自由文字请使用自定义圈。' : undefined}
                          readOnly={!!ring.binding || !!ring.system || ring.fixedKind === 'fourSymbols'}
                          aria-label={`分区${i + 1}内容`}
                          rows={2}
                          maxLength={100}
                          value={c}
                          onChange={(e) => updateRing({cells: ring.cells.map((v, n) => (n === i ? e.target.value : v))})}
                        />
                      </label>
                    ))}
                  </div>
                </>
              ) : (
                <p>选择一个圈层进行编辑。</p>
              )}
            </div>
            <details className="canvas-sizes">
              <summary>宫盘尺寸</summary>
              <label>
                中宫半径
                <input
                  aria-label="中宫半径"
                  type="range"
                  min={design.rings.length >= 4 ? 800 : 60}
                  max={1400}
                  value={canvasCenterRadius(design)}
                  onChange={(e) => change({...design, centerRadius: +e.target.value})}
                />
              </label>
              <label>
                圈层宽度
                <input
                  aria-label="圈层宽度"
                  type="range"
                  min={40}
                  max={120}
                  value={design.ringWidth}
                  onChange={(e) => change({...design, ringWidth: +e.target.value})}
                />
              </label>
            </details>
            <div className="canvas-file-tools">
              <button onClick={exportSvg}>
                <Download size={14} />
                导出 SVG
              </button>
              <button onClick={() => input.current?.click()}>
                <Upload size={14} />
                导入宫盘
              </button>
            </div>
            <p className="canvas-static-note">固定底图保持静止；变化演示与实时模式只在落点或事件改变时播放换盘动画。</p>
          </aside>
        )}
      </div>
      <input ref={input} type="file" accept=".json,application/json" hidden onChange={(e) => void load(e.target.files?.[0])} />
      {phoneReading && appLearning && renderLearningGuide()}
      {canvasSearch.trim() && searchHits.length > 0 && (
        <p className="canvas-search-location" role="status">
          查找高亮：{searchHits[searchIndex]?.label} · {searchHits[searchIndex]?.ring} · {searchHits[searchIndex]?.reason}
          。仅表示查找命中，不表示五行或吉凶。
        </p>
      )}
      {(message || cloudReadError || cloudProblem || cloudReading || (cloudEdition && connectionIssue)) && (
        <p className="canvas-message" role="status">
          {cloudReadError ||
            cloudProblem ||
            (cloudReading ? '正在从云端读取盘面…' : (cloudEdition && connectionIssue) || message)}
          {cloudEdition && (cloudReadError || cloudProblem || connectionIssue) && (
            <button type="button" onClick={retryCloud}>
              重试连接
            </button>
          )}
        </p>
      )}
      <dialog
        ref={desktopDialog}
        className="desktop-workbench-dialog"
        data-desktop-panel={desktopPanel || ''}
        aria-label={desktopPanelTitle}
        onCancel={() => {
          setDesktopPanel(null);
          setWordCard(null);
        }}
        onClose={() => {
          if (!desktopDialog.current?.open) {
            setDesktopPanel(null);
            setWordCard(null);
          }
        }}
      >
        {desktopPanel && !phoneReading && (
          <>
            <header className="desktop-dialog-header">
              <div>
                <span className="workbench-section-label">青岚 · 工作台</span>
                <h2>{desktopPanelTitle}</h2>
              </div>
              <button type="button" aria-label="关闭工作台面板" onClick={() => setDesktopPanel(null)}>
                ×
              </button>
            </header>
            <div className="desktop-panel-body">
              {desktopPanel === 'setup' && (
                <>
                  <ScoringSettings />
                  <MechanicalRoleSettings />
                  <div hidden={phoneReading}>
                    <TimeControls chart={chart} expanded />
                    {timing.settings.scene === 'birth' && (
                      <p className="canvas-static-note">
                        出生盘固定使用出生资料时刻；问事地点与实时钟表不参与本盘。需当下问事请在起局用途切回“本次问事”。
                      </p>
                    )}
                    {snapshot && (
                      <p className="time-pending">
                        保存盘固定回放 · {basisLabel(chart.timeBasis)}；当前设置不会重算此盘。
                        <button onClick={() => setCanvasMode('live')}>应用设置重新起局</button>
                      </p>
                    )}
                  </div>
                  <details className="desktop-meta-details">
                    <summary>本盘条件与校时详情</summary>
                    <div className="canvas-time-stem">
                      <button
                        className="term-alignment-reference"
                        onClick={(e) =>
                          setWordCard({
                            name: '正授／超神／接气·交节参考',
                            brief: `所选交节日元序参考：${alignment.state}。\n当前已交节：${alignment.term} ${formatTime(alignment.termMs, 'Asia/Shanghai', true)}。\n交节所属日：${alignment.termDay} ${alignment.termDayPillar}，属${alignment.termYuan}。\n比较上元符头：${alignment.head} ${alignment.headDay}；符头日开始${formatTime(alignment.headStart, 'Asia/Shanghai', true)}。\n${alignment.offsetDays === 0 ? '符与节同日' : alignment.offsetDays < 0 ? '符先节后，提前' + -alignment.offsetDays + '日' : '节先符后，推后' + alignment.offsetDays + '日'} → ${alignment.state}。\n口径：${alignment.basis}。换日${alignment.dayPolicy === '23' ? '子初23:00' : '子正00:00'}；同日按日界判断，不要求交节与符头起点秒相等。\n前上元候选：${alignment.previousHead} ${alignment.previousHeadDay}；后上元候选：${alignment.nextHead} ${alignment.nextHeadDay}。前后两个上元符头并列显示，按当前元序取用。\n当前拆补日符头：${alignment.currentFuTou}、${alignment.currentYuan}；与本节比较的上元符头是不同输入。本功能未改局数、盘或自动置闰。\n出处：法窍论超接置闰、旨归相关段，以及协纪辨方书八门九星定例歌。原句“接气超神为准则”只支持名目，具体符头条件由注本说明。`,
                            x: Math.min(e.clientX + 12, window.innerWidth - 280),
                            y: Math.min(e.clientY + 12, window.innerHeight * 0.18)
                          })
                        }
                      >
                        授气参考：{alignment.state}
                      </button>
                      <button
                        type="button"
                        className="season-month-context"
                        onClick={(e) =>
                          setWordCard({
                            name: '节气月支五行',
                            brief: `月柱${monthContext.pillar}，月支${monthContext.branch}属${monthContext.element}。\n交节区间：${monthContext.startName} ${monthContext.start}至${monthContext.endName} ${monthContext.end}（北京时间，结束不含）。\n以节换月，不是农历初一或十二月将；教学模式参考日期不随手选时柱改变。\n寅卯木、巳午火、申酉金、亥子水、辰戌丑未土。这里只为九星月令状态取依据，四土月取整个月支，不混季末十八日算法。`,
                            x: Math.min(e.clientX + 12, window.innerWidth - 280),
                            y: Math.min(e.clientY + 12, window.innerHeight * 0.18)
                          })
                        }
                        title={`节气月柱${monthContext.pillar}；${monthContext.startName} ${monthContext.start}至${monthContext.endName} ${monthContext.end}，北京时间。不是农历月份或月将。`}
                      >
                        {canvasMode === 'teach' ? '教学参考月令' : '节气月令'}：{monthContext.branch}月〔{monthContext.element}
                        〕
                      </button>
                      {canvasMode === 'teach' ? (
                        <span>
                          教学条件：{teachYang ? '阳遁' : '阴遁'}
                          {teachJu}局 · {teachTime}时（不对应当前公历／农历时刻）
                        </span>
                      ) : (
                        <>
                          <span>
                            公历{chart.timeBasis?.solar ? '〔原始北京时间〕' : ''} {formatTime(chart.inputTime)}
                          </span>
                          <span>
                            农历 {lunar.getMonthInChinese()}月{lunar.getDayInChinese()} · {chart.pillars[3][1]}时
                          </span>
                        </>
                      )}
                      <button
                        onClick={(e) =>
                          setWordCard({
                            name: '时干',
                            brief:
                              functionText('时干')! +
                              `\n本盘时干${hourStem}，地盘定位${earthHourPalace?.name}，天盘落点${skyHourPalace?.name}。`,
                            x: Math.min(e.clientX, innerWidth - 330),
                            y: Math.min(e.clientY + 15, innerHeight - 440)
                          })
                        }
                      >
                        时干 <b>{hourStem}</b>
                        <small data-hour-stem-polarity>{stemPolarityLabel(hourStem)}</small>
                        {hourStem === '甲' ? ` · ${chart.xun}遁${chart.xunStem}` : ''}
                      </button>
                      <span
                        className="qimen-hour-group-label"
                        data-qimen-hour-group={qimenHourGroup(hourStem)}
                        aria-label="当前奇门时干分组"
                      >
                        {hourStem}时属于{qimenHourGroup(hourStem)}
                      </span>
                      <button
                        data-hour-tomb={timeTomb.matched ? 'matched' : 'not_matched'}
                        onClick={(e) =>
                          setWordCard({
                            name: '时干入墓',
                            brief: `参考时柱${chart.pillars[3]}：时干${timeTomb.stem}的墓支为${timeTomb.tombBranch}，当前时支${timeTomb.branch}，${timeTomb.matched ? '条件成立' : '条件未命中'}。按阳顺阴逆、土随火的十干十二长生表比较时柱本身；不是天盘时干落宫。${canvasMode === 'base' ? '本位模式显示固定的示例时间。' : ''}`,
                            x: e.clientX,
                            y: e.clientY
                          })
                        }
                      >
                        {timeTomb.matched ? '时干入墓' : '时柱·未入墓'}
                      </button>
                      <button
                        data-five-not-meet={fiveCondition.matched ? 'matched' : 'not_matched'}
                        aria-label="五不遇时判定"
                        onClick={(e) =>
                          setWordCard({
                            name: '五不遇时',
                            brief:
                              `${canvasMode === 'teach' ? '教学：参考日柱＋手选时柱' : canvasMode === 'base' ? '本位：冻结参考时间' : '当前参考时间'}。日柱${chart.pillars[2]}，时柱${chart.pillars[3]}。\n${fiveNotMeetProof(chart.pillars[2][0], chart.pillars[3][0])}\n` +
                              functionText('五不遇时'),
                            x: e.clientX,
                            y: e.clientY
                          })
                        }
                      >
                        {fiveCondition.matched ? '五不遇时' : '五不遇·未命中'}
                        <span aria-hidden="true"> ？</span>
                      </button>
                      <small>
                        地盘定位：{earthHourPalace?.name} · 天盘落点：{skyHourPalace?.name}
                        {skyHourPalace?.residentStem === effectiveHourStem ? '（寄干）' : ''}
                      </small>
                    </div>
                  </details>
                </>
              )}
              {desktopPanel === 'profile' && (
                <>
                  <div hidden={phoneReading}>
                    <PersonProfile
                      expanded
                      value={personProfile}
                      onChange={setPersonProfile}
                      onSave={timing.saveProfile}
                      onClear={timing.clearProfile}
                      onReload={timing.reloadShared}
                      sharedStatus={timing.sharedStatus}
                      sharedReady={timing.sharedReady}
                      sharedBusy={timing.sharedBusy}
                      birth={timing.birth}
                      settings={timing.settings}
                      onSettings={timing.setSettings}
                    />
                  </div>
                </>
              )}
              {desktopPanel === 'appearance' && (
                <>
                  <p className="desktop-panel-intro">选择适合你的阅读方式。圈层、字体和配色都可以随时调整。</p>
                  <div className="canvas-palette-controls">
                    <label>
                      画布配色{' '}
                      <select
                        aria-label="画布配色方案"
                        value={palette}
                        onChange={(e) => setPalette(validatePalette(e.target.value))}
                      >
                        <option value="original">原配色 · 青岚</option>
                        <option value="elements">五行 · 纯色</option>
                        <option value="textures">五行 · 写实纹理</option>
                        <option value="celestial">月白鎏金 · 月夜书房</option>
                        <option value="solid">纯色 · 白色优先</option>
                      </select>
                    </label>
                    {palette === 'solid' && (
                      <label>
                        盘面填充{' '}
                        <select
                          aria-label="纯色盘面填充"
                          value={solidFill}
                          onChange={(e) => setSolidFill(validateSolidFill(e.target.value))}
                        >
                          <option value="white">白色填充 · 默认</option>
                          <option value="clear">透明 · 露出下方背景</option>
                          <option value="color">彩色填充</option>
                        </select>
                      </label>
                    )}
                    {palette === 'solid' && solidFill === 'color' && (
                      <label>
                        填充颜色{' '}
                        <input
                          aria-label="纯色盘面颜色"
                          type="color"
                          value={solidColor}
                          onChange={(e) => setSolidColor(validateSolidColor(e.target.value))}
                        />
                      </label>
                    )}
                    <label className="canvas-emoji-toggle">
                      <input
                        type="checkbox"
                        aria-label="显示Emoji标识"
                        checked={emojiEnabled}
                        onChange={(e) => setEmojiEnabled(e.target.checked)}
                      />
                      Emoji 标识
                    </label>
                    <details className="canvas-emoji-help">
                      <summary>？Emoji 说明</summary>
                      <p>
                        覆盖各圈成员、五行、吉凶状态和事件标签。宫名改用对应卦象，不受Emoji开关影响；中五没有对应八卦。开启后显示图标，文字照常保留；开关保存在本机，可随时切换配色。
                      </p>
                    </details>
                    <span className="palette-swatches">
                      {Object.entries(paletteMaterials).map(([element, m]) => (
                        <span key={element}>
                          <i
                            style={{
                              background:
                                palette === 'textures'
                                  ? `url(/assets/five-elements/${m.file}) center/cover`
                                  : celestialFill(palette, element as keyof typeof paletteMaterials, m.color)
                            }}
                          />
                          {element}
                          {palette === 'textures' ? ' · ' + m.label : ''}
                        </span>
                      ))}
                    </span>
                    <details>
                      <summary>？配色依据</summary>
                      <p>
                        {palette === 'celestial' && (
                          <span>
                            月白鎏金：月白纸面、雾青木、月蓝水、藕霞火、绢金金、暖灰土。网格与双线只标固定底图；五行属于名词，颜色不表示吉凶。场景装饰不参与排盘。导出
                            SVG 保留宫盘主题，不含外围插画。
                            <br />
                          </span>
                        )}
                        纯色沿用青岚的柔和色系：木苔绿、火暖桃、土灰米、金浅金、水浅蓝。纹理以深浅、颗粒／纵纹／金属反光区分木土金。按名词自身已核五行填格；星、门、干移宫后保留自身五行。主干／寄干五行不同时按标签顺序分片，同五行合为一色。八神、节气、格局和未核五行项保留原色；十二天将按其独立口径，不与八神合并。固定网格仍表示底图身份，颜色不表示吉凶。写实纹理为生成的特写素材，加浅色遮罩保证阅读。此选择在本机记忆，随时切回原配色。
                      </p>
                    </details>
                  </div>
                  <section className="desktop-motion-settings">
                    <h3>换盘过渡</h3>
                    <label>
                      <input
                        aria-label="桌面换盘动画"
                        type="checkbox"
                        checked={gentleMotion}
                        onChange={(e) => {
                          captureMotion();
                          setGentleMotion(e.target.checked);
                        }}
                      />
                      开启换盘动画
                    </label>
                    <label>
                      移动方式
                      <select
                        aria-label="桌面换盘动画样式"
                        value={motionStyle}
                        onChange={(e) => setMotionStyle(validateMotionStyle(e.target.value))}
                      >
                        <option value="rings">{design.shape === 'square' ? '宫位联动' : '年轮联动'}</option>
                        <option value="tokens">文字移宫</option>
                      </select>
                    </label>
                    <small>仅在实际换盘时过渡；尊重系统的减少动态效果设置。</small>
                  </section>
                </>
              )}
              {desktopPanel === 'help' && (
                <>
                  <p className="desktop-panel-intro">说明按主题收在这里。需要时展开，也可以直接点击宫盘里的名词。</p>
                  <details className="canvas-help">
                    <summary aria-label="模式说明与参考参数">？ 模式与参数</summary>
                    <div className="canvas-help-body">
                      <div className="canvas-mode-description">
                        <b>{canvasModeLabels[canvasMode]}：</b>
                        {canvasModeDescriptions[canvasMode]}
                        <small>拖动模式按钮调整顺序 · 刷新后始终进入实时模式</small>
                      </div>
                      <div className="canvas-reference-params">
                        <b>
                          {canvasMode === 'base'
                            ? '本位绘图'
                            : canvasMode === 'teach'
                              ? '教学排盘 · 手动条件'
                              : canvasMode === 'demo'
                                ? '变化演示'
                                : '实时排盘'}
                        </b>
                        <span>
                          {canvasMode === 'teach' ? '非时间自动定局 · 教学条件' : '参考时刻 ' + formatTime(chart.inputTime)}
                          {canvasMode === 'live' ? '（自动更新）' : '（已冻结）'}
                        </span>
                        <span>
                          旬首 {chart.xun} · 遁{chart.xunStem}
                        </span>
                        <span>
                          {chart.yang ? '阳遁' : '阴遁'}
                          {chart.ju}局
                        </span>
                        <span>
                          时干 {chart.pillars[3][0]} · 时支 {chart.pillars[3][1]}
                        </span>
                        <small>这些是参考盘参数，没有固定本宫。地盘干与八神仅可复制为该参考盘的排布。</small>
                      </div>
                    </div>
                  </details>
                  <div className="stem-hour-quick-guide" aria-label="奇门阴阳时分组规则">
                    <span>
                      <b>奇门五阳时：</b>甲、乙、丙、丁、戊时。
                    </span>
                    <span>
                      <b>奇门五阴时：</b>己、庚、辛、壬、癸时。
                    </span>
                    <small>这是按时干前五／后五分组。与普通阳干、阴干不同，也不是白天／夜晚或阳遁／阴遁。</small>
                    <span className="three-wonder-reading-note" data-reading-priority-name={readingName}>
                      <b>坐击语境的读奇重点：{readingName}</b>
                      {!design.rings.some((r) => r.binding === readingPlate) ? '（当前未显示该圈）' : ''}。
                      {qimenHourGroup(hourStem)}优先读{readingPlate === 'heaven' ? '天盘' : '地盘'}乙、丙、丁 →{' '}
                      <b data-host-guest-reference={readingPlate === 'heaven' ? 'guest' : 'host'}>
                        {readingPlate === 'heaven' ? '客方取用参考〔先动〕' : '主方取用参考〔后应〕'}
                      </b>
                      。另一盘仍保留，其他格局按各自规则判。
                    </span>
                    {confirmMechanicalRole && (
                      <div className="host-guest-role-controls">
                        <label>
                          我的行动角色
                          <select
                            aria-label="我的行动角色"
                            value={actionRole}
                            onChange={(e) => setActionRole(e.target.value as 'none' | 'guest' | 'host')}
                          >
                            <option value="guest">客 · 先动</option>
                            <option value="host">主 · 后应</option>
                          </select>
                        </label>
                        <span data-action-role={actionRole}>
                          {actionRole === 'none'
                            ? '先说明本次行动：我先发起，还是等对方来？'
                            : actionRole === 'guest'
                              ? '手选客：主动发起、先去找对方。'
                              : '手选主：留在原处、等待后应。'}
                        </span>
                        <small>本次角色沿用你的选择，刷新后回到客方。时序参考不是当前利主／利客的判定。</small>
                      </div>
                    )}
                  </div>
                  {renderLearningGuide()}
                </>
              )}
            </div>
            {desktopPanel && wordCardView}
          </>
        )}
      </dialog>
    </section>
  );
});
