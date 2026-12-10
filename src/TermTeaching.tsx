import {terms} from './knowledgeBase/readerDictionary';
import {getEncyclopedia} from './encyclopedia';
import type {Term,Chart} from './domain';
import {ChartTermExample} from './ChartTermExample';
import {getAllKnowledgeForTerm,type KnowledgeEntry} from './coreKnowledge';
import {LinkedExplanation} from './LinkedExplanation';
import './termTeaching.css';

const systems:Record<string,string>={'八神':'八神','四象':'四象','生肖':'十二生肖','月将':'十二月将','十二天将':'十二天将','建除':'十二建除','十二长生':'十二长生','黄黑道十二神':'黄黑道十二神'};
/** Keep explicit ring identity, including when a linked homonym is opened. */
export function teachingTerm(name:string,system='奇门'):Term|undefined {
 const suffix=/^(.*?)〔(.*?)〕$/.exec(name);
 const base=suffix?suffix[1]:name==='八神值符'?'值符':name;
 const resolved=suffix?(systems[suffix[2]]||suffix[2]):name==='八神值符'?'八神':system;
 const exact=terms.find(t=>t.system===resolved&&(t.name===base||t.aliases.includes(base)));
 if(exact)return exact;
 if(suffix)return undefined;
 return terms.find(t=>t.name===base||t.aliases.includes(base));
}
const plainQuote=(text:string)=>text.replace(/^```[^\r\n]*(?:\r?\n|$)/gm,'').trim();
export function KnowledgeSources({entry}:{entry:KnowledgeEntry}){
 return <details className="term-teaching-sources"><summary>出处与原文 · {entry.author}《{entry.sources[0]?.bookTitle||entry.title}》</summary>{entry.sources.map((source,i)=><div className="kl-source" key={i}><strong>《{source.bookTitle}》</strong> {source.author}<p>{source.pdfPage?`PDF ${source.pdfUnit==='spread'?'跨页':'页'} ${source.pdfPage}`:source.sourceImage?`来源图片 ${source.sourceImage}`:'页码未记载'}{source.printedPage?` · 印刷页 ${source.printedPage}`:''}{source.side?` · ${{left:'左页',right:'右页',full:'全页'}[source.side]||source.side}`:''}</p>{source.region&&<p>{source.region}</p>}{source.quote&&<blockquote>{plainQuote(source.quote)}</blockquote>}</div>)}{!entry.sources.some(source=>source.quote)&&entry.originalExcerpt&&!/非逐字|复核摘要|校勘摘要/.test(entry.originalExcerpt)&&<section><h4>条目原文摘录</h4><blockquote>{plainQuote(entry.originalExcerpt)}</blockquote></section>}{entry.webReferences?.map(ref=><p key={ref.url}><a href={ref.url} target="_blank" rel="noreferrer">{ref.title}</a>：{ref.claim}</p>)}</details>;
}
export function TermTeaching({term,name,onOpen,showSources=true,depth='full',chart,palaceId,chartMode}:{term?:Term;name?:string;onOpen?:(name:string)=>void;showSources?:boolean;depth?:'short'|'full';chart?:Chart;palaceId?:number;chartMode?:string}){
 const identity=term||teachingTerm(name||'');
 const article=getEncyclopedia(identity||name||'');
 const linked=(text:string)=>onOpen?<LinkedExplanation text={text} onOpen={onOpen}/>:text;
 if(!article)return null;
 const sections=<>{article.sections.filter(section=>!(section.key==='meaning'&&section.text?.trim()===article.brief.trim())).map(section=><section key={section.key}><h4>{section.title}</h4>{section.text&&<p>{linked(section.key==='meaning'&&section.text.startsWith(article.brief)?section.text.slice(article.brief.length).trimStart():section.text)}</p>}{section.items?.length?<ul>{section.items.map((text,i)=><li key={i}>{linked(text)}</li>)}</ul>:null}</section>)}</>;
 return <div className="term-teaching" data-encyclopedia-id={article.termId} data-reading-depth={depth}>{identity&&<small>{identity.system} · {identity.category}</small>}<p className="term-encyclopedia-brief">{linked(article.brief)}</p>{chart&&<ChartTermExample chart={chart} name={identity?.name||name||article.name} palaceId={palaceId} mode={chartMode} sources={article.sources}/>}{depth==='short'?<details className="term-encyclopedia-full"><summary>读完整百科</summary>{sections}</details>:sections}{showSources&&identity&&<details className="term-teaching-sources"><summary>百科依据与作者原文</summary>{article.sources.map(source=><div className="term-encyclopedia-source" key={source.id}><p><strong>{source.title}</strong>{source.author&&<span> · {source.author}</span>}{source.locator&&<span> · {source.locator}</span>}</p>{source.scope&&<p>{source.scope}</p>}{source.quote&&<blockquote>{plainQuote(source.quote)}</blockquote>}{/^https?:/.test(source.url||source.path||'')&&<a href={source.url||source.path} target="_blank" rel="noreferrer">查看出处</a>}</div>)}{getAllKnowledgeForTerm(identity).filter(entry=>entry.sources.length||entry.originalExcerpt).map(entry=><KnowledgeSources key={entry.id} entry={entry}/>)}</details>}</div>;
}
