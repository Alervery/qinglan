import data from '../data/md-event-recipes.json';
import type {ChartPalace,RuleResult,Status} from './domain';
import type {TermFunction} from './termFunctions';

type Field='heaven'|'earth'|'door'|'deity'|'star';
export interface MDBranch {id:string;label:string;heaven?:string[];earth?:string[];door?:string[];deity?:string[];star?:string[];palace?:number[]}
export interface MDGroup {id:string;name:string;displayName:string;family:string;source:string;location:string;branches:MDBranch[]}
export interface MDContext {xun?:string;xunStem?:string;pillars?:string[];earthXunPalace?:number}
export const mdEventGroups=data as MDGroup[];
const groupById=new Map(mdEventGroups.map(g=>[g.id,g]));
export const mdXunInstruments:Record<string,string>={甲子:'戊',甲戌:'己',甲申:'庚',甲午:'辛',甲辰:'壬',甲寅:'癸'};
const keys:Record<Field,keyof ChartPalace>={heaven:'heaven',earth:'earth',door:'currentDoor',deity:'deity',star:'currentStar'};
const fieldNames:Record<Field,string>={heaven:'天盘主干',earth:'地盘干',door:'八门',deity:'八神',star:'天盘星'};
const resolve=(value:string,c:MDContext)=>value==='@xun'?c.xun&&mdXunInstruments[c.xun]===c.xunStem?c.xunStem:undefined:value==='@day'?c.pillars?.[2]?.[0]!=='甲'?c.pillars?.[2]?.[0]:undefined:value;
const label=(text:string,c:MDContext)=>text.replaceAll('@xun',`旬首${c.xun||'缺'}所遁${c.xunStem||'缺'}`).replaceAll('@day',`本日日干${c.pillars?.[2]?.[0]||'缺'}`);
export function evaluateMDBranch(branch:MDBranch,p:Partial<ChartPalace>,c:MDContext):RuleResult {
 const checks:{input:string;value:string;reason:string;hit:boolean|null}[]=[];
 for(const field of ['heaven','earth','door','deity','star'] as Field[]){
  const expected=branch[field];if(!expected)continue;
  const values=expected.map(v=>resolve(v,c)),actual=p[keys[field]] as string|undefined;
  let hit:boolean|null=!actual||values.some(v=>!v)?null:values.includes(actual);
  if(field==='star'&&expected.includes('天禽')&&p.residentStem)hit=true;
  let reason='本宫实际成员比较，主干与寄干分别记录，不跨宫拼接。';
  if(expected.includes('@xun')){
   reason=`本时旬首${c.xun||'缺'}，所遁六仪${c.xunStem||'缺'}；不是八神值符，也不固定取戊。`;
   if(field==='earth'&&c.earthXunPalace===5){hit=null;reason+='地盘旬首在中五：该段未说明是否把寄宫视为本宫地盘条件，本分支不作成立判断。';}
   if(field==='heaven'&&p.residentStem===c.xunStem&&actual!==c.xunStem){hit=null;reason+='这里只见寄旬首；该段未说明寄干能否代替主干，本分支不作成立判断。';}
  }
  if(expected.includes('@day')&&c.pillars?.[2]?.[0]==='甲')reason='本日日干为甲：该段没有说明用本日旬首还是本时旬首换算，缺少这一步，不自行替换。';
  checks.push({input:label(fieldNames[field]+'要求'+expected.join('或'),c),value:actual||'缺输入',reason,hit});
 }
 if(branch.palace)checks.push({input:'实际宫位要求'+branch.palace.join('或'),value:String(p.id??'缺'),reason:'使用当前固定宫位，不把宫位条件挪到成员原宫。',hit:p.id?branch.palace.includes(p.id):null});
 const status:Status=p.id===5?'not_applicable':!p.id||p.id<1||p.id>9||!Number.isInteger(p.id)?'unknown':checks.some(v=>v.hit===false)?'not_matched':checks.some(v=>v.hit===null)?'unknown':'matched';
 return {ruleId:branch.id,name:label(branch.label,c),palaceId:p.id??null,status,conditions:checks.map(({hit,...v})=>v)};
}
export function evaluateMDGroup(group:MDGroup,p:Partial<ChartPalace>,c:MDContext):RuleResult {
 const variants=group.branches.map(branch=>evaluateMDBranch(branch,p,c));
 const status:Status=p.id===5?'not_applicable':variants.some(v=>v.status==='matched')?'matched':variants.some(v=>v.status==='unknown')?'unknown':'not_matched';
 return {ruleId:group.id,name:group.displayName,palaceId:p.id??null,status,aliases:[group.name],variants,conditions:[
  {input:'采用的MD配法',value:group.location,reason:'本项各列式分别判断，任一条成立即可；来源配法单列，不改写其他作者条件。'},
  {input:'本宫实际成员',value:`天${p.heaven||'缺'}／地${p.earth||'缺'}／${p.currentDoor||'缺门'}／${p.deity||'缺神'}／${p.currentStar||'缺星'}`,reason:`旬首${c.xun||'缺'}遁${c.xunStem||'缺'}，本日日干${c.pillars?.[2]?.[0]||'缺'}；寄干${p.residentStem||'无'}单列。`},
  ...variants.map(v=>({input:v.name,value:({matched:'成立',not_matched:'未成立',unknown:'缺少步骤',not_applicable:'本宫不适用',unsupported:'尚未接入'} as Record<Status,string>)[v.status],reason:v.status==='unknown'?[...new Set(v.conditions.map(c=>c.reason))].join('。'):group.location+'；逐项比较上述本宫成员。'})),
 ]};
}
/** Fast predicate pass: future searches must not format all unhit explanations. */
function branchStatus(b:MDBranch,p:Partial<ChartPalace>,c:MDContext):Status {
 if(p.id===5)return 'not_applicable';
 if(!p.id||p.id<1||p.id>9||!Number.isInteger(p.id))return 'unknown';
 let missing=false;
 for(const field of ['heaven','earth','door','deity','star'] as Field[]){
  const expected=b[field];if(!expected)continue;
  const actual=p[keys[field]] as string|undefined;
  let hit:boolean|null;
  if(expected[0]==='@xun'){
   const value=resolve('@xun',c);
   hit=!actual||!value?null:actual===value;
   if(field==='earth'&&c.earthXunPalace===5||field==='heaven'&&p.residentStem===c.xunStem&&actual!==c.xunStem)hit=null;
  }else if(expected[0]==='@day'){
   const value=resolve('@day',c);hit=!actual||!value?null:actual===value;
  }else hit=!actual?null:expected.includes(actual);
  if(field==='star'&&expected.includes('天禽')&&p.residentStem)hit=true;
  if(hit===false)return 'not_matched';
  if(hit===null)missing=true;
 }
 if(b.palace&&!b.palace.includes(p.id))return 'not_matched';
 return missing?'unknown':'matched';
}
const negativeCache=new Map<string,RuleResult>();
export function mdSupplementResults(p:Partial<ChartPalace>,c:MDContext):RuleResult[]{
 return mdEventGroups.map(g=>{
  let possible=false;
  for(const b of g.branches){const s=branchStatus(b,p,c);if(s==='matched'||s==='unknown'){possible=true;break;}}
  if(possible)return evaluateMDGroup(g,p,c);
  const key=g.id+':'+p.id;
  let result=negativeCache.get(key);
  if(!result){
   // Negative results have no chart-specific evidence to retain; full diagnostics
   // remain available through evaluateMDGroup when explicitly requested.
   result={ruleId:g.id,name:g.displayName,palaceId:p.id??null,status:p.id===5?'not_applicable':'not_matched',aliases:[g.name],conditions:[{input:'采用的MD配法',value:g.location,reason:'各列式均未成立；完整条件见本词说明。'}]};
   negativeCache.set(key,result);
  }
  return result;
 });
}
/** Merge only simultaneous hits; a narrower pre-existing preset never vetoes an author result. */
export function mergeMDResults(primary:RuleResult[],extra:RuleResult[]):RuleResult[]{
 const output=[...primary];
 for(const r of extra){
  const family=groupById.get(r.ruleId)!.family;
  if(r.ruleId.startsWith('notes-xun:')&&['青龙返首','飞鸟跌穴'].includes(family)){
   const fixed=output.findIndex(v=>v.ruleId==='pair:'+family);
   if(fixed>=0){
    const old={...output[fixed],name:family+'〔固定戊配法〕',aliases:[family]};
    if(old.status==='matched'&&r.status==='matched'){output[fixed]={...r,variants:[...(r.variants||[]),old]};continue;}
    output[fixed]=old;
   }
  }
  const i=output.findIndex(v=>v.name===family&&v.status==='matched');
  if(r.status==='matched'&&i>=0){
   output[i]={...output[i],aliases:[...new Set([...(output[i].aliases||[]),r.name])],variants:[...(output[i].variants||[]),r],conditions:[...output[i].conditions,...r.conditions]};
  }else output.push(r);
 }
 return output;
}
const titles:Record<string,string>={'yu-nine-escapes-md':'余胜唐《奇门遁甲开运实务》','fei-nine-escapes-md':'费秉勋《奇门遁甲新述》','faqiao-escapes':'本地已登记的《奇门法窍》卷六','notes-xun-pairs-md':'《奇门遁甲笔记》','notes-conflict-md':'《奇门遁甲笔记》'};
const uses:Record<string,string>={天遁:'原书用于藏形、出行、求财等取用。',地遁:'原书用于营建、埋葬、匿迹与筹谋。',人遁:'原书用于和谈、探密、婚姻、交易等取用。',神遁:'原书用于祈求、祭祀及攻虚开路。',鬼遁:'原书用于探路、侦察与攻虚。',龙遁:'原书用于求雨、水战、修桥穿井等取用。',虎遁:'原书用于捕盗、守御、招降等取用。',风遁:'原书用于传统出行与用兵取用。',云遁:'原书用于营寨、远行与隐迹等取用。'};
export const mdEventHelp:Record<string,TermFunction>=Object.fromEntries(mdEventGroups.map(g=>[g.displayName,{
 role:`${g.name}在本页所选MD中的配法，按实际同宫成员识别。`,
 usage:`${g.branches.map(b=>b.label.replaceAll('@xun','本时旬首所遁六仪').replaceAll('@day','本日日干')).join('；')}。同一项任一列式成立即可。`,
 limit:'寄干与主干不替换；中五寄宫或甲日身份缺少步骤时，详情具体说明该分支缺什么。不据格名判断主客胜负。',
 source:`${titles[g.source]}：${g.location}。`,
 uses:[uses[g.name]||'原笔记用于分辨旬首或日干与其他干的加临结构。','现代教学：按来源逐条核同宫条件，与同宫已经成立的其他事件一起读。'],
 conditions:g.branches.map(b=>b.label.replaceAll('@xun','本时旬首所遁六仪').replaceAll('@day','本日日干')),
 examples:[g.id.startsWith('notes-xun:')?'甲戌旬用己表示本时旬首，不能继续固定按戊比较。':'只有同名成员分在不同宫时，不成立该同宫配法。'],
 distinctions:['所选MD的列式与其他作者的同名配法分别保留。','主客胜负、吉坐宫与行动方向不在本次事件判断中。'],
}]));
