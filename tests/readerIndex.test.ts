import {describe,expect,it} from 'vitest';
import {previews,linkedTermCount,lookup,teachingPreview} from '../src/knowledgeBase/readerIndex';
import {getAllKnowledgeForTerm} from '../src/coreKnowledge';
import {getEncyclopedia} from '../src/encyclopedia';
import {searchDictionary} from '../src/dictionarySearch';
import {terms} from '../src/knowledgeBase/readerDictionary';

describe('reader summaries and search',()=>{
 it('derives each brief and every ordered author link from the same reviewed article',()=>{
  expect(previews.map(t=>t.id)).toEqual(terms.map(t=>t.id));
  expect(linkedTermCount).toBe(0);
  for(const term of previews){
   expect(term.brief).toBe(getEncyclopedia(term)?.brief);
   expect(term.entries).toEqual(getAllKnowledgeForTerm(term).map(entry=>entry.id));
  }
 });
 it('keeps original name, system and alias precedence for all chart tags',()=>{
  for(const t of terms)for(const name of [t.name,...t.aliases]){
   const matches=terms.filter(x=>x.name===name||x.aliases.includes(name));
   const hit=matches.find(x=>x.name===name&&x.system===t.system)??matches[0];
   expect(lookup(name,t.system)?.id).toBe(hit?.id);
   expect(teachingPreview(name+'〔'+t.system+'〕')?.id).toBe(matches.find(x=>x.system===t.system)?.id);
  }
  expect(teachingPreview('六合〔未知体系〕')).toBeUndefined();
 });
 it('keeps canonical rank, empty search, and traditional variants stable',()=>{
  expect(searchDictionary('  ')).toEqual(previews);
  expect(searchDictionary('开门')).toEqual(searchDictionary('開門'));
  expect(searchDictionary('开门')[0].name).toBe('开门');
  expect(searchDictionary('直符').some(t=>t.name==='值符')).toBe(true);
  expect(searchDictionary('不存在的条目abcdef987654')).toEqual([]);
 });
});
