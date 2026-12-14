import {useCanvasPreferences} from './canvasPreferences';
import {collectCanvasLayoutGraphics, type CanvasLayoutGraphics} from './canvasLayoutPerformance';
import {flushSync} from 'react-dom';
import {CanvasLayoutScheduler} from './canvasLayoutScheduler';
import {measureSvgBox} from './svgTextMetrics';
import {CanvasLayoutCache} from './canvasLayoutCache';
import {collectPhoneAnnotations, type PhoneAnnotation} from './CanvasPhoneReader';
import {CanvasMotion} from './canvasMotion';
import {layoutSquareLabels, squareMetrics, squareZones} from './SquareCanvas';
import {rasterizeCanvasEmoji} from './canvasEmojiRaster';
import {useCanvasViewport} from './canvasViewport';
import {decorateCanvasEmoji} from './canvasEmoji';
import {enlargeCanvasLabels, prepareCanvasLabelLayout} from './canvasTypography';
import {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import type {Chart} from './domain';
import {layoutBounds, type CanvasDesign, type CanvasRing} from './canvasModel';
import {matchCanvasText} from './searchMatching';
import {type CanvasMode} from './canvasPresentation';
import {useCanvasAppearance} from './useCanvasAppearance';

import type {RefObject} from 'react';
import type {CanvasTypeSettings} from './canvasTypeSettings';
import type {ChartPresentation} from './canvasPresentation';

function worldBox(el: SVGGraphicsElement, inverse: DOMMatrix, padding = 0) {
  const matrix = el.getCTM();
  if (!matrix) return null;
  const box = measureSvgBox(el);
  if (!box.width || !box.height) return null;
  const {a, b, c, d, e, f} = inverse.multiply(matrix);
  // Transform the box into world coordinates without allocating four DOMPoints per label.
  const x = a * box.x + c * box.y + e + Math.min(0, a * box.width) + Math.min(0, c * box.height) - padding;
  const y = b * box.x + d * box.y + f + Math.min(0, b * box.width) + Math.min(0, d * box.height) - padding;
  return {
    x,
    y,
    width: Math.abs(a * box.width) + Math.abs(c * box.height) + 2 * padding,
    height: Math.abs(b * box.width) + Math.abs(d * box.height) + 2 * padding
  };
}

function readLabels(world: SVGGElement) {
  const texts = [];
  for (const el of world.querySelectorAll<SVGTextElement>('text')) {
    if (el.closest('[data-search-highlights]')) continue;
    const parts: string[] = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let item = walker.nextNode(); item; item = walker.nextNode()) {
      if (!item.parentElement?.closest('title,[data-canvas-emoji],[data-canvas-trigram]')) parts.push(item.textContent || '');
    }
    const ring = el.closest('[data-ring-id]');
    texts.push({
      el,
      label: parts.join('').trim(),
      ring: el.closest('[data-ring-name]')?.getAttribute('data-ring-name') || '中宫',
      binding: ring?.getAttribute('data-ring-binding'),
      system: ring?.getAttribute('data-ring-system')
    });
  }
  return texts;
}

