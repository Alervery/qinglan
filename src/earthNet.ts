import type {ChartPalace,RuleResult,Status} from './domain';
import type {TermFunction} from './termFunctions';
const hiddenJia:Record<string,string>={甲子:'戊',甲戌:'己',甲申:'庚',甲午:'辛',甲辰:'壬',甲寅:'癸'};
export function netHourStem(hour:string|undefined){
 if(!hour)return undefined;
 const a='甲乙丙丁戊己庚辛壬癸'.indexOf(hour[0]),b='子丑寅卯辰巳午未申酉戌亥'.indexOf(hour[1]);
 if(hour.length!==2||a<0||b<0||a%2!==b%2)return undefined;
 return hour[0]==='甲'?hiddenJia[hour]:'乙丙丁戊己庚辛壬癸'.includes(hour[0])?hour[0]:undefined;
}
/** 余书MD跨页067，印133页：天盘壬仪，地盘用时干。 */
export function earthNet(p:Partial<ChartPalace>,hour?:string):RuleResult {
 const stem=netHourStem(hour);
 const status:Status=p.id===5?'not_applicable':!p.id||!Number.isInteger(p.id)||p.id<1||p.id>9?'unknown':p.heaven&&p.heaven!=='壬'?'not_matched':!p.heaven||!p.earth||!stem?'unknown':p.earth===stem?'matched':'not_matched';
 return {ruleId:'pending:地网',name:'地网',palaceId:p.id??null,status,conditions:[
  {input:'天盘壬仪加同宫地盘用时干',value:`天${p.heaven||'缺'}／地${p.earth||'缺'}`,reason:'余书印133页地网遮蔽；只有天盘主壬不够，必须叠到本时干的地盘宫。寄壬不替代主壬。'},
  {input:'本时干的地盘表示',value:`${hour||'缺时柱'} → ${stem||'缺'}`,reason:hour?.[0]==='甲'?'按六甲遁仪表转换本甲时：甲子戊、甲戌己、甲申庚、甲午辛、甲辰壬、甲寅癸。其他柱的甲不参与。':'按当前问事时柱原干比较，不取出生八字的时干。'},
 ]};
}
export const earthNetHelp:TermFunction={role:'地网遮蔽是天盘壬仪叠到地盘用时干所在宫的组合，简称地网。',usage:'先取当前时柱的时干，找到它的地盘宫，再检查该宫天盘主干是否为壬。甲时按该甲所遁六仪表示。',limit:'原书用于出行、用兵的限制条件；不据格名判断现实中必有危险。',source:'余胜唐《奇门遁甲开运实务》MD PDF spread 067，印133页地网遮蔽；笔记N-I294“地网即壬临时干”；六甲转换见笔记N-I010、N-I174。',uses:['原书讨论出行、用兵取用。','与本宫其他事件一起查看。'],conditions:['同宫天盘主干壬，地盘干为当前有效时干。','甲时仅映射该时柱所隐六仪，寄壬不替代主壬。'],examples:['乙时，地盘乙的宫中天盘为壬，地网成立。','甲辰时按甲辰遁壬，天壬地壬成立；甲子时天壬地壬则不成立，须地戊。'],distinctions:['地网遮蔽不是己加壬的地网高张，也不是所有天盘壬落宫都算地网。','天网与地网分别判断，不因名称同属罗网而套用同一条件。']};
