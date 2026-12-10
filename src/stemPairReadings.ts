import {dayWonderQuietGuidance,patternReadings,patternSources} from './patternReadings';
import type {Chart} from './domain';
import type {CollectedEvent} from './chartEventCollection';
const pairs=new Map(patternReadings.filter(v=>v.pair).map(v=>[v.pair!,v]));
/** Names are drawn only from the two books. Unresolved names use the explicit pair. */
export function authorPairReading(pair:string,author:'A'|'B'){
 const entry=pairs.get(pair);
 const source=patternSources['格局:'+pair+':'+author];
 const found=source&&entry?.readings.find(r=>r.sourceId===source.id);
 if(!entry||!source||!found)return null;
 const reading=found.text;
 const raw=source.excerpt.match(/[“「]([^”」]+)[”」]/)?.[1];
 const corrected:Record<string,string>={'乙癸:B':'华盖逢星','丙己:B':'大悖入刑','己乙:A':'日入地户'};
 const name=source.verifiedName||corrected[pair+':'+author]||(raw&&!/不清|不明字/.test(raw)&&raw.length>=4?raw:pair);
 return {pair,author:source.author,name,reading,source,entry};
}
export function stemPairEvents(chart:Chart):CollectedEvent[]{
 return chart.palaces.filter(p=>p.id!==5).flatMap(p=>[
  {stem:p.heaven,role:'主干'},...(p.residentStem?[{stem:p.residentStem,role:'寄干'}]:[])
 ].flatMap(({stem,role})=>{
  const pair=stem+p.earth,a=authorPairReading(pair,'A'),b=authorPairReading(pair,'B');
  // The public edition does not include the private modern-book comparison corpus.
  if(!a||!b)return [];
  const names=b.name===a.name?b.name+'〔费／余〕':b.name+'〔费〕 · '+a.name+'〔余〕';
  const dayWonder=role==='主干'&&pair==='乙乙';
  return [{id:'stem-reading:'+p.id+':'+role+':'+pair,name:dayWonder?'日奇伏吟':(role==='寄干'?'寄':'')+pair+' · '+names,palace:p.id,place:p.name+' · '+p.direction,kind:'condition' as const,label:'干对解读',type:'pattern' as const,
   description:dayWonder?'天盘乙加地盘乙。'+dayWonderQuietGuidance:role+'天盘'+stem+'加地盘'+p.earth+'。费秉勋：'+b.reading+'余胜唐：'+a.reading,
   missingConditions:['两书对这一干对的具体用途已列出；本次事项的统一吉凶仍须结合门、星、主客与同宫制约。'],
   conditions:[{input:'费秉勋《奇门遁甲新述》',value:'matched',reason:b.reading},{input:'余胜唐《奇门遁甲开运实务》',value:'matched',reason:a.reading}],
   source:b.source.title+' · '+b.source.location+'；'+a.source.title+' · '+a.source.location}];
 }));
}
