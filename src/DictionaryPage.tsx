import {memo,useCallback,useDeferredValue,useEffect,useMemo,useState} from 'react';
import {BookOpen,ArrowUpRight,Search} from 'lucide-react';
import {termMatcher,rankSearchResults} from './searchMatching';
import {previews,type TermPreview} from './knowledgeBase/readerIndex';

type ListProps={onSelect:(term:TermPreview)=>void;clear:()=>void};
const loadSearch=()=>import('./dictionarySearch');
type Index=Awaited<ReturnType<typeof loadSearch>>;

const Results=memo(function Results({items,onSelect,clear}:ListProps & {items:TermPreview[]}){
 return <>
  <p className="dictionary-result-count" aria-live="polite">{items.length} 个匹配词条</p>
  <div className="dictionary-grid">{items.map(term=>
   <button key={term.id} onClick={()=>onSelect(term)}>
    <strong>{term.name}</strong><span>{term.system} · {term.category}</span><p>{term.brief}</p>
    <div className="dictionary-badges">
     <small>名词百科</small>
     {term.entries.length>0&&<small className="dictionary-source-badge">资料补充 {term.entries.length} 条</small>}
    </div>
   </button>)}
  </div>
  {items.length===0&&<div className="dictionary-empty">
   <p>没有找到对应词条，试试别名、作者或更短的关键词。</p><button onClick={clear}>清空搜索</button>
  </div>}
 </>;
});

interface DictionaryProps{
 query:string;
 setQuery:(query:string)=>void;
 openKnowledge:()=>void;
 onSelect:(term:TermPreview)=>void;
}

export default function DictionaryPage({query,setQuery,openKnowledge,onSelect}:DictionaryProps){
 const search=useDeferredValue(query);
 const clear=useCallback(()=>setQuery(''),[setQuery]);
 const [index,setIndex]=useState<Index|'failed'>();
 const hasQuery=!!search.trim();
 const loading=hasQuery&&!index;
 useEffect(()=>{
  if(!loading)return;
  let active=true;
  loadSearch().then(module=>{if(active)setIndex(module);},()=>{if(active)setIndex('failed');});
  return ()=>{active=false;};
 },[loading]);

 // Keep the same list mounted. Match names while the full text loads.
 const items=useMemo(()=>{
  if(!hasQuery)return previews;
  return index&&index!=='failed'?index.searchDictionary(search):rankSearchResults(previews,termMatcher(search));
 },[hasQuery,index,search]);
 return <section className="content-panel">
  <h2>知识词典 <span>{previews.length} 个独立词条</span></h2>
  <p>不同体系的同名词独立收录。公开版提供词名、所属体系和项目自写说明。</p>
  <button className="dictionary-library-link" onClick={()=>openKnowledge()}>
   <BookOpen size={16}/>打开公开版使用说明<ArrowUpRight size={14}/>
  </button>
  <label className="dictionary-search"><Search size={20}/>
   <input onFocus={()=>void loadSearch().catch(()=>{})} aria-label="搜索词典" placeholder="搜索名词、别名或体系，比如太阴" value={query} onChange={e=>setQuery(e.target.value)}/>
  </label>
  {loading&&<p role="status">正在查找相关说明…</p>}
  {hasQuery&&index==='failed'&&<p role="alert">正文暂时无法载入，仍可搜词名、别名和体系。刷新页面后可再试。</p>}
  {(!loading||items.length>0)&&<Results items={items} onSelect={onSelect} clear={clear}/>}
 </section>;
}
