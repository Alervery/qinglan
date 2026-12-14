import {knowledgeMatcher,knowledgeById} from './coreKnowledge';
import {encyclopediaMatcher} from './encyclopedia';
import {rankSearchResults,termMatcher} from './searchMatching';
import {previews} from './knowledgeBase/readerIndex';

export function searchDictionary(query:string){
 if(!query.trim())return previews;
 const matchName=termMatcher(query),matchText=encyclopediaMatcher(query),matchSource=knowledgeMatcher(query);
 const sources=new Map<string,boolean>();
 function matches(id:string){
  if(!sources.has(id)){
   const entry=knowledgeById.get(id);
   sources.set(id,!!entry&&matchSource(entry)!==null);
  }
  return sources.get(id);
 }
 return rankSearchResults(previews,term=>matchName(term)??(matchText(term)?4:term.entries.some(matches)?5:null));
}
