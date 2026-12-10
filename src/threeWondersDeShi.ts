import type {ChartPalace,RuleResult} from './domain';
import type {TermFunction} from './termFunctions';

/** 费秉勋《奇门遁甲新述》印11、31页；烟波歌六甲助记对应六仪。 */
export const deShiPairs=['乙己','乙辛','丙戊','丙庚','丁壬','丁癸'] as const;
export function threeWondersDeShi(p:Partial<ChartPalace>):RuleResult {
 const pair=(p.heaven||'')+(p.earth||'');
 const status=p.id===5?'not_applicable':!p.id||!Number.isInteger(p.id)||p.id<1||p.id>9||!p.heaven||!p.earth?'unknown':(deShiPairs as readonly string[]).includes(pair)?'matched':'not_matched';
 return {ruleId:'pending:三奇得使',name:'三奇得使',palaceId:p.id??null,status,conditions:[
  {input:'同宫天盘主干／地盘干',value:`天${p.heaven||'缺'}／地${p.earth||'缺'}`,reason:'乙配己或辛，丙配戊或庚，丁配壬或癸；上下盘不能交换，寄干不替代主干。'},
  {input:'采用的配法',value:'费秉勋·六组加干得使',reason:'《奇门遁甲新述》印11、31页，知识卡B-R-008；与烟波歌犬马鼠猴龙虎的六甲助记对应。不要求当前旬首与地盘隐甲相同，也不要求特定八门。'},
 ]};
}
export const deShiHelp:TermFunction={
 role:'三奇乙、丙、丁与特定地盘六仪在同一宫配合，称为三奇得使。',
 usage:'读取同一宫的天盘主干和地盘干：乙配己或辛、丙配戊或庚、丁配壬或癸，符合任一组就显示三奇得使。原书用于判断三奇是否得助，再结合具体用事阅读。',
 limit:'得使和其他格局可以同时成立。例如乙加辛既得使，也符合青龙逃走，须一起看。',
 source:'费秉勋《奇门遁甲新述》印11、31页（PDF20、40页），B-R-008；《烟波钓叟歌》“三奇得使诚堪使，六甲遇之非小补；乙逢犬马丙鼠猴，六丁玉女骑龙虎”。qfdk的六组配对与此相同。',
 uses:['原书用来判断三奇与六甲的配合。','阅读本宫得使与刑、墓、迫及其他干格是否并见。'],
 conditions:['同宫天盘乙加地己或辛，天丙加地戊或庚，天丁加地壬或癸。','六仪己辛戊庚壬癸分别对应甲戌、甲午、甲子、甲申、甲辰、甲寅。','不另要求开休生门；只有寄奇、上下颠倒或分在两宫均不算。'],
 examples:['天盘丁、地盘癸同在震三宫，三奇得使成立，门是什么不改变这条配对。','天乙、开门、地壬同宫，不符合这六组配对。'],
 distinctions:['“乙开、丙休、丁生”另称“三奇配门〔程序参考〕”，不再用它判断三奇得使。','余胜唐另按乙临离乾、丙临坎坤、丁临艮巽修订，见A-R014；该说在书籍资料中单列，当前自动判定采用费书六组加干配法。'],
};
