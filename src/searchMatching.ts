import {animalBranch} from './zodiacDisplay';
import type {Term} from './domain';
const chars:Record<string,string>={飛:'飞',國:'国',熒:'荧',歲:'岁',鎮:'镇',宮:'宫',輔:'辅',祿:'禄',儀:'仪',鳥:'鸟',臨:'临',無:'无',兇:'凶',遷:'迁',處:'处',溫:'温',財:'财',雲:'云',協:'协',詐:'诈',圖:'图',書:'书',學:'学',訣:'诀',術:'术',離:'离',兌:'兑',節:'节',為:'为',讀:'读',陰:'阴',陽:'阳',門:'门',盤:'盘',陳:'陈',鉤:'勾',钩:'勾',騰:'腾',龍:'龙',沖:'冲',衝:'冲',驚:'惊',開:'开',傷:'伤',貴:'贵',將:'将',後:'后',時:'时',幹:'干',氣:'气',庫:'库',遁:'遁',參:'参',關:'关',體:'体',羅:'罗',數:'数'};
/** Known one-character Chinese variants only. Skip allocation for unchanged text. */
export function characterMapper(table:Record<string,string>){
 const pattern=new RegExp('['+Object.keys(table).join('')+']','gu');
 return (text:string)=>text.replace(pattern,c=>table[c]);
}
const simplify=characterMapper(chars);
export function normalizeSearchText(text:string){return simplify(text.normalize('NFKC')).toLowerCase().replace(/[\s·・〔〕【】\[\]（）()]/g,'');}
const aliases=[['直使','值使'],['直符','值符'],['腾蛇','螣蛇'],['元武','玄武'],['金星','太白'],['火星','荧惑'],['螣蛇妖蹻','螣蛇夭矫'],['螣蛇妖矫','螣蛇夭矫'],['螣蛇天矫','螣蛇夭矫']];
function aliasText(text:string){let value=normalizeSearchText(text);for(const [a,b] of aliases)value=value.replaceAll(a,b);return value;}
export interface SearchContext {binding?:string|null;system?:string|null;}
export function matchCanvasText(label:string,query:string,context:SearchContext={}){
 const q=normalizeSearchText(query);if(!q)return null;
 if(context.system==='branch'){const b=animalBranch(q.replace(/^生肖/,''));if(b&&normalizeSearchText(label).includes(b))return {rank:1,reason:'生肖对应固定地支：'+b+'，不是驿马或神盘别名'};}
 if(normalizeSearchText(label).includes(q))return {rank:0,reason:label.includes(query.trim())?'文字匹配':'繁简／异体匹配'};
 if(aliasText(label).includes(aliasText(query)))return {rank:1,reason:'已核别名匹配'};
 const family=context.binding==='deity'?'八神':({fourSymbols:'四象',heavenGeneral:'十二天将',monthGeneral:'十二月将',jianchu:'十二建除',lifeStages:'十二长生'} as Record<string,string>)[context.system||''];if(family&&(aliasText(family+label).includes(aliasText(query))||aliasText(label+family).includes(aliasText(query))))return {rank:1,reason:'体系限定匹配'};
 if(context.binding==='deity'&&['八神值符','神盘值符','值符八神'].includes(aliasText(query))&&aliasText(label).includes('值符'))return {rank:1,reason:'八神值符体系别名匹配'};
 // Same-slot references are specific to the selected eight-spirit register.
 // They are NOT aliases for twelve heavenly generals and never alter chart data.
 if(context.binding==='deity')for(const [oldName,currentName] of [['勾陈','白虎'],['朱雀','玄武']]){
  if([oldName,oldName+'八神','八神'+oldName].includes(aliasText(query))&&aliasText(label).includes(currentName))return {rank:2,reason:`八神异本同位参考：${oldName}→${currentName}；不合并十二天将`};
 }
 return null;
}
type TermNames=Pick<Term,'name'|'aliases'|'category'|'system'>;
interface SearchNames{literal:string;names:string[];system:string;category:string;}
const normalized=new WeakMap<TermNames,SearchNames>();
function namesFor(term:TermNames){
 const stored=normalized.get(term);
 if(stored)return stored;
 const names={literal:normalizeSearchText(term.name),names:[term.name,...term.aliases].map(aliasText),system:aliasText(term.system),category:aliasText(term.category)};
 normalized.set(term,names);
 return names;
}

export function termMatcher(query:string){
 const literal=normalizeSearchText(query),q=aliasText(query);
 return (term:TermNames):number|null=>{
  if(!literal)return 0;
  const match=namesFor(term);
  if(match.literal===literal)return 0;
  if(match.names.includes(q))return 1;
  if(match.names.some(name=>name.includes(q)))return 2;
  if(match.system.includes(q)||match.category.includes(q))return 3;
  return null;
 };
}
export function termSearchRank(term:TermNames,query:string){return termMatcher(query)(term);}
export function termMatchesQuery(term:TermNames,query:string){return termSearchRank(term,query)!==null;}

/** Stable within each relevance group, including the original order for an empty search. */
export function rankSearchResults<T>(items:readonly T[],rank:(item:T)=>number|null):T[]{
 return items.flatMap(item=>{const score=rank(item);return score===null?[]:[{item,score}];})
  .sort((a,b)=>a.score-b.score).map(({item})=>item);
}
