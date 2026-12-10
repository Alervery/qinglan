import type {AiKnowledgeEvidence} from './aiKnowledge';
import {patternSources,type ReadingSource} from './patternReadings';
import {CitedText} from './CitedText';

export function answerSources(evidence:AiKnowledgeEvidence):ReadingSource[]{
 const references=[...evidence.verifiedReferences,...evidence.pendingReferences].map(ref=>patternSources[ref.id]||{
  id:ref.id,kind:'book' as const,title:ref.title,author:ref.author,location:ref.location,status:ref.statusLabel,
  verified:ref.status==='verified_original'||ref.status==='original_verified',excerpt:'summary' in ref&&typeof ref.summary==='string'?ref.summary:'',excerptLabel:'本次检索的资料释义',
 });
 const dictionary=[...evidence.verifiedDictionary,...evidence.pendingDictionary].map(ref=>({id:ref.id,kind:'book' as const,title:ref.name,author:'青岚知识词典',location:ref.location,status:ref.status==='verified'?'名词百科，非命中结果':'待核目录',verified:ref.status==='verified',excerpt:'detail' in ref&&typeof ref.detail==='string'?ref.detail:''}));
 return [...references,...dictionary];
}
export function KnowledgeAnswer({text,evidence}:{text:string;evidence:AiKnowledgeEvidence|null}){
 return evidence?<CitedText text={text} sources={answerSources(evidence)}/>:<>{text}</>;
}
