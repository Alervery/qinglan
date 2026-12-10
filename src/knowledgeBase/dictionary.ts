import type {Term} from '../domain';
import dictionary from '../../knowledge/architecture-v1/dictionary-compat.json';
/** Explicit reading view. Decision code imports knowledge.ts instead. */
export const terms=dictionary as Term[];
export function lookup(name:string,system='奇门'){return terms.find(t=>t.name===name&&t.system===system)||terms.find(t=>t.name===name||t.aliases.includes(name));}