interface LayoutInput {
  viewport: ReturnType<typeof useCanvasViewport>;
  appearance: ReturnType<typeof useCanvasAppearance>;
  presentation: ChartPresentation;
  typeSettings: CanvasTypeSettings;
  design: CanvasDesign;
  displayRings: CanvasRing[];
  bounds: ReturnType<typeof layoutBounds>;
  phoneReading: boolean;
  readerVisible: boolean;
  canvasMode: CanvasMode;
  gentleMotion: boolean;
  layoutChartKey: string;
  localActor: 'client' | 'master';
  localFocusDoors: string[];
  lifeStem: string;
  activeGeneral: string;
  gestureActive: RefObject<boolean>;
  moving: number | null;
  target: number | null;
}
export function useCanvasLayout({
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
}: LayoutInput) {
  const {stage, svg, setView, endPan} = viewport;
  const {palette, emojiEnabled, showZodiac, showStemTitles, showStemAddition, motionStyle} = appearance;
  const {chart, readingPlate} = presentation;
  const storage = useCanvasPreferences();
  const drawAdditions =
    showStemAddition && displayRings.some((r) => r.binding === 'heaven') && displayRings.some((r) => r.binding === 'earth');
  const [phoneAnnotations, setPhoneAnnotations] = useState<PhoneAnnotation[]>([]);
  const [additionObstacles, setAdditionObstacles] = useState<{x: number; y: number; width: number; height: number}[]>([]);
  const readerSnapshot = useRef<{chart: Chart; rings: CanvasRing[]; base: boolean; annotations: PhoneAnnotation[]} | null>(
    null
  );
  const [initialMotion] = useState(() => new CanvasMotion());
  const motion = useRef(initialMotion);
  const [layoutScheduler] = useState(() => new CanvasLayoutScheduler());
  const [layoutRevision, setLayoutRevision] = useState(0);
  const preparedChange = useRef(''),
    capturedCommit = useRef('');
  useLayoutEffect(() => {
    if (import.meta.env.DEV && Object.getPrototypeOf(motion.current) !== CanvasMotion.prototype) {
      motion.current.reset();
      motion.current = new CanvasMotion();
    }
  });
  const layoutRenderKey = useMemo(
    () =>
      JSON.stringify([
        layoutChartKey,
        localActor,
        localFocusDoors,
        design,
        typeSettings,
        emojiEnabled,
        showZodiac,
        showStemTitles,
        showStemAddition,
        palette,
        moving,
        target,
        phoneReading
      ]),
    [
      layoutChartKey,
      localActor,
      localFocusDoors,
      design,
      typeSettings,
      emojiEnabled,
      showZodiac,
      showStemTitles,
      showStemAddition,
      palette,
      moving,
      target,
      phoneReading
    ]
  );
  useEffect(() => {
    try {
      storage.setItem('qinglan-canvas-motion', String(gentleMotion));
    } catch {}
    if (!gentleMotion) motion.current.cancel();
  }, [gentleMotion]);
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)'),
      stop = () => {
        if (document.visibilityState === 'hidden' || reduced.matches) motion.current.cancel();
      };
    document.addEventListener('visibilitychange', stop);
    reduced.addEventListener('change', stop);
    return () => {
      document.removeEventListener('visibilitychange', stop);
      reduced.removeEventListener('change', stop);
      motion.current.reset();
      layoutScheduler.dispose();
      fixedLayoutCache.dispose();
    };
  }, []);
  useEffect(() => {
    const host = stage.current;
    if (!host) return;
    const stop = () => motion.current.cancel();
    host.addEventListener('qinglan-viewport-change', stop);
    return () => host.removeEventListener('qinglan-viewport-change', stop);
  }, []);
  const captureMotion = () => {
    const world = svg.current?.querySelector<SVGGElement>('[data-world]');
    svg.current?.dispatchEvent(new Event('qinglan-canvas-source-needed'));
    if (world && phoneReading) motion.current.captureFacing(world);
    if (world) {
      endPan();
      capturedCommit.current = stage.current?.getAttribute('data-scene-commits') || '';
      layoutScheduler.capture(world);
      motion.current.prepare(world);
    }
  };
  const beforeSceneChange = () => {
    endPan();
    if (capturedCommit.current !== (stage.current?.getAttribute('data-scene-commits') || '')) captureMotion();
    else svg.current?.dispatchEvent(new Event('qinglan-canvas-source-needed'));
  };
  const [canvasSearch, setCanvasSearch] = useState('');
  const [searchHits, setSearchHits] = useState<
    {label: string; ring: string; reason: string; rank: number; x: number; y: number; width: number; height: number}[]
  >([]);
  const [searchIndex, setSearchIndex] = useState(0);
  const locateSearch = (hits: typeof searchHits, n: number) => {
    if (!hits.length || !stage.current) return;
    const i = ((n % hits.length) + hits.length) % hits.length;
    setSearchIndex(i);
    const h = hits[i];
    let rect = stage.current.getBoundingClientRect();
    if (Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0) < Math.min(rect.height, innerHeight) * 0.92) {
      stage.current.scrollIntoView({block: 'center', behavior: 'instant'});
      rect = stage.current.getBoundingClientRect();
    }
    const visibleCenterY = (Math.max(rect.top, 0) + Math.min(rect.bottom, innerHeight)) / 2 - rect.top;
    setView((v) => {
      const scale = Math.max(1.25, v.scale);
      return {
        scale,
        x: stage.current!.clientWidth / 2 - (h.x + h.width / 2) * scale,
        y: visibleCenterY - (h.y + h.height / 2) * scale
      };
    });
  };
  const [fixedLayoutCache] = useState(() => new CanvasLayoutCache());
  useLayoutEffect(() => {
    const world = svg.current?.querySelector<SVGGElement>('[data-world]');
    if (!world || layoutScheduler.readyKey === layoutRenderKey) return;
    const started = performance.now(),
      changeKey = layoutChartKey + '|' + activeGeneral + '|' + lifeStem,
      defer = preparedChange.current !== changeKey && moving === null;
    motion.current.prepare(world);
    const skip = new Set<string>();
    const nodes = new Map([...world.querySelectorAll<SVGGElement>('[data-ring-index]')].map((el) => [el.dataset.ringId!, el]));
    const squareWidths = design.shape === 'square' ? displayRings.map((r) => r.width) : null;
    const anchor =
      displayRings.find((v) => v.binding === 'star') ||
      displayRings.find((v) => v.binding === 'heaven' || v.binding === 'door' || v.binding === 'deity');
    const cacheEntries: {id: string; key: string; el: Element}[] = [];
    displayRings.forEach((r, i) => {
      const el = nodes.get(r.id);
      if (!el) return;
      const key = JSON.stringify([
        r,
        bounds[i],
        design.shape,
        design.centerRadius,
        design.ringWidth,
        squareWidths,
        typeSettings,
        emojiEnabled,
        showZodiac,
        showStemTitles,
        showStemAddition,
        palette,
        r.id === anchor?.id ? layoutChartKey : null
      ]);
      if (fixedLayoutCache.unchanged(r.id, key, el)) skip.add(r.id);
      cacheEntries.push({id: r.id, key, el});
    });
    const decorate = () => decorateCanvasEmoji(world, emojiEnabled, skip);
    let preparedGraphics: CanvasLayoutGraphics | undefined;
    const labelBatches = new Map<string, ReturnType<typeof prepareCanvasLabelLayout>>();
    const sceneDesign = {...design, rings: displayRings};
    const fit = (ignored: Set<string>) => {
      const graphics = (preparedGraphics ??= collectCanvasLayoutGraphics(world));
      if (design.shape === 'square') layoutSquareLabels(world, sceneDesign, typeSettings, ignored, graphics);
      else enlargeCanvasLabels(world, sceneDesign, bounds, typeSettings, ignored, graphics);
    };
    const changedRings = displayRings.filter((r) => !skip.has(r.id));
    const tasks =
      design.shape === 'square'
        ? [
            decorate,
            ...changedRings.map(
              (r) => () => fit(new Set(displayRings.filter((other) => other.id !== r.id).map((other) => other.id)))
            )
          ]
        : [
            decorate,
            ...changedRings.map((r) => () => {
              const graphics = (preparedGraphics ??= collectCanvasLayoutGraphics(world));
              labelBatches.set(
                r.id,
                prepareCanvasLabelLayout(
                  world,
                  sceneDesign,
                  bounds,
                  typeSettings,
                  new Set(displayRings.filter((other) => other.id !== r.id).map((other) => other.id)),
                  graphics
                )
              );
            }),
            ...changedRings.map((r) => () => labelBatches.get(r.id)!.fitRing(r.id)),
            () => {
              const corrections = [...labelBatches.values()].map((batch) => batch.readCorrections());
              for (const apply of corrections) apply();
            }
          ];
    layoutScheduler.run(
      layoutRenderKey,
      world,
      tasks,
      () => {
        decorate();
        fit(skip);
      },
      () => {
        preparedChange.current = changeKey;
        rasterizeCanvasEmoji(world, skip);
        fixedLayoutCache.save(cacheEntries);
        world.dataset.layoutSkipped = String(skip.size);
        world.dataset.layoutMs = (performance.now() - started).toFixed(1);
      },
      () => flushSync(() => setLayoutRevision((n) => n + 1)),
      defer
    );
  }, [layoutRenderKey, layoutRevision]);
  useLayoutEffect(() => {
    if (layoutScheduler.readyKey !== layoutRenderKey) return;
    const world = svg.current?.querySelector<SVGGElement>('[data-world]');
    const inverse = world?.getCTM()?.inverse();
    if (!world || !inverse || !drawAdditions) return;
    const boxes: {x: number; y: number; width: number; height: number}[] = [];
    world
      .querySelectorAll<SVGGraphicsElement>(
        'text,[data-jade-door] rect,[data-gui-net] rect,[data-door-control] rect,[data-star-season] rect,[data-hour-marker] rect,[data-six-jia] rect,[data-strike-count] rect,[data-three-deception] rect,[data-stem-addition] rect'
      )
      .forEach((el) => {
        if (el.closest('[data-search-highlights],mask')) return;
        const box = worldBox(el, inverse, 5);
        if (box) boxes.push(box);
      });
    setAdditionObstacles(boxes);
  }, [
    layoutRevision,
    layoutChartKey,
    typeSettings,
    emojiEnabled,
    showZodiac,
    showStemTitles,
    design,
    canvasMode,
    chart.fingerprint,
    showStemAddition,
    readingPlate,
    drawAdditions
  ]);
  const searchPositionKey = useRef('');
  const labels = useRef<{world: SVGGElement; revision: number; texts: ReturnType<typeof readLabels>} | null>(null);
  useLayoutEffect(() => {
    if (layoutScheduler.readyKey !== layoutRenderKey) return;
    const q = canvasSearch.trim();
    const world = svg.current?.querySelector<SVGGElement>('[data-world]');
    if (!q || !world) {
      searchPositionKey.current = '';
      labels.current = null;
      setSearchHits((items) => (items.length ? [] : items));
      setSearchIndex(0);
      return;
    }
    const inverse = world.getCTM()?.inverse();
    if (!inverse) return;
    const hits: typeof searchHits = [];
    if (!labels.current || labels.current.revision !== layoutRevision || labels.current.world !== world) {
      labels.current = {revision: layoutRevision, world, texts: readLabels(world)};
    }
    for (const {el, label, ring, binding, system} of labels.current.texts) {
      const match = matchCanvasText(label, q, {binding, system});
      if (!match) continue;
      const box = worldBox(el, inverse);
      if (box) hits.push({label, ...match, ring, ...box});
    }
    hits.sort((a, b) => a.rank - b.rank);
    setSearchHits(hits);
    const key = q + '|' + layoutRenderKey;
    if (searchPositionKey.current !== key) {
      searchPositionKey.current = key;
      setSearchIndex(0);
      locateSearch(hits, 0);
    } else setSearchIndex((i) => Math.min(i, Math.max(0, hits.length - 1)));
  }, [
    layoutRevision,
    layoutChartKey,
    typeSettings,
    emojiEnabled,
    showZodiac,
    showStemTitles,
    showStemAddition,
    canvasSearch,
    design,
    canvasMode,
    chart.fingerprint,
    readingPlate,
    displayRings
  ]);
  useLayoutEffect(() => {
    const world = svg.current?.querySelector<SVGGElement>('[data-world]');
    if (!world || layoutScheduler.readyKey !== layoutRenderKey) return;
    const size = design.shape === 'square' ? squareMetrics(displayRings).size : 0,
      zones = design.shape === 'square' ? squareZones(displayRings, size) : [];
    motion.current.update(world, {
      screenFacing: phoneReading,
      changeKey: layoutChartKey + '|' + activeGeneral + '|' + lifeStem,
      geometryKey: JSON.stringify([
        design.shape,
        design.centerRadius,
        design.ringWidth,
        design.rings.map((r) => [r.id, r.width]),
        typeSettings,
        palette,
        emojiEnabled,
        showZodiac,
        showStemTitles,
        showStemAddition,
        motionStyle
      ]),
      enabled: gentleMotion && canvasMode !== 'base' && !gestureActive.current,
      round: design.shape !== 'square',
      rings: displayRings.map((r, i) => ({
        ...r,
        track: {
          shape: design.shape,
          inner: bounds[i].inner,
          outer: bounds[i].outer,
          origin:
            design.shape === 'square'
              ? {x: zones[i].x + zones[i].width / 2 - size / 2, y: zones[i].y + zones[i].height * 0.5 - size / 2}
              : undefined
        }
      })),
      style: motionStyle
    });
  }, [
    phoneReading,
    layoutRevision,
    layoutChartKey,
    design,
    displayRings,
    typeSettings,
    palette,
    emojiEnabled,
    showZodiac,
    showStemTitles,
    showStemAddition,
    gentleMotion,
    motionStyle,
    canvasMode,
    chart.fingerprint,
    localFocusDoors
  ]);
  useLayoutEffect(() => {
    if (layoutScheduler.readyKey === layoutRenderKey && readerVisible && svg.current) {
      const world = svg.current.querySelector<SVGGElement>('[data-world]');
      if (world) {
        const annotations = collectPhoneAnnotations(world);
        readerSnapshot.current = {chart, rings: displayRings, base: canvasMode === 'base', annotations};
        setPhoneAnnotations(annotations);
      }
    }
  }, [
    layoutRevision,
    readerVisible,
    displayRings,
    chart.fingerprint,
    layoutChartKey,
    typeSettings,
    emojiEnabled,
    showZodiac,
    showStemTitles,
    showStemAddition,
    palette
  ]);
  const readerReady = layoutScheduler.readyKey === layoutRenderKey;
  const readerContent = readerReady
    ? {chart, rings: displayRings, base: canvasMode === 'base', annotations: phoneAnnotations}
    : readerSnapshot.current;
  return {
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
  };
}
