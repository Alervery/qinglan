import {useId,useState} from 'react';
import type {ReadingSource,ReadingClaim,ReadingQuote} from './patternReadings';
import './patternReadings.css';

type EvidenceSource=ReadingSource;
type Citation={source:EvidenceSource;quote?:ReadingQuote;number:number};

function quoteLocation(quote:ReadingQuote,source:EvidenceSource){
 const pages=[quote.pdfPage!==undefined?`PDF第${quote.pdfPage}页`:'',quote.printedPage!==undefined?`书内第${quote.printedPage}页`:''].filter(Boolean).join(' · ');
 return [quote.location,pages].filter(Boolean).join(' · ')||source.location;
}

/** Claims cite exact quote IDs. Legacy source IDs remain source-level references. */
export function CitedText({text='',claims,sources,onOpenLibrary}:{text?:string;claims?:ReadingClaim[];sources:EvidenceSource[];onOpenLibrary?:(id:string)=>void}){
 const [active,setActive]=useState<string|null>(null),scope=useId();
 const byId=new Map<string,Citation>();
 let number=0;
 for(const source of sources){
  if(!source)continue;
  byId.set(source.id,{source,number:++number});
  for(const quote of source.quotes??[])byId.set(quote.id,{source,quote,number:++number});
 }
 const current=active?byId.get(active):undefined;
 const citation=(id:string,key:string|number)=>{
  const ref=byId.get(id);
  if(!ref)return <span className="reading-missing" key={key}>（这处引用尚未补齐）</span>;
  const location=ref.quote?quoteLocation(ref.quote,ref.source):ref.source.location;
  return <sup className="reading-citation" key={key}><button type="button" aria-label={`查看引文${ref.number}：${ref.source.author}《${ref.source.title}》 ${location}`} aria-expanded={active===id} aria-controls={scope} title={`${ref.source.author}《${ref.source.title}》 · ${location}`} onClick={()=>setActive(active===id?null:id)}>[{ref.number}]</button></sup>;
 };
 const renderText=(value:string)=>value.split(/(〔[^〕]+〕)/g).map((part,i)=>{
  const match=/^〔([^〕]+)〕$/.exec(part);
  return match?citation(match[1],i):<span key={i}>{part}</span>;
 });
 const source=current?.source;
 const quotes=current?.quote?[current.quote]:source?.quotes??[];
 // Older catalogues explicitly labelled some excerpts as summaries, not original text.
 const summaryExcerpt=source?.excerpt&&/非逐字|摘要|释义/.test(source.excerptLabel??'')?source.excerpt:'';
 const legacyQuote=source?.kind==='book'&&!summaryExcerpt?source.excerpt:'';
 const summary=source?.summary||summaryExcerpt;
 return <><span className="cited-text">{claims?.length?claims.map(claim=><span className="reading-claim" data-claim-kind={claim.kind} key={claim.id}>
  {claim.kind!=='original'&&<span className="reading-claim-kind">{claim.kind==='teaching'?'教学说明':'本应用规则'}</span>}
  {claim.text}{[...new Set(claim.quoteIds)].map(id=>citation(id,id))}
  {claim.kind==='original'&&!claim.quoteIds.length&&<span className="reading-missing">（这句解释尚未补入原句）</span>}
 </span>):renderText(text)}</span>{source&&current&&<span id={scope} className="reading-source" role="note" aria-label={`引文${current.number}详情`}>
  <button type="button" className="reading-source-close" aria-label="收起引文" onClick={()=>setActive(null)}>×</button>
  <b>[{current.number}] {source.author}《{source.title}》</b>
  {quotes.length?quotes.map(quote=><span className="reading-quote" key={quote.id}>
   <small>{quoteLocation(quote,source)}</small>
   {quote.textRaw?<span className="reading-source-excerpt">{quote.textRaw}</span>:<span className="reading-missing">这处引用尚未补入原句。</span>}
  </span>):<><small>{source.location}</small>{legacyQuote?<span className="reading-source-excerpt">{legacyQuote}</span>:source.kind==='book'&&<span className="reading-missing">这条解释尚未补入原句。</span>}</>}
  {summary&&<span className="reading-source-prose"><b>释义摘要</b>（非逐字原文）<br/>{summary}</span>}
  {source.kind!=='book'&&(source.reading||source.excerpt)&&<span className="reading-source-prose"><b>{source.kind==='notes'?'教学笔记':'参考说明'}</b><br/>{source.reading||source.excerpt}</span>}
  {source.url&&<a href={source.url} target="_blank" rel="noreferrer">查看参考资料 ↗</a>}
  {source.entryId&&onOpenLibrary&&<button type="button" onClick={()=>onOpenLibrary(source.entryId!)}>打开笔记完整条目</button>}
 </span>}</>;
}
