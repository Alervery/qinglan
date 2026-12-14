import {useCompassBearing} from './useCompassBearing';
import {useCanvasViewport} from './canvasViewport';
import {useCallback, useEffect, useRef, useState} from 'react';
import {moveRing, radialDistance, layoutBounds, zoomAt, type CanvasDesign} from './canvasModel';
import {type WordHit} from './canvasWordHit';

export function useCanvasBearing(phoneReading: boolean) {
  const [compassTracking, setCompassTracking] = useState(false);
  const bearingFrame = useRef<HTMLDivElement>(null),
    gestureActive = useRef(false),
    lastBearing = useRef<number | null>(null),
    lastGestureWasDrag = useRef(false);
  const followBearing = useCompassBearing(bearingFrame, gestureActive, phoneReading),
    tracking = useRef(false);
  const updateHeading = useCallback(
    (value: number | null) => {
      lastBearing.current = value;
      const active = value !== null;
      if (tracking.current !== active) {
        tracking.current = active;
        setCompassTracking(active);
      }
      followBearing(value);
    },
    [followBearing]
  );

  return {compassTracking, bearingFrame, gestureActive, lastBearing, lastGestureWasDrag, followBearing, updateHeading};
}
interface GestureInputs {
  viewport: ReturnType<typeof useCanvasViewport>;
  bearing: ReturnType<typeof useCanvasBearing>;
  design: CanvasDesign;
  bounds: ReturnType<typeof layoutBounds>;
  phoneReading: boolean;
  tool: 'select' | 'pan';
  target: number | null;
  showWord: (event: WordHit) => void;
  change: (next: CanvasDesign) => void;
  setSelected: (id: string) => void;
  setMoving: (index: number | null) => void;
  setTarget: (index: number | null) => void;
  setMessage: (text: string) => void;
}
export function useCanvasGestures({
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
}: GestureInputs) {
  const {stage, setView, viewRef, endPan, beginPan, inputMatrix, svg} = viewport;
  const {lastGestureWasDrag, gestureActive, lastBearing, followBearing, updateHeading} = bearing;
  const drag = useRef<{
    kind: 'pan' | 'ring';
    startX: number;
    startY: number;
    x: number;
    y: number;
    ring: number;
    changed: boolean;
    origin: Element;
  } | null>(null);
  const suppressClick = useRef(0);
  const listDrag = useRef<string | null>(null);
  const points = useRef(new Map<number, {x: number; y: number}>());
  const pinch = useRef<{distance: number; view: typeof viewRef.current; middle: {x: number; y: number}} | null>(null);
  useEffect(() => {
    const cancel = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      endPan();
      gestureActive.current = false;
      updateHeading(lastBearing.current);
      pinch.current = null;
      drag.current = null;
      listDrag.current = null;
      points.current.clear();
      setMoving(null);
      setTarget(null);
    };
    window.addEventListener('keydown', cancel);
    return () => window.removeEventListener('keydown', cancel);
  }, [updateHeading]);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      if ((e.target as Element).closest('[data-canvas-control],[data-square-focus]')) return;
      e.preventDefault();
      setView((v) => zoomAt(v, viewportPoint(e.clientX, e.clientY), v.scale * Math.exp(-e.deltaY * 0.0015)));
    };
    el.addEventListener('wheel', wheel, {passive: false});
    return () => el.removeEventListener('wheel', wheel);
  }, []);
  const viewportPoint = (clientX: number, clientY: number) => {
    const inverse = inputMatrix.current || svg.current?.getScreenCTM()?.inverse();
    return inverse ? new DOMPoint(clientX, clientY).matrixTransform(inverse) : {x: clientX, y: clientY};
  };
  const localPoint = (clientX: number, clientY: number) => {
    const inverse = svg.current?.querySelector<SVGGElement>('[data-world]')?.getScreenCTM()?.inverse();
    return inverse ? new DOMPoint(clientX, clientY).matrixTransform(inverse) : {x: 0, y: 0};
  };
  const down = (e: React.PointerEvent, ring?: number, origin: Element = e.target as Element) => {
    const view = viewRef.current;
    if (e.button !== 0 && e.button !== 1) return;
    lastGestureWasDrag.current = false;
    const uiButton = origin.closest('[data-app-palace]');
    if (!uiButton) e.preventDefault();
    points.current.set(e.pointerId, viewportPoint(e.clientX, e.clientY));
    if (!uiButton) stage.current!.setPointerCapture(e.pointerId);
    if (points.current.size === 2) {
      endPan();
      lastGestureWasDrag.current = true;
      const [a, c] = [...points.current.values()];
      pinch.current = {distance: Math.hypot(a.x - c.x, a.y - c.y), view, middle: {x: (a.x + c.x) / 2, y: (a.y + c.y) / 2}};
      drag.current = null;
      setMoving(null);
      setTarget(null);
      return;
    }
    gestureActive.current = true;
    followBearing(lastBearing.current);
    const pan = phoneReading || tool === 'pan' || ring === undefined || e.button === 1 || e.altKey;
    if (pan && !phoneReading) beginPan();
    if (!pan) {
      setSelected(design.rings[ring!].id);
      setMoving(ring!);
    }
    drag.current = {
      kind: pan ? 'pan' : 'ring',
      startX: e.clientX,
      startY: e.clientY,
      x: view.x,
      y: view.y,
      ring: ring ?? -1,
      changed: false,
      origin
    };
  };
  const move = (e: React.PointerEvent) => {
    if (!points.current.has(e.pointerId)) return;
    points.current.set(e.pointerId, viewportPoint(e.clientX, e.clientY));
    if (points.current.size === 2 && pinch.current) {
      const [a, c] = [...points.current.values()];
      const pin = pinch.current;
      const mid = {x: (a.x + c.x) / 2, y: (a.y + c.y) / 2};
      const z = zoomAt(pin.view, pin.middle, (pin.view.scale * Math.hypot(a.x - c.x, a.y - c.y)) / Math.max(1, pin.distance));
      setView({...z, x: z.x + mid.x - pin.middle.x, y: z.y + mid.y - pin.middle.y});
      return;
    }
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.startX,
      dy = e.clientY - d.startY;
    if (Math.hypot(dx, dy) > 5) {
      if (!d.changed && d.kind === 'pan' && phoneReading) beginPan();
      d.changed = true;
      lastGestureWasDrag.current = true;
      if (!stage.current!.hasPointerCapture(e.pointerId)) stage.current!.setPointerCapture(e.pointerId);
    }
    if (d.kind === 'pan' && d.changed) {
      const inverse = inputMatrix.current || svg.current?.getScreenCTM()?.inverse();
      setView((v) => ({
        ...v,
        x: d.x + (inverse ? inverse.a * dx + inverse.c * dy : dx),
        y: d.y + (inverse ? inverse.b * dx + inverse.d * dy : dy)
      }));
    } else if (d.changed) {
      const p = localPoint(e.clientX, e.clientY);
      const slot = Math.max(
        0,
        Math.min(
          design.rings.length,
          (() => {
            const radius = radialDistance(p.x, p.y, design.shape);
            const at = bounds.findIndex((x) => radius < (x.inner + x.outer) / 2);
            return at < 0 ? design.rings.length : at;
          })()
        )
      );
      setTarget(Math.min(design.rings.length - 1, Math.max(0, slot > d.ring ? slot - 1 : slot)));
    }
  };
  const release = (e: React.PointerEvent, cancelled = false) => {
    points.current.delete(e.pointerId);
    if (points.current.size === 0) {
      endPan();
      gestureActive.current = false;
      updateHeading(lastBearing.current);
    }
    if (stage.current?.hasPointerCapture(e.pointerId)) stage.current.releasePointerCapture(e.pointerId);
    const d = drag.current;
    if (pinch.current) suppressClick.current = performance.now() + 400;
    if (d) {
      suppressClick.current = performance.now() + 400;
      if (!cancelled && !d.changed) {
        const cell = d.origin.closest('[data-canvas-cell]');
        if (cell && !phoneReading) setSelected(cell.getAttribute('data-cell-ring') || 'center');
        if (phoneReading) {
          if (d.origin.closest('[data-term-name],text,[data-canvas-event],[data-label-primary]'))
            showWord({target: d.origin, clientX: e.clientX, clientY: e.clientY});
        } else showWord({target: d.origin, clientX: e.clientX, clientY: e.clientY});
      }
    }
    if (!cancelled && d?.kind === 'ring' && d.changed && target !== null && target !== d.ring) {
      change(moveRing(design, d.ring, target));
      setMessage(`第${d.ring + 1}圈已插入第${target + 1}圈位置，其余圈依次让位`);
    }
    drag.current = null;
    pinch.current = null;
    setMoving(null);
    setTarget(null);
  };

  return {down, move, release, listDrag, suppressClick};
}
