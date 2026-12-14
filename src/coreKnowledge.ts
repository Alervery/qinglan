import type {Term} from './domain';
import simplifiedChars from './coreKnowledgeSimplified.json';
import {normalizeSearchText,characterMapper} from './searchMatching';
import {restoreLibraryEntries,knowledgeBookData,authorMethods} from './knowledgeBase/reading';

export interface KnowledgeBook {id:'A'|'B'|'N';title:string;author:string;}
export interface KnowledgeSource {
 bookId:'A'|'B'|'N';bookTitle:string;author:string;pdfPage:number;pdfUnit:string;
 sourceImage?:number;mdLineStart?:number;mdLineEnd?:number;
 printedPage:string;side:string;region:string;mdAnchor:string;
 evidenceImage?:string;printedPageNote?:string;quote?:string;mdPath?:string;
}
export interface KnowledgeEntry {
 id:string;kind:'concept'|'rule'|'note';bookId:'A'|'B'|'N';title:string;author:string;school:string;
 body?:string;relatedTerms?:string[];
 webReferences?:{url:string;title:string;claim:string}[];
 status:string;statusLabel:string;defaultEligible:boolean;summary:string;role:string;
 originalUse:string;howToUse:string;preconditions:string[];exceptions:string[];confusions:string[];
 example:{label:string;text:string}|null;originalExcerpt:string;scope:string[];sources:KnowledgeSource[];
 /** Exact source spelling is retained separately from the simplified display transcription. */
 originalExcerptRaw:string;
}

const simplified=characterMapper(simplifiedChars);
const unique=(values:string[])=>[...new Set(values.filter(Boolean))];
export const knowledgeBooks=knowledgeBookData.filter(book=>book.id!=='N');
export const libraryBooks=knowledgeBookData;
export const libraryEntries:KnowledgeEntry[]=restoreLibraryEntries();
export const knowledgeEntries=libraryEntries.filter((_,i)=>authorMethods[i].collection==='core');
export const noteEntries=libraryEntries.filter((_,i)=>authorMethods[i].collection==='note');
export const reviewedEntries=libraryEntries.filter((_,i)=>authorMethods[i].collection==='review');
const bookById=new Map(libraryBooks.map(book=>[book.id,book]));
const palaceNames:Record<number,string>={1:'坎一',2:'坤二',3:'震三',4:'巽四',5:'中五',6:'乾六',7:'兑七',8:'艮八',9:'离九'};

