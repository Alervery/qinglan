import {teachingTerm} from './knowledgeBase/readerDictionary';
export {teachingTerm};
import {getEncyclopedia} from './encyclopedia';
import type {Term,Chart} from './domain';
import {ChartTermExample} from './ChartTermExample';
import {lazy,Suspense,useState} from 'react';
import type {KnowledgeEntry} from './coreKnowledge';
const ReaderSources=lazy(()=>import('./ReaderSources'));
import {LinkedExplanation} from './LinkedExplanation';
import './termTeaching.css';

const plainQuote=(text:string)=>text.replace(/^```[^\r\n]*(?:\r?\n|$)/gm,'').trim();
export function KnowledgeSources({entry}:{entry:KnowledgeEntry}){
 return <details className="term-teaching-sources"><summary>出处与原文 · {entry.author}《{entry.sources[0]?.bookTitle||entry.title}》</summary>{entry.sources.map((source,i)=><div className="kl-source" key={i}><strong>《{source.bookTitle}》</strong> {source.author}<p>{source.pdfPage?`PDF ${source.pdfUnit==='spread'?'跨页':'页'} ${source.pdfPage}`:source.sourceImage?`来源图片 ${source.sourceImage}`:'页码未记载'}{source.printedPage?` · 印刷页 ${source.printedPage}`:''}{source.side?` · ${{left:'左页',right:'右页',full:'全页'}[source.side]||source.side}`:''}</p>{source.region&&<p>{source.region}</p>}{source.quote&&<blockquote>{plainQuote(source.quote)}</blockquote>}</div>)}{!entry.sources.some(source=>source.quote)&&entry.originalExcerpt&&!/非逐字|复核摘要|校勘摘要/.test(entry.originalExcerpt)&&<section><h4>条目原文摘录</h4><blockquote>{plainQuote(entry.originalExcerpt)}</blockquote></section>}{entry.webReferences?.map(ref=><p key={ref.url}><a href={ref.url} target="_blank" rel="noreferrer">{ref.title}</a>：{ref.claim}</p>)}</details>;
}
export function TermTeaching({term,name,onOpen,showSources=true,depth='full',chart,palaceId,chartMode}:{term?:Term;name?:string;onOpen?:(name:string)=>void;showSources?:boolean;depth?:'short'|'full';chart?:Chart;palaceId?:number;chartMode?:string}){
 const [opened,setOpened]=useState(false);
 const identity=term||teachingTerm(name||'');
 const article=getEncyclopedia(identity||name||'');
 const linked=(text:string)=>onOpen?<LinkedExplanation text={text} onOpen={onOpen}/>:text;
 if(!article)return null;
 const sections=<>{article.sections.filter(section=>!(section.key==='meaning'&&section.text?.trim()===article.brief.trim())).map(section=><section key={section.key}><h4>{section.title}</h4>{section.text&&<p>{linked(section.key==='meaning'&&section.text.startsWith(article.brief)?section.text.slice(article.brief.length).trimStart():section.text)}</p>}{section.items?.length?<ul>{section.items.map((text,i)=><li key={i}>{linked(text)}</li>)}</ul>:null}</section>)}</>;
 return <div className="term-teaching" data-encyclopedia-id={article.termId} data-reading-depth={depth}>{identity&&<small>{identity.system} · {identity.category}</small>}<p className="term-encyclopedia-brief">{linked(article.brief)}</p>{chart&&<ChartTermExample chart={chart} name={identity?.name||name||article.name} palaceId={palaceId} mode={chartMode} sources={article.sources}/>}{depth==='short'?<details className="term-encyclopedia-full"><summary>读完整百科</summary>{sections}</details>:sections}{showSources&&identity&&<details className="term-teaching-sources" onToggle={e=>{if(e.currentTarget.open)setOpened(true);}}><summary>百科依据与作者原文</summary>{article.sources.map(source=><div className="term-encyclopedia-source" key={source.id}><p><strong>{source.title}</strong>{source.author&&<span> · {source.author}</span>}{source.locator&&<span> · {source.locator}</span>}</p>{source.scope&&<p>{source.scope}</p>}{source.quote&&<blockquote>{plainQuote(source.quote)}</blockquote>}{/^https?:/.test(source.url||source.path||'')&&<a href={source.url||source.path} target="_blank" rel="noreferrer">查看出处</a>}</div>)}{opened&&<Suspense fallback="正在读取出处…"><ReaderSources term={identity}/></Suspense>}</details>}</div>;
}
