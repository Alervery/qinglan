import evidence from '../../knowledge/architecture-v1/evidence.json';
import methods from '../../knowledge/architecture-v1/methods.json';
import quotations from '../../knowledge/architecture-v1/quotations.json';
import books from '../../knowledge/architecture-v1/books.json';
import type {KnowledgeEntry,KnowledgeBook} from '../coreKnowledge';
export const evidencePool=evidence;
export const authorMethods=methods;
export const knowledgeBookData=books as KnowledgeBook[];
const byEvidenceId=new Map(evidencePool.map(item=>[item.id,item]));
const byQuoteId=new Map(quotations.map(item=>[item.id,item.text]));
export function getEvidence(id:string){return byEvidenceId.get(id);}
export function getMethod(id:string){return authorMethods.find(item=>item.id===id);}
/** Compatibility is reconstructed from one source pool, including exact raw spelling. */
export function restoreLibraryEntries():KnowledgeEntry[]{
 return authorMethods.map(method=>{
  const {evidenceRefs,excerptRefs,ruleDefinition,collection,...summary}=method;
  return {...summary,originalExcerpt:byQuoteId.get(excerptRefs.display)||'',originalExcerptRaw:byQuoteId.get(excerptRefs.original)||'',sources:evidenceRefs.map(id=>{
   const evidence=byEvidenceId.get(id);if(!evidence)throw new Error(`Missing evidence ${id}`);return evidence.locator;
  })} as KnowledgeEntry;
 });
}
