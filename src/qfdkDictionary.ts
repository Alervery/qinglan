import type {Term} from './domain';
import reference from '../data/qfdk-pattern-reference.json';
import {enrichPatternDictionary} from './patternReadings';

export const qfdkReference=reference;
export const qfdkSourceId=reference.sourceId;
const marker='【qfdk十干克应对照】';
const unique=(items:string[])=>[...new Set(items)];
const pairLabel=(row:typeof reference.entries[number])=>`天${row.top}加地${row.bottom}`;
const locator=(line:number)=>`${reference.sourceUrl}#L${line}`;
const boundary='这是qfdk的干对名称对照。阅读时先看天盘、地盘与同宫条件；同名古籍断语及附加条件须另查所列作者。';

/** Ordered pairs are reference facts; this adapter does not evaluate a chart. */
export function enrichQfdkDictionary(base:Term[]):Term[]{
 const output=base.map(term=>({...term,aliases:[...term.aliases],related:[...term.related],sources:[...term.sources]}));
 const byId=new Map(output.map(term=>[term.id,term]));
 const grouped=new Map<string,typeof reference.entries>();
 for(const row of reference.entries){const rows=grouped.get(row.canonicalId)||[];rows.push(row);grouped.set(row.canonicalId,rows);}
 for(const [id,rows] of grouped){
  const first=rows[0];
  let term=byId.get(id);
  const isNew=!term;
  if(!term){
   term={id,name:first.canonicalName,aliases:[],system:'奇门',category:'十干克应参考',
    brief:`${pairLabel(first)}的qfdk对照名称：“${first.name}”。上下盘次序不能交换。`,
    detail:'',related:['奇门:十干克应','奇门:加','奇门:天盘','奇门:地盘'],
    sources:[],location:'',status:'pending',groups:[]};
   output.push(term);byId.set(id,term);
  }
  const names=rows.flatMap(row=>[
   `${row.top}加${row.bottom}`,pairLabel(row),
   ...(['family-subtype','fixed-stem-variant'].includes(row.relationship)?[`${row.name}〔qfdk·${row.top}加${row.bottom}子型〕`]:[row.name]),
  ]);
  term.aliases=unique([...term.aliases,...names.filter(name=>name!==term!.name)]);
  term.sources=unique([...term.sources,qfdkSourceId]);
  term.related=unique([...term.related,'奇门:十干克应'].filter(related=>related!==id));
  if(!term.detail.includes(marker)){
   const items=rows.map(row=>`${row.name}：${pairLabel(row)}，同一宫、主干在上、地盘干在下。${row.note}\n定位：${locator(row.line)}`);
   const newDetails=isNew?[
    '作用：按天盘在上、地盘在下的次序，查找qfdk给这组干使用的名称。',
    '常见用途与用法：先读当前盘的天盘主干、地盘干及实际同宫位置，再按上干、下干检索。此表只解释名称和配对；问具体事情时，还需该作者的用途、附加条件和不成立情形。',
    `教学例子（合成，非书中实例）：某外宫天盘${first.top}、地盘${first.bottom}，可以查到此程序名目；宫内只有寄${first.top}，或把${first.top}、${first.bottom}分放两宫，均不满足本表主干配对前提。`,
    `易混概念：先后顺序不可换。${first.top===first.bottom?'此处同干相叠只属于特定干对；不证明九星或八门全部伏吟。':'反向组合须另查，不能借同一名称替代。'}名称中的神、星、罗、网、墓不是同名实体的自动落宫证据。`,
    '来源说明：这里的名称取自qfdk；它与古籍可能有异名或不同条件。qfdk的名称对照不代替古籍原句。',
   ]:[];
   term.detail=[term.detail,marker,...newDetails,...items,boundary].filter(Boolean).join('\n');
   term.location=[term.location,`qfdk/qimen ${reference.commit}，lib/jieduan.js；具体行号见详情。`].filter(Boolean).join('\n');
  }
 }
 const family=byId.get('奇门:干伏吟');
 if(family&&family.brief.startsWith('已登记'))family.brief='天地盘同干相叠的检索家族；qfdk的8个特定干对子型分列，不等于星门全盘伏吟。';
 const general=byId.get('奇门:十干克应');
 if(general){
  if(general.brief.startsWith('已登记'))general.brief='天地盘干按先天后地配对的查表家族；本次补入qfdk的81个有序干对名目，不把程序断语当作原典已核。';
  if(!general.detail.includes(marker))general.detail+=`\n${marker}\n作用与用法：按同宫天盘主干和地盘干查找81个有序配对；寄干、六甲隐仪和其他盘层分别处理。新增参考仅供词典检索，不启用新判式。\n教学例子：天乙地丙与天丙地乙是两个组合；不能交换上下盘。当前规则已命中与知识库有词条是两种状态。\n易混概念：干对名中的入墓、伏吟、反吟与落宫入墓、星门伏反吟并不自动相等。原典用途和附加条件仍须逐项核查。\n${boundary}`;
  general.sources=unique([...general.sources,qfdkSourceId]);
 }
 for(const row of reference.structures){
  const term=byId.get(row.canonicalId);
  if(!term)throw new Error(`Missing canonical term ${row.canonicalId}`);
  const heading=`【qfdk结构对照·${row.name}】`;
  const exact=row.relationship==='same-condition';
  term.aliases=unique([...term.aliases,exact?row.name:`${row.name}〔qfdk结构参考〕`].filter(name=>name!==term.name));
  term.sources=unique([...term.sources,qfdkSourceId]);
  const scope=row.name==='三奇得使'?'三奇得使按费书六组配对阅读，具体条件见本条作者说明。':boundary;
  if(!term.detail.includes(heading))term.detail+=`\n${heading}\nqfdk所列条件：${row.condition}。\n${row.note}\n${scope}\n定位：${locator(row.line)}`;
 }
 return enrichPatternDictionary(output);
}