// Name groups are search relations, not equivalence declarations or chart rules.
const explicitNames:Record<string,string[]>={
 'A-T001':['三奇','乙','丙','丁','乙奇','丙奇','丁奇','日奇','月奇','星奇','天盘三奇','地盘三奇'],
 'A-T002':['六仪与六甲','六仪','六甲','甲遁六仪','甲','戊','己','庚','辛','壬','癸'],
 'B-C-002':['三奇六仪与六甲对应','三奇','六仪','六甲','甲遁六仪','甲','乙','丙','丁','戊','己','庚','辛','壬','癸','奇仪'],
 'A-T003':['天盘与地盘奇仪','天盘','地盘','天盘干','地盘干','天盘三奇','地盘三奇','天盘奇仪','地盘奇仪'],
 'A-T004':['九宫与本宫','九宫','本宫','本位宫'],
 'B-C-001':['固定九宫与动态星门层','九宫','本宫','本位宫','星盘','门盘'],
 'A-R004':['九星伏吟','星伏吟'], 'B-R-004':['九星伏吟','星伏吟'],
 'A-R005':['八门伏吟','门伏吟'], 'B-R-006':['八门伏吟','门伏吟'],
 'A-R006':['干伏吟与直符伏吟边界','干伏吟','直符伏吟'],
 'A-R007':['九星反吟','星反吟'], 'B-R-005':['九星反吟','星反吟'],
 'A-R008':['八门反吟','门反吟'], 'B-R-007':['八门反吟','门反吟'],
 'A-R011':['青龙返首','青龙回首'], 'B-R-009':['青龙返首','青龙回首'],
 'A-R017':['九星吉凶传统分组（本书歌诀口径）','九星','九星吉凶'],
 'A-R018':['直符反吟（六仪支冲）','直符反吟'],
 'B-R-017':['腾蛇天矫','螣蛇天矫','螣蛇夭矫','螣蛇妖矫','螣蛇妖蹻'],
};
const literalKey=(text:string)=>normalizeSearchText(simplified(text));
const key=(text:string)=>literalKey(text).replaceAll('直符','值符').replaceAll('腾蛇','螣蛇').replaceAll('元武','玄武');
function isDeity(entry:KnowledgeEntry){return entry.kind==='concept'&&(entry.id.startsWith('B-C-G')||/^A-T0(2[2-9]|3[01])$/.test(entry.id));}
function namesForEntry(entry:KnowledgeEntry):string[]{
 const exact=[entry.title,...(explicitNames[entry.id]||[])];
 if(isDeity(entry)){
  exact.push(entry.title.replace(/（.*）$/,''));
  if(key(entry.title)===key('直符'))exact.push('八神值符','神盘值符');
 }
 else if(entry.kind==='rule')exact.push(entry.title.replace(/（.*）$/,''));
 const palace=/^B-C-P0([1-9])$/.exec(entry.id);
 if(palace){const id=Number(palace[1]),name=palaceNames[id];exact.push(name,name+'宫',name[0]+'宫',name[0]+id+'宫',name[0]);}
 return unique(exact.map(key));
}
export const knowledgeById=new Map(libraryEntries.map(entry=>[entry.id,entry]));
function associationIndex(entries:KnowledgeEntry[],names:(entry:KnowledgeEntry)=>string[]){
 const byKey=new Map<string,number[]>();
 entries.forEach((entry,index)=>{
  for(const name of names(entry)){
   const bucket=byKey.get(name);
   if(bucket)bucket.push(index);else byKey.set(name,[index]);
  }
 });
 return (keys:string[])=>{
  const matches=new Set<number>();
  for(const name of keys)for(const index of byKey.get(name)||[])matches.add(index);
  return [...matches].sort((a,b)=>a-b).map(index=>entries[index]);
 };
}
let coreMatches:ReturnType<typeof associationIndex>|undefined;
let extraMatches:ReturnType<typeof associationIndex>|undefined;
type TermIdentity=Pick<Term,'name'|'aliases'|'system'|'category'>;
function compatible(term:TermIdentity,entry:KnowledgeEntry){
 // Four symbols, heavenly generals, mountains etc. must never inherit Qimen namesakes.
 if(isDeity(entry))return term.system==='八神'||(term.system==='奇门'&&['八神值符','神盘值符'].includes(key(term.name)));
 if(term.system!=='奇门')return false;
 if(entry.kind==='rule')return !['天干','地支','六十甲子','九星','八门','九宫','八卦','二十四节气','七十二候'].includes(term.category)||entry.id==='A-R017'&&term.category==='九星';
 if(/^B-C-P/.test(entry.id))return ['九宫','八卦','核心概念'].includes(term.category);
 if(['A-T001','A-T002','B-C-002'].includes(entry.id))return !['地支','六十甲子','九星','八门','九宫','八卦'].includes(term.category);
 return true;
}
function matchingCore(term:TermIdentity,names:string[]){
 coreMatches??=associationIndex(knowledgeEntries,entry=>[...namesForEntry(entry),key('知识卡：'+entry.id)]);
 return coreMatches(names).filter(entry=>compatible(term,entry));
}
export function getKnowledgeForTerm(term:TermIdentity):KnowledgeEntry[]{
 return matchingCore(term,[term.name,...term.aliases].map(key));
}
/** Notes supplement reading only. They never enter dictionary definitions or rule eligibility. */
export function getAllKnowledgeForTerm(term:TermIdentity):KnowledgeEntry[]{
 const names=[term.name,...term.aliases].map(key);
 const core=matchingCore(term,names);
 if(term.system!=='奇门')return core;
 extraMatches??=associationIndex([...noteEntries,...reviewedEntries],entry=>entry.relatedTerms?.map(key)||[]);
 return core.concat(extraMatches(names));
}

