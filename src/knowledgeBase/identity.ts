import identities from '../../knowledge/architecture-v1/identity.json';
import type {Term} from '../domain';
export interface BasicProperty {name:string;value:string|number;source:string;evidenceMethodIds:string[];}
export type TermIdentity=Pick<Term,'id'|'name'|'aliases'|'system'|'category'|'related'|'status'|'groups'>&{aliasEntityIds:string[];basicProperties:BasicProperty[]};
export const termIdentities=identities as TermIdentity[];
export function lookupIdentity(name:string,system='奇门'){return termIdentities.find(t=>t.name===name&&t.system===system)||termIdentities.find(t=>t.name===name||t.aliases.includes(name));}
