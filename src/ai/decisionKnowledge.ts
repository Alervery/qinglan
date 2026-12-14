/** Author-scoped decision evidence. Encyclopedia explanations are deliberately excluded. */
import {libraryEntries,libraryBooks,knowledgeById,type KnowledgeEntry} from '../coreKnowledge';
import {termIdentities} from '../knowledgeBase/identity';
import {normalizeSearchText} from '../searchMatching';
import type {AiSource} from './types';

const normalize=(s:string)=>normalizeSearchText(s).toLowerCase();
const verified=(entry:KnowledgeEntry)=>['verified_original','original_verified'].includes(entry.status);
const location=(entry:KnowledgeEntry)=>entry.sources.map(s=>`《${s.bookTitle}》${s.author}，${s.sourceImage?'来源图片'+s.sourceImage:`PDF${s.pdfUnit==='spread'?'跨页':'页'}${s.pdfPage}，印${s.printedPage}`}，${s.mdAnchor||s.region||''}`).join('；');
const topics=[['租房','租住','找房','房源','房间','房子','房屋','居住','入宅','搬家','迁移','移徙','入厝'],['签约','合同','契约','文书','交易','买卖'],['主客','主动','守待','先动','后动','利客','利主'],['求职','工作','事业','开门','上任'],['考试','学业','天辅','景门'],['年盘','年家','月盘','月家','日盘','日家','时盘','时家']];
function searchable(entry:KnowledgeEntry){return normalize([entry.title,entry.summary,entry.role,entry.originalUse,entry.howToUse,...entry.preconditions,...entry.exceptions,...entry.confusions,...entry.scope,entry.body||'',entry.originalExcerpt,...(entry.relatedTerms||[])].join(' '));}
let documentIndex:ReturnType<typeof buildDocumentIndex>|undefined;
const buildDocumentIndex=()=>libraryEntries.map(entry=>({entry,text:searchable(entry),title:normalize(entry.title)}));
const documents=()=>documentIndex??=buildDocumentIndex();
const topicKeys=topics.map(group=>group.map(normalize));
const identityKeys=[...new Set(termIdentities.flatMap(t=>[t.name,...t.aliases]).filter(w=>w.length>1).map(normalize))];
function wordsFor(query:string,n:string){
 const parts=new Set(query.split(/[\s,，。；;、：:?!？！/]+/).map(normalize).filter(Boolean));
 for(const group of topicKeys)if(group.some(word=>n.includes(word)))group.forEach(word=>parts.add(word));
 for(const word of identityKeys)if(n.includes(word))parts.add(word);
 return [...parts].filter(w=>w.length>1);
}
export function aiKnowledgeCard(entry:KnowledgeEntry){
 const common={id:entry.id,title:entry.title,author:entry.author,bookId:entry.bookId,bookTitle:libraryBooks.find(x=>x.id===entry.bookId)?.title,status:entry.status,location:location(entry),school:entry.school};
 if(!verified(entry))return {...common,available:false,notice:'尚未核清，只提供目录，不用它作为断盘依据。'};
 return {...common,available:true,summary:entry.summary,role:entry.role,originalUse:entry.originalUse,howToUse:entry.howToUse,
  preconditions:entry.preconditions,exceptions:entry.exceptions,confusions:entry.confusions,scope:entry.scope,example:entry.example,
  excerpt:entry.originalExcerpt,body:entry.body||'',sources:entry.sources};
}
export function searchAiKnowledge(query:string,options:{limit?:number;offset?:number;bookId?:string}={}){
 const n=normalize(query),words=wordsFor(query,n),limit=Math.max(1,Math.min(16,options.limit||8)),offset=Math.max(0,options.offset||0);
 const found=documents().filter(x=>!options.bookId||x.entry.bookId===options.bookId).map(x=>({entry:x.entry,score:words.reduce((v,w)=>v+(x.title.includes(w)?20:x.text.includes(w)?2:0),0)+(n&&x.title===n?100:0)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||Number(verified(b.entry))-Number(verified(a.entry))||a.entry.id.localeCompare(b.entry.id));
 return {query,total:found.length,offset,nextOffset:offset+limit<found.length?offset+limit:null,entries:found.slice(offset,offset+limit).map(x=>aiKnowledgeCard(x.entry))};
}
export function readAiKnowledge(ids:string[]){return ids.map(id=>{const entry=knowledgeById.get(id);return entry?aiKnowledgeCard(entry):{id,available:false,notice:'没有这个资料编号，请重新检索。'};});}
export function aiSourceFor(id:string):AiSource|null{const entry=knowledgeById.get(id);return entry&&verified(entry)?{id,title:entry.title,author:entry.author,location:location(entry),excerpt:entry.originalExcerpt}:null;}
export {aiKnowledgeVersion} from './knowledgeVersion';