function placeholderBrief(brief:string){return brief==='已登记；详细释义与适用判式尚待原典或用户笔记校核。'||/^.+是.+体系的成员。不同体系的同名词独立登记。$/.test(brief);}
function authorBrief(entries:KnowledgeEntry[]){
 return entries.map(entry=>`${entry.author}《${bookById.get(entry.bookId)!.title}》：${entry.summary}`).join('\n');
}
/** Enrichment only adds bibliographic material. It never promotes application verification. */
export function enrichDictionaryTerms(base:Term[]):Term[]{
 // Bibliographic navigation only. These four author-scoped cards have no canonical
 // dictionary identity; link to their actual participants without promoting a rule.
 const cardNavigation:Record<string,string[]>={
  'A-R015':['三奇','乙','丙','丁'],
  'A-R017':['天蓬','天芮','天辅','天禽','天心','天冲','天任','天英','天柱'],
  'A-R018':['值符','六仪','反吟'],
  'B-R-021':['天蓬','生门','丙','乙','丁'],
 };
 const terms=base.map(term=>{
  const cards=getKnowledgeForTerm(term);
  return cards.length&&placeholderBrief(term.brief)?{...term,brief:authorBrief(cards)}:term;
 });
 const covered=new Set(terms.flatMap(term=>getKnowledgeForTerm(term).map(entry=>entry.id)));
 for(const entry of knowledgeEntries){
  if(covered.has(entry.id))continue;
  const identity={name:entry.title,aliases:['知识卡：'+entry.id],system:isDeity(entry)?'八神':'奇门',category:entry.kind==='rule'?'核心规则':'核心概念'};
  const cards=getKnowledgeForTerm(identity);
  const related=base.filter(t=>(cardNavigation[entry.id]||[]).includes(t.name)).map(t=>t.id);
  terms.push({id:'核心知识:'+entry.id,...identity,brief:authorBrief(cards),detail:'本条介绍所列作者的规则。判断本局时，请对照下列成立条件。',related,sources:[],location:cards.map(card=>card.sources.map(source=>`${source.author}《${source.bookTitle}》PDF ${source.pdfUnit==='spread'?'跨页':'页'} ${source.pdfPage}，印刷页 ${source.printedPage}${source.side?'，'+source.side:''}，${source.region}`).join('；')).join('\n'),status:'pending',groups:[]});
  cards.forEach(card=>covered.add(card.id));
 }
 return terms;
}
function buildSearchIndex(entry:KnowledgeEntry){
 const names=namesForEntry(entry),metadata=[entry.id,entry.author,entry.school,entry.statusLabel,bookById.get(entry.bookId)?.title||''];
 const sources=entry.sources.map(source=>`${source.pdfPage} ${source.printedPage} ${source.region} ${source.sourceImage?`图片${source.sourceImage} image${source.sourceImage} ${source.mdLineStart} ${source.mdLineEnd}`:''}`);
 const indexed=key([...names,...metadata,...sources].join(' '));
 const text=key([entry.id,entry.title,...names,...metadata,
  entry.summary,entry.role,entry.originalUse,entry.howToUse,...entry.preconditions,...entry.exceptions,...entry.confusions,entry.originalExcerpt,
  entry.body||'',...(entry.relatedTerms||[]),...entry.scope,...sources].join(' '));
 return {literals:[entry.id,entry.title].map(literalKey),names,indexed,text};
}
// Cache only catalog data. Free-form user queries live for the current search.
const normalizedEntries=new WeakMap<KnowledgeEntry,ReturnType<typeof buildSearchIndex>>();
export function knowledgeMatcher(query:string){
 const words=query.trim().split(/\s+/).map(key).filter(Boolean),q=key(query),literal=literalKey(query);
 return (entry:KnowledgeEntry):number|null=>{
  if(!words.length)return 0;
  let data=normalizedEntries.get(entry);
  if(!data){data=buildSearchIndex(entry);normalizedEntries.set(entry,data);}
  const {literals,names,indexed,text}=data;
  if(literals.includes(literal))return 0;
  if(names.includes(q))return 1;
  if(names.some(name=>name.includes(q)))return 2;
  if(words.every(word=>indexed.includes(word)))return 3;
  return words.every(word=>text.includes(word))?4:null;
 };
}
export function knowledgeEntrySearchRank(entry:KnowledgeEntry,query:string){return knowledgeMatcher(query)(entry);}
export function searchKnowledgeEntry(entry:KnowledgeEntry,query:string){return knowledgeEntrySearchRank(entry,query)!==null;}
export function knowledgeAssociationStats(terms:Term[]){
 const linked=terms.map(term=>({term,cards:getKnowledgeForTerm(term)})).filter(item=>item.cards.length);
 const represented=new Set(linked.flatMap(item=>item.cards.map(entry=>entry.id)));
 return {totalEntries:knowledgeEntries.length,linkedTerms:linked.length,representedEntries:represented.size,
  unrepresentedEntryIds:knowledgeEntries.filter(entry=>!represented.has(entry.id)).map(entry=>entry.id)};
}
