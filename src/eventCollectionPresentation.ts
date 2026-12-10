import type {CollectedEvent,CollectionKind} from './chartEventCollection';
export type CollectionTab='pattern'|'marker'|'member'|'all';
export interface EventDisplayGroup {id:string;name:string;kind:CollectionKind;grade:string;brief:string;rows:CollectedEvent[];}
export function eventGrade(kind:CollectionKind,label='',name=''){
 if(kind==='condition'&&['定位','网点'].includes(label))return '定位';
 if(kind==='condition'&&label==='墓态')return '墓';
 if(kind==='condition')return /中平|制化|无害|^平$/.test(label)?'平':'—';
 if(kind==='bad'&&name.startsWith('六仪击刑'))return '极凶';
 if(/^(上吉|小吉|大凶|小凶)星$/.test(label))return label.replace('星','');
 return kind==='good'?'吉':'凶';
}
export function inCollectionTab(row:CollectedEvent,tab:CollectionTab){
 if(tab==='all')return true;
 const isPattern=!['定位','网点','墓态'].includes(row.label)&&(row.type==='pattern'||row.type==='time'||row.type==='marker'&&/击刑|入墓/.test(row.name));
 return tab==='pattern'?isPattern:tab==='member'?row.type==='member':row.type==='marker'&&!isPattern;
}
const sharedNames=new Set(['星伏吟','门伏吟','星反吟','门反吟']);
function briefFor(row:CollectedEvent){
 if(/^(qfdk|ocean):/.test(row.id))return row.description;
 const name=row.name.replace(/〔[^〕]*〕/g,'');
 if(name==='星反吟')return '星落本位对宫，多反复变动；得奇可缓和，逢刑墓、门迫仍受制。';
 if(name==='门反吟')return '门落本位对宫，谋事反复，宜缓行；得奇亦不宜轻动。';
 return row.description.replace(/^本次(?:主动|守待)：/,'').replace(/^费书(?:此段|主客段|十干表)?/,'').replace(/不把守待用途套到主动推进。?/g,'').trim();
}
export function groupCollectionRows(rows:CollectedEvent[],tab:CollectionTab='pattern'):EventDisplayGroup[]{
 const groups=new Map<string,EventDisplayGroup>();
 for(const row of rows.filter(r=>inCollectionTab(r,tab))){
  const brief=briefFor(row),shared=sharedNames.has(row.name);
  const key=JSON.stringify([row.type,row.name,row.kind,row.label,row.source,shared?'':brief]);
  const found=groups.get(key);
  if(found)found.rows.push(row);
  else groups.set(key,{id:row.id,name:row.name,kind:row.kind,grade:/^(qfdk|ocean):/.test(row.id)?row.label:eventGrade(row.kind,row.label,row.name),brief,rows:[row]});
 }
 const result=[...groups.values()];
 const dayWonder=result.findIndex(g=>g.name==='日奇伏吟');
 const lastReturn=result.map(g=>sharedNames.has(g.name)).lastIndexOf(true);
 if(lastReturn>=0&&dayWonder>lastReturn+1){const [row]=result.splice(dayWonder,1);result.splice(lastReturn+1,0,row);}
 return result;
}
export function groupPalaceLabel(group:EventDisplayGroup){
 const palaces=[...new Set(group.rows.map(r=>r.palace).filter((id):id is number=>id!==null))];
 return palaces.length===8?'八宫':palaces.length?palaces.join('、')+'宫':'全局';
}
