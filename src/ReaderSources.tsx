import type {Term} from './domain';
import {getAllKnowledgeForTerm} from './coreKnowledge';
import {KnowledgeSources} from './TermTeaching';
export default function ReaderSources({term}:{term:Term}){
 return getAllKnowledgeForTerm(term).filter(entry=>entry.sources.length||entry.originalExcerpt)
  .map(entry=><KnowledgeSources key={entry.id} entry={entry}/>);
}
