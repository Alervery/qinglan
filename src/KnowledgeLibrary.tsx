import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowUpRight,BookOpen,ChevronRight,Search,X} from 'lucide-react';
import {TermTeaching,teachingTerm,KnowledgeSources} from './TermTeaching';
import type {Term} from './domain';
import {libraryBooks as knowledgeBooks,libraryEntries as knowledgeEntries,getAllKnowledgeForTerm as getKnowledgeForTerm,knowledgeEntrySearchRank,type KnowledgeEntry} from './coreKnowledge';
import {rankSearchResults} from './searchMatching';
import './knowledgeLibrary.css';
import {PatternReadingPanel} from './PatternReadingPanel';

type EvidenceFilter='all'|'verified'|'conflict'|'pending';
function evidenceGroup(entry:KnowledgeEntry):Exclude<EvidenceFilter,'all'>{
 if(/conflict|variant/.test(entry.status)||/冲突|异说/.test(entry.statusLabel))return 'conflict';
 if(entry.status==='verified_original'||entry.status==='original_verified')return 'verified';
 return 'pending';
}
function EvidenceList({title,items}:{title:string;items:string[]}){
 return items.length?<section className="kl-detail-section"><h4>{title}</h4><ul>{items.map((text,i)=><li key={i}>{text}</li>)}</ul></section>:null;
}
function NoteBody({text}:{text:string}){
 const blocks=text.split(/(```[^\n]*\n[\s\S]*?```)/g).filter(Boolean);
 return <div className="kl-note-body">{blocks.map((block,i)=>block.startsWith('```')?<pre key={i}><code>{block.replace(/^```[^\n]*\n/,'').replace(/```$/,'')}</code></pre>:<div className="kl-note-prose" key={i}>{block}</div>)}</div>;
}
function KnowledgeEntryDetail({entry,onOpenDictionary,compact=false}:{entry:KnowledgeEntry;onOpenDictionary?:(name:string,system?:string)=>void;compact?:boolean}){
 const guide=teachingTerm(entry.title.replace(/（[^）]*）|\([^)]*\)/g,''))||teachingTerm(entry.title);
 return <div className={`kl-entry-detail ${compact?'kl-compact':''}`}>
  {!compact&&<><div className="kl-detail-kicker"><span>{entry.kind==='note'?'学习笔记':entry.kind==='concept'?'概念释义':'解读规则'}</span></div><h3>{entry.title}</h3><div className="kl-detail-meta"><span>{entry.author} · {entry.school}</span></div></>}
  {!compact&&guide&&<TermTeaching term={guide} showSources={false}/>}
  <details className="kl-author-methods"><summary>来源与说明 · {entry.author}</summary>
  <p className="kl-summary">{entry.summary||'本条释义仍待补充。'}</p>
  {entry.body&&<section className="kl-detail-section"><h4>笔记全文 · 简体转写</h4><NoteBody text={entry.body}/>{entry.originalExcerptRaw!==entry.body&&<details className="kl-excerpt"><summary>查看原始转写字形</summary><pre className="kl-note-raw">{entry.originalExcerptRaw}</pre></details>}</section>}
  {entry.role&&entry.role!==entry.summary&&<section className="kl-detail-section"><h4>作者说明</h4><p>{entry.role}</p></section>}
  {entry.originalUse&&<section className="kl-detail-section"><h4>说明用途</h4><p>{entry.originalUse}</p></section>}
  {entry.howToUse&&<section className="kl-detail-section"><h4>使用说明</h4><p>{entry.howToUse}</p></section>}
  <EvidenceList title="注意 · 成立前提" items={entry.preconditions}/>
  <EvidenceList title={entry.kind==='note'?'转写与核对缺口':'例外与反证'} items={entry.exceptions}/>
  <EvidenceList title="容易混淆" items={entry.confusions}/>
  {entry.example&&<section className="kl-example"><h4>{entry.example.label||'例子 · 教学示例'}</h4><p>{entry.example.text}</p></section>}
  <EvidenceList title="适用口径" items={entry.scope}/>
  <KnowledgeSources entry={entry}/>
  </details>
  {onOpenDictionary&&(entry.kind!=='note'||Boolean(entry.relatedTerms?.length))&&<button className="kl-text-action" onClick={()=>onOpenDictionary(entry.kind==='note'?entry.relatedTerms![0]:entry.title,'奇门')}>在知识词典中查看 <ArrowUpRight size={14}/></button>}
 </div>;
}

