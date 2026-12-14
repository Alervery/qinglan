import {termIdentities,type TermIdentity} from './identity';
import index from '../../knowledge/architecture-v1/reader-index.json';

type IndexRow={brief:string;entries:string[]};
const byId:Record<string,IndexRow>=index;
export type TermPreview=TermIdentity & IndexRow;
export const previews:TermPreview[]=termIdentities.map(term=>({...term,...byId[term.id]}));
export const linkedTermCount=previews.filter(term=>term.entries.length).length;
const byName=new Map<string,TermPreview[]>();
for(const term of previews){
 for(const name of new Set([term.name,...term.aliases])){
  const matches=byName.get(name);
  if(matches)matches.push(term);
  else byName.set(name,[term]);
 }
}

// Preserve dictionary order for aliases. A chart tag prefers an exact name
// in its system, while a qualified reading link must match that system.
export function lookup(name:string,system='奇门'){
 const matches=byName.get(name);
 return matches?.find(t=>t.name===name&&t.system===system)??matches?.[0];
}

const systems:Record<string,string>={'八神':'八神','四象':'四象','生肖':'十二生肖','月将':'十二月将','十二天将':'十二天将','建除':'十二建除','十二长生':'十二长生','黄黑道十二神':'黄黑道十二神'};
export function teachingPreview(name:string,system='奇门'){
 const suffix=/^(.*)〔([^〔〕]+)〕$/.exec(name);
 const base=suffix?suffix[1]:name==='八神值符'?'值符':name;
 const resolved=suffix?(systems[suffix[2]]||suffix[2]):name==='八神值符'?'八神':system;
 const matches=byName.get(base);
 const exact=matches?.find(term=>term.system===resolved);
 if(exact||!suffix)return exact??matches?.[0];
 // An editorial qualifier can itself be part of an explicitly catalogued alias.
 return byName.get(name)?.find(term=>term.system===system);
}

export const functionText=(name:string)=>teachingPreview(name)?.brief||byId[name]?.brief||'';
