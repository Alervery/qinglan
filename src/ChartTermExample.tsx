import type {Chart} from './domain';
import {chartTermExamples} from './chartTermExamples';
import type {EncyclopediaSource} from './encyclopedia';

export function ChartTermExample({chart,name,palaceId,mode,sources}:{chart:Chart;name:string;palaceId?:number;mode?:string;sources:EncyclopediaSource[]}){
 const examples=chartTermExamples(chart,name,palaceId);if(!examples.length)return null;
 const quotes=sources.filter(source=>source.quote);
 return <section className="term-chart-example" aria-label="本局实例" data-term-example={name}>
  <h4>{mode==='base'?'本位参考盘实例':mode==='teach'?'教学盘实例':'本局实例'}</h4>
  <p className="term-example-scope">以下用点开词条时这张盘的实际数据说明。</p>
  {examples.map((example,i)=><article key={i} data-example-matched={String(example.matched)}><h5>{example.title}</h5><p>{example.facts}</p><ol>{example.steps.map((step,index)=><li key={index}>{step}</li>)}</ol><p className="term-example-conclusion">{example.conclusion}</p>{example.scope&&<p className="term-example-scope">{example.scope}</p>}</article>)}
  {quotes.length>0&&<details><summary>这次判法的出处与原句</summary>{quotes.map(source=><div key={source.id}><p>{source.author}《{source.title}》 · {source.locator}</p>{source.scope&&<p>{source.scope}</p>}<blockquote>{source.quote}</blockquote></div>)}</details>}
 </section>;
}