export function KnowledgeLibrary({initialEntryId,onOpenDictionary,onEntryChange}:{initialEntryId?:string;onOpenDictionary?:(name:string,system?:string)=>void;onEntryChange?:(id:string)=>void}){
 const [query,setQuery]=useState('');
 const [book,setBook]=useState('all');
 const [kind,setKind]=useState('all');
 const [status,setStatus]=useState<EvidenceFilter>('all');
 const [selectedId,setSelectedId]=useState(initialEntryId||knowledgeEntries[0]?.id||'');
 const reader=useRef<HTMLDivElement>(null);
 const shouldFocus=useRef(false);
 const results=useMemo(()=>rankSearchResults(knowledgeEntries,entry=>(book==='all'||entry.bookId===book)&&(kind==='all'||entry.kind===kind)&&(status==='all'||evidenceGroup(entry)===status)?knowledgeEntrySearchRank(entry,query):null),[query,book,kind,status]);
 const selected=results.find(entry=>entry.id===selectedId)||results[0];
 useEffect(()=>{if(initialEntryId&&initialEntryId!==selectedId&&knowledgeEntries.some(entry=>entry.id===initialEntryId)){setSelectedId(initialEntryId);setQuery('');setBook('all');setKind('all');setStatus('all');}},[initialEntryId]);
 useEffect(()=>{if(shouldFocus.current){reader.current?.focus({preventScroll:true});reader.current?.scrollIntoView({block:'start',behavior:'instant'});shouldFocus.current=false;}},[selectedId]);
 const reset=()=>{setQuery('');setBook('all');setKind('all');setStatus('all');};
 const isFiltered=Boolean(query||book!=='all'||kind!=='all'||status!=='all');
 const choose=(id:string)=>{onEntryChange?.(id);if(id===selectedId){reader.current?.focus({preventScroll:true});reader.current?.scrollIntoView({block:'start',behavior:'instant'});}else{shouldFocus.current=true;setSelectedId(id);}};
 return <section className="content-panel knowledge-library" aria-labelledby="kl-heading">
  <header className="kl-heading"><div><div className="kl-overline"><BookOpen size={15}/> 青岚书房</div><h2 id="kl-heading">奇门知识库 <span>{knowledgeEntries.length} 条概念、规则与笔记</span></h2><p>公开版提供项目自写演示与名词身份，不含完整书籍、私人校注或扫描页。</p></div><span className="kl-reading-mark">有据可查，留疑可辨。</span></header>
  <div className="kl-book-shelf" aria-label="按资料筛选"><button aria-pressed={book==='all'} onClick={()=>setBook('all')} className={book==='all'?'is-active':''}><BookOpen size={17}/><span><strong>全部资料</strong><small>项目自写演示资料</small></span><span className="kl-book-count">{knowledgeEntries.length}</span></button>{knowledgeBooks.map(item=><button key={item.id} aria-pressed={book===item.id} onClick={()=>setBook(item.id)} className={book===item.id?'is-active':''}><span className="kl-book-spine">{item.id}</span><span><strong>{item.title}</strong><small>{item.author}</small></span><span className="kl-book-count">{knowledgeEntries.filter(entry=>entry.bookId===item.id).length}</span></button>)}</div>
  <div className="kl-tools"><label className="kl-search"><Search size={18}/><input type="search" aria-label="搜索知识库" placeholder="搜索名词、条件、作者或页码" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button aria-label="清除知识库搜索" onClick={()=>setQuery('')}><X size={15}/></button>}</label></div>
  <div className="kl-results-bar"><div className="kl-kind-filter" aria-label="条目类型">{[{value:'all',label:'全部'},{value:'concept',label:'概念'},{value:'rule',label:'规则'},{value:'note',label:'笔记'}].map(item=><button key={item.value} aria-pressed={kind===item.value} className={kind===item.value?'is-active':''} onClick={()=>setKind(item.value)}>{item.label}</button>)}</div><span aria-live="polite">找到 {results.length} 条{isFiltered&&<button className="kl-reset" onClick={reset}>重置筛选</button>}</span></div>
  {results.length===0?<div className="kl-empty"><Search size={26}/><h3>暂未找到对应条目</h3><p>可以试试简称、作者，或取消书籍与状态筛选。</p><button onClick={reset}>显示全部条目</button></div>:<div className="kl-workspace"><div className="kl-entry-list" aria-label="知识库搜索结果">{results.map(entry=><button key={entry.id} className={`kl-entry-card ${entry.id===selected?.id?'is-selected':''}`} aria-current={entry.id===selected?.id?'true':undefined} onClick={()=>choose(entry.id)}><div className="kl-card-top"><span>{entry.kind==='note'?'笔记':entry.kind==='concept'?'概念':'规则'} · {entry.author}</span></div><h3>{entry.title}<ChevronRight size={15}/></h3><p>{entry.summary||entry.role||'释义待补充。'}</p></button>)}</div><div className="kl-reader" ref={reader} tabIndex={-1} aria-label={selected?`${selected.title}，${selected.author}，条目详情`:'知识库条目详情'}>{selected?<KnowledgeEntryDetail entry={selected} onOpenDictionary={onOpenDictionary}/>:<div className="kl-empty"><BookOpen size={26}/><p>选择一条概念或规则开始阅读。</p></div>}</div></div>}
 </section>;
}

export function KnowledgeTermPanel({term,onOpenLibrary}:{term:Term;onOpenLibrary?:(id:string)=>void}){
 const entries=getKnowledgeForTerm(term);
 if(!entries.length)return <PatternReadingPanel term={term} onOpenLibrary={onOpenLibrary}/>;
 const authors=new Set(entries.map(entry=>entry.author));
 return <section className="kl-term-panel" aria-label="知识资料补充"><PatternReadingPanel term={term} onOpenLibrary={onOpenLibrary}/><header><BookOpen size={16}/><h3>知识资料补充</h3><span>{entries.length} 条资料</span></header><p className="kl-panel-intro">{authors.size>1?'以下按来源分支阅读，笔记与书证分别保留。':'以下为对应来源的解释与笔记。'}</p><div className="kl-term-branches">{entries.map(entry=><details key={entry.id} className="kl-term-branch"><summary><span className="kl-branch-title"><strong>{entry.title}</strong><small>{entry.author} · {entry.kind==='note'?'笔记':entry.kind==='concept'?'概念':'规则'} · {entry.school}</small></span><ChevronRight className="kl-branch-chevron" size={15}/></summary><KnowledgeEntryDetail entry={entry} compact/>{onOpenLibrary&&<button className="kl-text-action kl-branch-link" onClick={()=>onOpenLibrary(entry.id)}>打开知识库完整条目 <ArrowUpRight size={14}/></button>}</details>)}</div></section>;
}
