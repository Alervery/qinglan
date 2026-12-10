import catalogData from '../data/pattern-readings.json';
import type {Term,Chart} from './domain';

export interface ReadingQuote {
 id:string;textRaw:string;location:string;mdPath?:string;mdLineStart?:number;mdLineEnd?:number;pdfPage?:number;printedPage?:string|number;
}
export interface ReadingClaim {
 id:string;text:string;kind:'original'|'teaching'|'product';quoteIds:string[];
}
export interface ReadingSource {
 id:string;kind:'book'|'notes'|'code';title:string;author:string;location:string;status:string;
 verified:boolean;excerpt:string;excerptLabel?:string;reading?:string;url?:string;entryId?:string;mdFile?:string;correction?:string;
 verifiedName?:string;
 summary?:string;quotes?:ReadingQuote[];
}
export interface PatternReading {
 id:string;pair?:string;top?:string;bottom?:string;canonicalId:string;name:string;aliases:string[];condition:string;
 readings:{sourceId:string;text:string;claims?:ReadingClaim[]}[];difference:string;noteIds:string[];noteScope:string;noteSummary:string;
 mechanical:{name:string;grade:'ji'|'ping'|'xiong';label:string;text:string;sourceId:string};citationIds:string[];
}
const catalog=catalogData as unknown as {entries:PatternReading[];structures:PatternReading[];citations:Record<string,ReadingSource>};
export const patternReadings=[...catalog.entries,...catalog.structures];
export const dayWonderQuietGuidance='宜安静守常，按原计划做事；若要主动求名求利，先缓一缓。';
export const patternSources=catalog.citations;
export const sourcesForPattern=(entry:PatternReading)=>entry.citationIds.map(id=>patternSources[id]);
const normalize=(s:string)=>s.normalize('NFKC').replace(/\s|〔[^〕]*〕|【[^】]*】/g,'').replaceAll('腾蛇','螣蛇');
const broadNames=new Set(['伏吟','反吟','入墓','天网','人遁吉格']);

/** Dictionary lookup only: never evaluates or changes a chart rule. */
export function readingsForTerm(term:Pick<Term,'id'|'name'|'aliases'|'system'>|string):PatternReading[]{
 if(typeof term!=='string'){
  if(term.system!=='奇门')return [];
  const exact=patternReadings.filter(row=>row.canonicalId===term.id);
  if(exact.length)return exact;
 }
 const names=(typeof term==='string'?[term]:[term.name,...term.aliases]).map(normalize);
 const pair=names.map(name=>/天?([乙丙丁戊己庚辛壬癸])(?:↓|加|\+|／|\/)(?:地)?([乙丙丁戊己庚辛壬癸])/.exec(name)).find(Boolean);
 if(pair)return catalog.entries.filter(row=>row.pair===pair[1]+pair[2]);
 return patternReadings.filter(row=>names.some(name=>!broadNames.has(name)&&[row.name,...row.aliases].some(alias=>normalize(alias)===name)));
}

export function enrichPatternDictionary(terms:Term[]):Term[]{
 return terms.map(term=>{
  const rows=readingsForTerm(term);if(!rows.length)return term;
  const aliases=[...term.aliases,...rows.flatMap(row=>row.aliases.filter(name=>!broadNames.has(name)&&!name.includes('[不清]')).map(name=>`${name}〔${row.pair?row.top+'加'+row.bottom:'作者结构'}·两书对照〕`))];
  const sourceIds=sourcesForPattern(rows[0]).filter(s=>s.kind==='book').map(s=>s.author==='费秉勋'?'pattern-readings-B':'pattern-readings-A');
  const detail=term.detail
   .replace('本词条本身不提供已核传统断语；原典的具体用途、成立附加条件和反证仍待逐项校勘。','两书具体解断、作者差异和教学笔记见带引文合读；完整择用仍须核对适用条件和反证。')
   .replace(/原典与现代映射：这里只核到固定版本源码。[^\n]*/,'原典与现代映射：已补入两书主要解断和作者差异。原MD转写与核图释义分开保留，笔记作教学参考，开源简断另列。')
   .replaceAll('程序来源已核，传统释义待核。','程序来源、两书解断与笔记教学分层阅读。');
  return {...term,brief:term.category==='十干克应参考'?rows[0].readings[0].text:term.brief,detail,
   aliases:[...new Set(aliases)],sources:[...new Set([...term.sources,...sourceIds,'pattern-readings-notes'])]};
 });
}

/** These are author references, not additional matched events or scores. */
export function patternReferencesForChart(chart:Chart,question:string){
 const wanted=new Set(chart.palaces.filter(p=>p.id!==5).map(p=>p.heaven+p.earth));
 const explicit=catalog.entries.filter(row=>[row.name,...row.aliases].some(name=>name.length>=4&&!broadNames.has(name)&&normalize(question).includes(normalize(name))));
 const rows=[...explicit,...catalog.entries.filter(row=>wanted.has(row.pair!))].filter((row,i,all)=>all.findIndex(other=>other.id===row.id)===i).slice(0,12);
 return rows.flatMap(row=>row.readings.filter(reading=>patternSources[reading.sourceId].verified).map(reading=>{
  const source=patternSources[reading.sourceId];
  return {id:source.id,title:`${row.top}加${row.bottom} · ${row.name} · 作者解读`,author:source.author,school:'作者口径，流派待核',status:'verified_original',statusLabel:'主要解断已核图',location:source.location,defaultEligible:false,
   summary:reading.text,originalUse:'书中十干克应的历史用途；不是当前事项的结果保证。',howToUse:row.condition,
   preconditions:['先分天盘主干和地盘干，核对同宫、作者和适用事项。'],exceptions:[row.difference],confusions:['干对格名与落宫事件、神盘同名成员分别判断。'],scope:['文献释义，不是新增执行判式。'],excerpt:source.excerpt,webReferences:[],application:'只解释作者资料；本盘是否适用须核完整条件，不采用开源标签替代结论。'};
 }));
}
