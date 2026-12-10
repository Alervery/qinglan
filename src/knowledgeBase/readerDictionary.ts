import type {Term} from '../domain';
import {termIdentities} from './identity';
import provenance from '../../knowledge/architecture-v1/term-provenance.json';
import {getEncyclopedia} from '../encyclopedia';
const sourceById=provenance as Record<string,{sources:string[];location:string}>;
/** Reader terms derive their prose from the one editorial encyclopedia. */
export const terms:Term[]=termIdentities.map(identity=>{
 const source=sourceById[identity.id];let detail:string|undefined;
 return {id:identity.id,name:identity.name,aliases:identity.aliases,system:identity.system,category:identity.category,
  related:identity.related,status:identity.status as Term['status'],groups:identity.groups,
  get brief(){return getEncyclopedia(identity.id)?.brief||identity.name;},
  get detail(){return detail??=getEncyclopedia(identity.id)?.sections.map(section=>[section.title,section.text,...section.items||[]].filter(Boolean).join('\n')).join('\n\n')||'';},
  sources:source?.sources||[],location:source?.location||''};
});
export function lookup(name:string,system='奇门'){
 return terms.find(t=>t.name===name&&t.system===system)||terms.find(t=>t.name===name||t.aliases.includes(name));
}
