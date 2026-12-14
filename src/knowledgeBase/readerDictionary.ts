import type {Term} from '../domain';
import {previews,lookup as previewFor,teachingPreview} from './readerIndex';
import provenance from '../../knowledge/architecture-v1/term-provenance.json';
import {getEncyclopedia} from '../encyclopedia';
const sourceById=provenance as Record<string,{sources:string[];location:string}>;
/** Reader terms derive their prose from the one editorial encyclopedia. */
export const terms:Term[]=previews.map(identity=>{
 const source=sourceById[identity.id];let detail:string|undefined;
 return {id:identity.id,name:identity.name,aliases:identity.aliases,system:identity.system,category:identity.category,
  related:identity.related,status:identity.status as Term['status'],groups:identity.groups,
  brief:identity.brief,
  get detail(){return detail??=getEncyclopedia(identity.id)?.sections.map(section=>[section.title,section.text,...section.items||[]].filter(Boolean).join('\n')).join('\n\n')||'';},
  sources:source?.sources||[],location:source?.location||''};
});
export const readerById=new Map(terms.map(term=>[term.id,term]));
export function lookup(name:string,system='奇门'){
 const preview=previewFor(name,system);
 return preview&&readerById.get(preview.id);
}
export function teachingTerm(name:string,system='奇门'){
 const preview=teachingPreview(name,system);
 return preview&&readerById.get(preview.id);
}
