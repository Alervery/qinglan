import {useMemo, useState} from 'react';
import {chartTermExamples} from './chartTermExamples';
import {PatternReadingPanel} from './PatternReadingPanel';
import {LinkedExplanation} from './LinkedExplanation';
import {termFunctionKey} from './knowledgeBase/termNames';
import {previews} from './knowledgeBase/readerIndex';
import {TermTeaching, teachingTerm} from './TermTeaching';
import type {Chart} from './domain';

export interface WordCard {
  name: string;
  brief: string;
  x: number;
  y: number;
  teachingName?: string;
  palaceId?: number;
  exampleChart?: Chart;
  exampleMode?: string;
}

function chartContext(brief: string, detail: string) {
  let text = brief;
  if (!text) return '';
  // Some canvas badges carry more than one dictionary brief. Keep only their chart-specific text.
  for (const item of previews) {
    if (!text) break;
    if (text.includes(item.brief)) text = text.replaceAll(item.brief, '');
  }
  return (detail ? text.replaceAll(detail, '') : text).trim();
}

interface CardProps {
  initial: WordCard;
  chart: Chart;
  mode: string;
  close: () => void;
}
export default function CanvasWordCard({initial, chart, mode, close}: CardProps) {
  const [history, setHistory] = useState<WordCard[]>([]);
  const card = history[history.length - 1] || initial;
  const example = card.exampleChart || chart,
    name = card.teachingName || card.name;
  const term = teachingTerm(name);
  const context = useMemo(() => chartContext(card.brief, term?.detail || ''), [card, term]);
  const open = (link: string) => {
    const next = teachingTerm(link, term?.system);
    setHistory((items) => [...items, {...card, name: next ? termFunctionKey(next) : link, teachingName: undefined, brief: ''}]);
  };
  return (
    <div
      className="canvas-word-card"
      role="dialog"
      aria-label="画布词条释义"
      style={{
        left: Math.max(8, Math.min(card.x, innerWidth - 450)),
        top: Math.max(8, Math.min(card.y, innerHeight * 0.28 - 20))
      }}
    >
      <header className="canvas-word-card-header">
        <b>{card.name}</b>
        <button aria-label="关闭释义" onClick={close}>
          ×
        </button>
      </header>
      <div className="canvas-word-card-body">
        {!!history.length && (
          <button className="definition-back" onClick={() => setHistory((items) => items.slice(0, -1))}>
            ← 上一条
          </button>
        )}
        <TermTeaching
          chart={example}
          chartMode={card.exampleMode || mode}
          palaceId={card.palaceId}
          depth="short"
          term={term}
          name={name}
          onOpen={open}
        />
        {context && !chartTermExamples(example, term?.name || name, card.palaceId).length && (
          <section className="term-chart-context">
            <h4>本局位置与条件</h4>
            <p>
              <LinkedExplanation text={context} onOpen={open} />
            </p>
          </section>
        )}
        <PatternReadingPanel term={term || card.name} />
        <small>按 Esc 关闭</small>
      </div>
    </div>
  );
}

export function UprightWord({
  word,
  chart,
  palaceId,
  onOpen
}: {
  word: string;
  chart: Chart;
  palaceId: number;
  onOpen: (name: string) => void;
}) {
  const term = teachingTerm(word);
  return (
    <>
      <TermTeaching chart={chart} palaceId={palaceId} term={term} name={word} onOpen={onOpen} />
      <PatternReadingPanel term={term || word} />
    </>
  );
}
