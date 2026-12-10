import type {ChartPalace,RuleResult,Status} from './domain';
import type {TermFunction} from './termFunctions';

type Field='heaven'|'currentDoor'|'deity';
type Branch={text:string;fields:Partial<Record<Field,string[]>>;chief?:boolean};
export const fiveFakeSpecs:Record<string,Branch[]>={
 天假:[{text:'景门合天盘三奇，加九天',fields:{currentDoor:['景门'],heaven:['乙','丙','丁'],deity:['九天']}},{text:'景门加九天',fields:{currentDoor:['景门'],deity:['九天']}}],
 地假:[...['九地','太阴','六合'].map(deity=>({text:`杜门合天盘丁己癸，加${deity}`,fields:{currentDoor:['杜门'],heaven:['丁','己','癸'],deity:[deity]}})),{text:'杜门加九地',fields:{currentDoor:['杜门'],deity:['九地']}}],
 人假:[{text:'惊门合天盘壬，加九天',fields:{currentDoor:['惊门'],heaven:['壬'],deity:['九天']}},{text:'伤门加六合',fields:{currentDoor:['伤门'],deity:['六合']}}],
 神假:[...['九地','太阴','六合'].map(deity=>({text:`伤门合天盘丁己癸，加${deity}`,fields:{currentDoor:['伤门'],heaven:['丁','己','癸'],deity:[deity]}})),{text:'惊门合天盘直符',fields:{currentDoor:['惊门']},chief:true}],
 鬼假:[...['九地','太阴','六合'].map(deity=>({text:`死门合天盘丁己癸，加${deity}`,fields:{currentDoor:['死门'],heaven:['丁','己','癸'],deity:[deity]}})),{text:'死门加太阴',fields:{currentDoor:['死门'],deity:['太阴']}}],
};
/** 余书MD跨页059—060，印117—119页；各项内的配法是“或”。 */
export function fiveFake(name:string,p:Partial<ChartPalace>,chiefStar?:string):RuleResult {
 const variants=(fiveFakeSpecs[name]||[]).map((branch,i):RuleResult=>{
  const values=Object.entries(branch.fields).map(([field,expected])=>{
   const value=p[field as Field];return value?expected!.includes(value):null;
  });
  // 余书总序“九宫安九星为直符”：天盘直符取本盘值符星，非八神同名神。
  if(branch.chief)values.push(p.currentStar&&chiefStar?p.currentStar===chiefStar:null);
  const status:Status=values.includes(false)?'not_matched':values.includes(null)?'unknown':'matched';
  return {ruleId:`five-fake:${name}:${i+1}`,name:branch.text,palaceId:p.id??null,status,conditions:[
   {input:branch.text,value:`天${p.heaven||'缺'}／${p.currentDoor||'缺门'}／${p.deity||'缺神'}`,
    reason:branch.chief?`本宫天盘星${p.currentStar||'缺'}；本盘值符星${chiefStar||'缺'}。使用九星身份，不用八神值符替代。`:'同宫主干、八门和八神逐项比较；此配法未要求的成员不额外限制。'},
  ]};
 });
 const status:Status=p.id===5?'not_applicable':!p.id||!Number.isInteger(p.id)||p.id<1||p.id>9?'unknown':variants.some(v=>v.status==='matched')?'matched':variants.some(v=>v.status==='unknown')?'unknown':'not_matched';
 return {ruleId:`rule:${name}`,name,palaceId:p.id??null,status,
  conditions:variants.map(v=>({input:v.name,value:v.status,reason:v.conditions[0].reason})),variants};
}

const uses:Record<string,string>={天假:'原书用于陈事、请求、晋见、应试等事项。',地假:'原书用于潜藏、埋伏、避难与侦察等事项。',人假:'原书用于捕捉逃亡者。',神假:'原书用于埋葬、祭祀、安神位等事项。',鬼假:'原书用于安民、祭祀等事项。'};
export const fiveFakeHelp:Record<string,TermFunction>=Object.fromEntries(Object.entries(fiveFakeSpecs).map(([name,branches])=>[name,{
 role:`${name}是五假之一。${uses[name]}`,
 usage:`逐项核对同一宫位，满足任一配法就成立：${branches.map(b=>b.text).join('；')}。`,
 limit:'只确认同宫组合；与其他成立的格局一起看，不用一个格名替代具体事项判断。',
 source:'余胜唐《奇门遁甲开运实务》MD PDF spread 059—060，印117—119页五假段；直符星身份见总序跨页011、印20页“九宫安九星为直符”。',
 uses:[uses[name],'现代教学：先找实际成员，再比较同宫其他条件。'],
 conditions:branches.map(b=>b.text),examples:[name==='天假'?'景门与九天同宫，即使天盘是庚，也符合原书第二配法。':name==='神假'?'惊门与本盘值符星同宫，符合第四配法；只有八神值符不算这条。':name==='地假'?'杜门与九地同宫，符合第四配法；杜门与太阴同宫还须天盘丁己癸之一。':name==='人假'?'伤门与六合同宫，符合第二配法；只见六合而没有伤门不算。':'死门与太阴同宫，符合第四配法；只有寄丁不替代主干条件。'],
 distinctions:['五假是五项具体组合，不是三诈前附记中以吉凶关系命名的天假、地假、人假。','不是九遁，也不把五假统一加上某一种五行。'],
}]));
