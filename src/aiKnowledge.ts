import type {Chart,Term} from './domain';
import {terms} from './knowledgeBase/readerDictionary';
import {getEncyclopedia} from './encyclopedia';
import {getAllKnowledgeForTerm,libraryBooks,libraryEntries,type KnowledgeEntry} from './coreKnowledge';
import {normalizeSearchText} from './searchMatching';
import {patternReferencesForChart} from './patternReadings';

const cut=(text:string,length=900)=>text.length>length?text.slice(0,length)+'（节选）':text;
const normalized=(text:string)=>normalizeSearchText(text);
export function knowledgeLocation(entry:KnowledgeEntry){
 return entry.sources.map(s=>`《${s.bookTitle}》${s.author}，${s.sourceImage?`来源图片${s.sourceImage}，MD第${s.mdLineStart}–${s.mdLineEnd}行`:`PDF${s.pdfUnit==='spread'?'跨页':'页'}${s.pdfPage}，印刷页${s.printedPage}${s.side?'，'+s.side:''}`}，${s.region}`).join('；');
}
const verified=(e:KnowledgeEntry)=>['verified_original','original_verified'].includes(e.status);
export function buildKnowledgeEvidence(chart:Chart,question:string){
 const q=normalized(question),identities=new Set<string>();
 for(const p of chart.palaces){
  for(const value of [p.name,p.currentStar,p.currentDoor,p.heaven,p.earth,p.residentStem])if(value)identities.add('奇门:'+value);
  if(p.deity)identities.add('八神:'+p.deity);
  for(const r of p.results)if(r.status==='matched')identities.add('奇门:'+r.name);
 }
 const explicit=(t:Term)=>[t.name,...t.aliases].some(n=>n.length>=2&&q.includes(normalized(n)));
 const relevant=terms.map(t=>({term:t,score:explicit(t)?100:identities.has(t.system+':'+t.name)?10:0})).filter(t=>t.score>0).sort((a,b)=>b.score-a.score||a.term.id.localeCompare(b.term.id));
 const scores=new Map<string,number>();
 for(const {term,score} of relevant)for(const e of getAllKnowledgeForTerm(term))scores.set(e.id,Math.max(scores.get(e.id)||0,score));
 for(const e of libraryEntries)if(e.title.length>=2&&q.includes(normalized(e.title)))scores.set(e.id,110);
 const ranked=libraryEntries.filter(e=>scores.has(e.id)).sort((a,b)=>(scores.get(b.id)!-scores.get(a.id)!)||Number(verified(b))-Number(verified(a))||a.id.localeCompare(b.id));
 // Reserve space for each source so one author cannot displace the other or the notes.
 const selected=libraryBooks.flatMap(book=>ranked.filter(e=>e.bookId===book.id).slice(0,book.id==='N'?4:12));
 // Screenshot-derived headings can themselves contain unverified rules. Only pass a neutral label.
 const reference=(e:KnowledgeEntry)=>({id:e.id,title:e.kind==='note'?`学习笔记 · 来源图片${e.sources[0]?.sourceImage}`:e.bookId==='N'&&!verified(e)?`笔记局部校核 · ${e.id}`:e.title,author:e.author,school:e.school,status:e.status,statusLabel:e.statusLabel,location:knowledgeLocation(e),defaultEligible:e.defaultEligible});
 const selectedTerms=relevant.slice(0,24).map(t=>t.term);
 const patternReferences=patternReferencesForChart(chart,question);
 return {
  version:'qinglan-knowledge-reading-v1',chartFingerprint:chart.fingerprint,
  sources:libraryBooks.map(book=>({...book,total:libraryEntries.filter(e=>e.bookId===book.id).length,retrieved:selected.filter(e=>e.bookId===book.id).length})),
  retrieval:{candidateReferences:ranked.length,selectedReferences:selected.length,dictionaryCandidates:relevant.length,selectedDictionary:selectedTerms.length,truncated:ranked.length>selected.length||relevant.length>selectedTerms.length},
    verifiedReferences:[...selected.filter(verified).map(e=>({...reference(e),summary:cut(e.summary,650),originalUse:cut(e.originalUse,450),howToUse:cut(e.howToUse,800),preconditions:e.preconditions.map(x=>cut(x,300)).slice(0,4),exceptions:e.exceptions.map(x=>cut(x,300)).slice(0,4),confusions:e.confusions.slice(0,4),scope:e.scope.slice(0,3),excerpt:cut(e.originalExcerpt,600),webReferences:e.webReferences||[],application:'仅资料解释；本盘成立须独立核对全部条件'})),...patternReferences],
  pendingReferences:selected.filter(e=>!verified(e)).map(e=>({...reference(e),restriction:'仅待核线索；不提供正文，不得用于断盘结论'})),
  verifiedDictionary:selectedTerms.filter(t=>t.status==='verified').map(t=>({id:'词典:'+t.id,name:t.name,system:t.system,category:t.category,status:t.status,brief:cut(t.brief,600),detail:cut(t.detail,1800),sources:t.sources,location:t.location,contentKind:'user-encyclopedia' as const,encyclopediaId:t.id,editorialStatus:getEncyclopedia(t)?.editorialStatus||'',restriction:'用于解释术语；现代例子不是原典判式或评分证据，不作为本盘格局命中'})),
  pendingDictionary:selectedTerms.filter(t=>t.status!=='verified').map(t=>({id:'词典:'+t.id,name:t.name,system:t.system,category:t.category,status:t.status,location:t.location,restriction:'待核；不给出释义正文，不作结论依据'})),
 };
}
export type AiKnowledgeEvidence=ReturnType<typeof buildKnowledgeEvidence>;
export function validateKnowledgeAnswer(text:string,evidence:AiKnowledgeEvidence){
 const known=new Set([...evidence.verifiedReferences,...evidence.pendingReferences,...evidence.verifiedDictionary,...evidence.pendingDictionary].map(e=>e.id));
 const citations=[...text.matchAll(/〔([^〕]+)〕/g)].map(m=>m[1]);
 if(citations.some(id=>!known.has(id)))throw new Error('AI 返回了本次资料中不存在的引用，已停止展示，请重试');
 const usable=new Set([...evidence.verifiedReferences,...evidence.verifiedDictionary].map(e=>e.id));
 if(usable.size&&!citations.some(id=>usable.has(id)))throw new Error('AI 未标注已核资料的引用，已停止展示，请重试');
}
