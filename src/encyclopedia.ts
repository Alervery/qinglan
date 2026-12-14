import data from '../knowledge/architecture-v1/encyclopedia.json';
import type {Term} from './domain';
import {normalizeSearchText} from './searchMatching';

export interface EncyclopediaSection {key:string;title:string;text?:string;items?:string[];}
export interface EncyclopediaSource {id:string;title:string;path?:string;url?:string;scope?:string;author?:string;locator?:string;quote?:string;}
interface EditorialFields {
 origin?:string;meaning?:string;properties?:string[];significance?:string;
 traditionalUses?:string[];examples?:string[];cautions?:string[];evidenceRefs?:string[];
}
interface EditorialArticle extends EditorialFields {
 termId:string;name:string;system:string;familyId:string|null;brief:string;
 legacyRefs:string[];editorialStatus:string;sourceNotes?:string;
}
export interface EncyclopediaArticle {
 termId:string;name:string;system:string;brief:string;sections:EncyclopediaSection[];
 sources:EncyclopediaSource[];evidenceRefs:string[];legacyRefs:string[];
 editorialStatus:string;sourceNotes:string;
}
const corpus=data as unknown as {
 sources:Record<string,Omit<EncyclopediaSource,'id'>>;
 families:Record<string,EditorialFields>;
 articles:Record<string,EditorialArticle>;
};
const unique=(values:string[])=>[...new Set(values.filter(Boolean))];
const sectionNames:Record<keyof EditorialFields,string>={origin:'名称与背景',meaning:'认识这个词',properties:'性质与特点',significance:'在奇门中的意义',traditionalUses:'传统用途',examples:'举例理解',cautions:'适用条件与容易混淆的地方',evidenceRefs:'资料'};
const cache=new Map<string,EncyclopediaArticle>();
const byName=new Map<string,EditorialArticle|null>();
for(const entry of Object.values(corpus.articles)){
 byName.set(entry.name,byName.has(entry.name)?null:entry);
}
const normalizedContent=new WeakMap<EncyclopediaArticle,string>();
function resolveArticle(raw:EditorialArticle):EncyclopediaArticle {
 const cached=cache.get(raw.termId);if(cached)return cached;
 const family=raw.familyId?corpus.families[raw.familyId]:undefined;
 const sections:EncyclopediaSection[]=[];
 for(const key of ['origin','meaning','properties','significance','traditionalUses','examples','cautions'] as const){
  const own=raw[key],shared=family?.[key];
  if(Array.isArray(own)||Array.isArray(shared)){
   const items=unique([...(Array.isArray(own)?own:[]),...(Array.isArray(shared)?shared:[])]);
   if(items.length)sections.push({key,title:sectionNames[key],items});
  }else{
   const text=key==='meaning'?unique([own||'',shared||'']).join('\n'):own||shared||'';
   if(text)sections.push({key,title:sectionNames[key],text});
  }
 }
 const evidenceRefs=unique([...raw.evidenceRefs||[],...family?.evidenceRefs||[]]);
 const sources=evidenceRefs.flatMap(id=>corpus.sources[id]?[{id,...corpus.sources[id]}]:[]);
 const result={termId:raw.termId,name:raw.name,system:raw.system,brief:raw.brief,sections,sources,evidenceRefs,legacyRefs:raw.legacyRefs,editorialStatus:raw.editorialStatus,sourceNotes:raw.sourceNotes||''};
 cache.set(raw.termId,result);return result;
}

/** Exact IDs preserve the distinction between same-name systems and roles. */
export function getEncyclopedia(term:Pick<Term,'id'|'name'|'system'>|string):EncyclopediaArticle|null {
 if(typeof term!=='string')return corpus.articles[term.id]?resolveArticle(corpus.articles[term.id]):null;
 if(corpus.articles[term])return resolveArticle(corpus.articles[term]);
 const match=byName.get(term);
 return match?resolveArticle(match):null;
}

export function encyclopediaMatcher(query:string){
 const needle=normalizeSearchText(query);
 return (term:Pick<Term,'id'|'name'|'system'>|string):boolean=>{
  const article=getEncyclopedia(term);if(!article)return false;
  if(!needle)return true;
  let text=normalizedContent.get(article);
  if(text===undefined){
   text=normalizeSearchText([article.name,article.system,article.brief,...article.sections.flatMap(section=>[section.text||'',...(section.items||[])])].join('\n'));
   normalizedContent.set(article,text);
  }
  return text.includes(needle);
 };
}
export function encyclopediaMatches(term:Pick<Term,'id'|'name'|'system'>|string,query:string){return encyclopediaMatcher(query)(term);}

export const encyclopediaTermIds=Object.keys(corpus.articles);
/** Read a stored brief without expanding/caching the entire article. */
export function encyclopediaBrief(id:string){return corpus.articles[id]?.brief;}
