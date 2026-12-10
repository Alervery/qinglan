import type {Term} from './domain';
import {readingsForTerm,sourcesForPattern} from './patternReadings';
import {CitedText} from './CitedText';

export function PatternReadingPanel({term,onOpenLibrary}:{term:Pick<Term,'id'|'name'|'aliases'|'system'>|string;onOpenLibrary?:(id:string)=>void}){
 const entries=readingsForTerm(term);if(!entries.length)return null;
 return <section className="pattern-readings" aria-label="格局解释"><h3>格局解释 · 两书对照</h3>{entries.map(entry=>{
  const sources=sourcesForPattern(entry).filter(Boolean);
  return <article key={entry.id} className="pattern-reading" data-pattern-pair={entry.pair||undefined}>
   <h4>{entry.pair?`天${entry.top}↓地${entry.bottom} · `:''}{entry.name}</h4>
   {entry.condition&&<p className="pattern-condition"><b>成立条件：</b>{entry.condition}</p>}
   {entry.readings.map(reading=>{
    const source=sources.find(source=>source.id===reading.sourceId);
    const claims=reading.claims;
    return <div className="pattern-author-reading" key={reading.sourceId}><span className="pattern-author-name">{source?.author||'作者解释'}</span><CitedText claims={claims} text={`${reading.text}${source?`〔${reading.sourceId}〕`:''}`} sources={sources} onOpenLibrary={onOpenLibrary}/></div>;
   })}
   {entry.difference&&<div className="pattern-difference"><b>两书读法与使用注意</b><CitedText text={entry.difference} sources={sources} onOpenLibrary={onOpenLibrary}/></div>}
   {entry.noteSummary&&<div className="pattern-note"><b>教学说明</b><CitedText text={`${entry.noteSummary}${entry.noteIds.map(id=>`〔${id}〕`).join('')}`} sources={sources} onOpenLibrary={onOpenLibrary}/></div>}
  </article>;
 })}</section>;
}
