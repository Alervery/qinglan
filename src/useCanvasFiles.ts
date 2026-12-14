import {useCanvasPreferences} from './canvasPreferences';
import {canvasStorageKey} from './canvasInitialDesign';
import {withCanvasTextFacingSource} from './canvasTextFacing';
import {encodeCanvasFile, readCanvasFile} from './canvasFile';
import {squareMetrics} from './SquareCanvas';
import {useCanvasViewport} from './canvasViewport';
import {useRef} from 'react';
import type {Chart} from './domain';
import {layoutBounds, type CanvasDesign, type CanvasRing} from './canvasModel';
import {downloadBlob} from './fileDownload';
function download(content: string, type: string, name: string) {
  return downloadBlob(new Blob([content], {type}), name);
}
interface CanvasFilesInput {
  viewport: ReturnType<typeof useCanvasViewport>;
  design: CanvasDesign;
  chart: Chart;
  displayRings: CanvasRing[];
  change: (next: CanvasDesign) => void;
  onReplay: (chart: Chart) => void;
  setSelected: (key: string) => void;
  setMessage: (text: string) => void;
}
export function useCanvasFiles({
  viewport,
  design,
  chart,
  displayRings,
  change,
  onReplay,
  setSelected,
  setMessage
}: CanvasFilesInput) {
  const {svg} = viewport;
  const storage = useCanvasPreferences();
  const input = useRef<HTMLInputElement>(null);
  const save = () => {
    try {
      storage.setItem(canvasStorageKey, encodeCanvasFile(design, chart));
      setMessage('宫盘已保存到本机，重新打开可继续编辑。');
    } catch {
      setMessage('本机保存失败，请导出宫盘文件。');
    }
  };
  const exportSvg = async () => {
    const source = svg.current;
    if (!source) return;
    try {
      await withCanvasTextFacingSource(source, async () => {
        const copy = source.cloneNode(true) as SVGSVGElement;
        const radius =
          (design.shape === 'square'
            ? squareMetrics(displayRings).extent
            : layoutBounds(design, displayRings).at(-1)?.outer || design.centerRadius) + 42;
        copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        copy.setAttribute('viewBox', `${-radius} ${-radius} ${radius * 2} ${radius * 2}`);
        copy.setAttribute('width', String(radius * 2));
        copy.setAttribute('height', String(radius * 2));
        copy.querySelector('[data-world]')?.removeAttribute('transform');
        const originalTexts = source.querySelectorAll<SVGGraphicsElement>('text,tspan'),
          copyTexts = copy.querySelectorAll<SVGGraphicsElement>('text,tspan');
        copyTexts.forEach((el, i) => (el.style.fill = getComputedStyle(originalTexts[i]).fill));
        copy.querySelectorAll('[data-ui]').forEach((el) => el.remove());
        if (design.shape === 'square')
          copy
            .querySelectorAll(
              '[data-ring-id] path,[data-ring-id] circle,[data-ring-id] polygon,[data-center-shell],[data-ring-boundaries],[data-ring-name="四季"],[data-stem-addition-layer]>g>g:first-child'
            )
            .forEach((el) => el.remove());
        await Promise.all(
          [...copy.querySelectorAll<SVGImageElement>('image[data-palette-texture]')].map(async (image) => {
            const response = await fetch(image.getAttribute('href')!);
            if (!response.ok) throw new Error('纹理素材未加载完成');
            const blob = await response.blob();
            const data = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result as string);
              reader.onerror = () => reject(new Error('纹理读取失败'));
              reader.readAsDataURL(blob);
            });
            image.setAttribute('href', data);
          })
        );
        const timingMetadata = document.createElementNS('http://www.w3.org/2000/svg', 'metadata');
        timingMetadata.setAttribute('data-qinglan-time', 'v1');
        timingMetadata.textContent = JSON.stringify({
          chartId: chart.chartId,
          inputTime: chart.inputTime,
          pillars: chart.pillars,
          timeBasis: chart.timeBasis || {solar: false, legacy: true}
        });
        copy.prepend(timingMetadata);
        if (await download(new XMLSerializer().serializeToString(copy), 'image/svg+xml', '青岚-自定义宫盘.svg'))
          setMessage('已导出SVG，纹理已嵌入文件，可离线查看。');
      });
    } catch {
      setMessage('导出未完成：请待本机纹理加载后重试。');
    }
  };
  const exportDesign = async () => {
    try {
      await download(encodeCanvasFile(design, chart), 'application/json', '青岚-宫盘.json');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '宫盘导出失败');
    }
  };
  const load = async (file?: File) => {
    if (!file) return;
    try {
      const {design: next, chart: replay} = await readCanvasFile(file);
      change(next);
      if (replay) onReplay(replay);
      setSelected('center');
      setMessage('已导入宫盘。');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '无法读取这份宫盘文件');
    } finally {
      if (input.current) input.current.value = '';
    }
  };

  return {save, exportSvg, exportDesign, load, input};
}
