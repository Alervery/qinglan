import {ArrowUpRight} from 'lucide-react';
import type {Chart,ChartPalace} from './domain';
import {formatTime} from './engine';
import {previews,teachingPreview,type TermPreview} from './knowledgeBase/readerIndex';
import {readerById} from './knowledgeBase/readerDictionary';
import {TermTeaching} from './TermTeaching';
import {KnowledgeTermPanel} from './KnowledgeLibrary';
import sources from '../data/source-index.json';

export interface TermSelection{term:TermPreview;chart:Chart;palace?:ChartPalace;role?:string;}
interface DetailProps{
 selected:TermSelection;
 currentChartId:string;
 openKnowledge:(id?:string)=>void;
 onSelect:(value:TermSelection)=>void;
}

const previewsById=new Map(previews.map(term=>[term.id,term]));
export default function TermDetail({selected,currentChartId,openKnowledge,onSelect}:DetailProps){
 const {palace,chart,role}=selected,term=readerById.get(selected.term.id)!;
 const show=(next?:TermPreview)=>{if(next)onSelect({term:next,chart});};
 return <div className="dialog-content">
  <div className="eyebrow">{term.system} / {term.category}</div><h2>{term.name}</h2>
  <TermTeaching term={term} depth={palace?'short':'full'} onOpen={name=>show(teachingPreview(name,term.system))}/>
  {palace&&<>
   <h3>本局位置与条件</h3>
   <p>{palace.name} · {role}。{role?.includes('本位')||role?.includes('固定')?'这是固定对应，不随时盘迁移。':'本次盘时 '+formatTime(chart.inputTime)+'。'}</p>
   {chart.chartId!==currentChartId&&<p className="stale">主盘已更新。此卡保留打开时的盘面，重新选词可查看新盘。</p>}
   {palace.results.filter(r=>r.name===term.name||term.aliases.includes(r.name)||r.aliases?.includes(term.name)).map(r=>
    <div key={r.ruleId} className="rule-proof"><b>{r.status==='matched'?'条件成立':'条件未匹配'}</b>
     {r.conditions.map((c,i)=><p key={i}>{c.input} → {c.value}<br/>{c.reason}</p>)}
    </div>)}
  </>}
  <KnowledgeTermPanel term={term} onOpenLibrary={openKnowledge}/>
  <details className="term-teaching-sources"><summary>词典参考资料</summary><p>{term.location}</p>
   {term.sources.map(id=>{
    const source=sources.find(s=>s.id===id);
    return source?<p key={id}>{source.url?<a href={source.url} target="_blank" rel="noreferrer">{source.title} ↗</a>:source.title}</p>:null;
   })}
  </details>
  <h3>继续读</h3><div className="related">
   {term.related.slice(0,12).map(id=>{
    const related=previewsById.get(id);
    return related?<button key={id} onClick={()=>show(related)}>{related.name}<ArrowUpRight size={13}/></button>:null;
   })}
   {previews.filter(t=>t.name===term.name&&t.id!==term.id).map(t=>
    <button key={t.id} onClick={()=>show(t)}>{t.name}〔{t.system}〕</button>)}
  </div>
 </div>;
}
