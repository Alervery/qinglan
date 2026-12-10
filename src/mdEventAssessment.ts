import type {Chart,ChartPalace,RuleResult} from './domain';
import type {ActionRole} from './scoring/chartFacts';
import {mdEventGroups,evaluateMDGroup} from './mdEventRules';
import {netHourStem} from './earthNet';
import {eventRoleJudgment} from './eventRoleReading';
import {atopxPatterns,evaluateAtopxPattern} from './atopxPatterns';
import {stageAt} from './lifeStages';
import {branchCells} from './extensionRings';

export interface MDEventAssessment {kind:'good'|'bad'|'neutral'|null;label:string;brief:string;source:string;missing:string[];}
const fei='费秉勋《奇门遁甲新述》MD PDF041—043，印32—34页；凶格及吉时吉方段。';
const yu='余胜唐《奇门遁甲开运实务》MD跨页065—067，印128—133页。';
const names:Record<string,string>={'yu-nine-escapes-md':'余胜唐《奇门遁甲开运实务》','fei-nine-escapes-md':'费秉勋《奇门遁甲新述》','faqiao-escapes':'《奇门法窍》'};
const decision=(kind:MDEventAssessment['kind'],brief:string,source:string,missing:string[]=[]):MDEventAssessment=>({kind,label:kind==='good'?'吉':kind==='bad'?'凶':kind==='neutral'?'平':'缺条件',brief,source,missing});
const fields={heaven:'heaven',earth:'earth',door:'currentDoor',deity:'deity',star:'currentStar'} as const;
const labels={heaven:'天盘主干',earth:'地盘干',door:'八门',deity:'八神',star:'九星'};
function nineEscapeAssessment(r:RuleResult,p:ChartPalace,chart:Chart):MDEventAssessment|undefined{
 const family=r.name.replace(/〔[^〕]*〕/g,'');
 if(!r.ruleId.startsWith('atopx:')||!['神遁','鬼遁','虎遁','风遁','云遁'].includes(family))return;
 const definition=atopxPatterns.find(d=>'atopx:'+d.key===r.ruleId);
 if(!definition||evaluateAtopxPattern(definition,p).status!=='matched')return;
 const context={xun:chart.xun,xunStem:chart.xunStem,pillars:chart.pillars,earthXunPalace:chart.palaces.find(p=>p.earth===chart.xunStem)?.id};
 const groups=mdEventGroups.filter(g=>g.name===family);
 for(const g of groups){
  const evaluated=evaluateMDGroup(g,p,context);
  if(evaluated.status==='matched'){
   const branch=evaluated.variants?.find(v=>v.status==='matched');
   return decision('good',`${branch?.name||family}，符合书中吉格配法；逢刑墓、门迫时受制。`,`${names[g.source]||g.source} · ${g.location}。本宫另满足此处完整书证条件，非仅凭程序格名判吉。`);
  }
 }
 const alternatives=groups.flatMap(g=>g.branches.map(b=>{
  const missing:string[]=[];
  for(const field of Object.keys(fields) as (keyof typeof fields)[]){
   const values=b[field];if(field==='star'&&values?.includes('天禽')&&p.residentStem)continue;if(values&&!values.includes(String(p[fields[field]])))missing.push(`${labels[field]}须为${values.join('或')}，本宫为${p[fields[field]]}`);
  }
  if(b.palace&&!b.palace.includes(p.id))missing.push(`须落${b.palace.map(id=>chart.palaces.find(p=>p.id===id)?.name||id+'宫').join('或')}，本宫为${p.name}`);
  return {g,b,missing};
 })).sort((a,b)=>a.missing.length-b.missing.length);
 const closest=alternatives[0];
 return decision(null,`${family}的这组配法还缺对应书证条件，展开查看。`,closest?`${names[closest.g.source]||closest.g.source} · ${closest.g.location}。对照配法：${closest.b.label}。`:'当前本地MD九遁条目。',closest?[`若按这条书中配法：${closest.b.label}。`,...closest.missing,'若保留当前程序的不同配法，还缺允许这些差别的原文，不能只按同名归吉。']:['缺少与当前干、门、神、宫组合相同的MD配法条文。']);
}
/** Only classifies an actual matched result; recognition predicates and authors stay separate. */
export function assessMDEvent(r:RuleResult,chart:Chart,actor:ActionRole='client'):MDEventAssessment|undefined{
 if(r.status!=='matched'||r.palaceId===null)return;
 const p=chart.palaces.find(p=>p.id===r.palaceId);if(!p)return;
 const id=r.ruleId,name=r.name.replace(/〔[^〕]*〕/g,'');
 if(id.startsWith('role:')){
  if(['岁格','月格','日格','时格'].includes(name))return decision('bad',`庚临${name[0]}干，举事受阻，宜慎动。`,fei+'；岁格取本年干的身份条件，另据余书所收《烟波钓叟歌》印18页“又嫌岁月日時逢”，不套费书岁格的固定丙支。');
  if(['伏干','飞干'].includes(name))return decision('bad','日干与庚相加，主客俱受损，宜缓进。',fei+'印33页飞干、伏干：交战主客两伤，伏干尤不利主。');
  if(name==='庚加三奇')return decision('bad','庚临乙、丙、丁，举事受阻，出行用兵宜慎。','余书MD所收《烟波钓叟歌》印18页“六庚謹勿加三奇”；'+fei+'印33页奇格。本项采用歌诀禁用条，不替换余书印130页另一条主客细分。');
  if(name==='勃格')return decision('bad','丙临年、月、日、时干，事情易紊乱，宜先理清内外阻碍。',yu+'印128页悖格：丙加年月日时，吉事不成、凶事更甚；费书MD PDF082“丙为悖兮庚为格”段：“遇悖主纲纪乱，百事为凶”。');
 }
 if(id==='notes-xun:伏逆'||id==='notes-xun:飞悖'){
  if(chart.xun==='甲申'&&chart.xunStem==='庚'){
   const role=eventRoleJudgment(p.heaven==='丙'?'荧入白':'白入荧',p.heaven+p.earth,p.currentDoor,actor);
   if(role)return {kind:role.kind,label:role.label,brief:role.description,source:'笔记N-I132明确另列甲申庚值符的解释；当前正是甲申旬，按实际丙庚上下盘及费书印32页主客条判断。'+role.source,missing:[]};
  }
  return decision('bad','丙与本时旬首相加，事情易紊乱，谋事宜缓。','余胜唐《奇门遁甲开运实务》PDF跨页065右／印128，悖格：丙加直符、直符加丙；吉事不成，凶事更甚。甲申另按其明确主客条读取。');
 }
 if(id==='notes-xun:天乙伏宫'||id==='notes-xun:天乙飞宫'||id==='notes-conflict:战在国')return decision('bad',name==='战在国'?'太白与旬首相加，主客俱不利，宜先理顺内部冲突。':'庚与旬首相加，主客俱不利，求谋宜缓。',yu+'印129页天乙伏宫、兼宫；'+fei+'印33页主客皆不利。战在国按本宫同样的庚与旬首加临结构读取，不由“国”字本身判凶。');
 if(id==='notes-conflict:战在野')return decision('bad','日干与庚相加，主客俱受损，宜缓和外部冲突。',fei+'印33页飞干、伏干主客两伤；《奇门遁甲笔记》N-I149—151的外部冲突定位分别保留。');
 if(id==='pending:地网'&&p.heaven==='壬'&&p.earth===netHourStem(chart.pillars[3]))return decision('bad','壬临地盘用时干，地网遮蔽，不宜出行、用兵。',yu+'印133页地网遮蔽；'+fei+'印33页同式限制。');
 if(id==='atopx:qi-de-shi'&&name==='三奇配门'&&['乙开门','丙休门','丁生门'].includes(p.heaven+p.currentDoor))return decision('good','主奇与吉门同宫，利筹谋用事；逢刑墓、门迫时受制。',fei+'印34页任一三奇与任一开休生相会的吉方条件；本组三个程序对子均满足其干门条件，不改称三奇得使。');
 if(id==='rule:天盘癸天网'){
  const hour=netHourStem(chart.pillars[3]);
  if(p.heaven==='癸'&&hour&&p.earth===hour)return decision('bad','癸临地盘用时干，天网四张，不宜出行、用兵。',yu+'印133页天网四张；'+fei+'印33页同式。只因完整时干组合列凶，不凭网高低定吉凶。');
  return {...decision(null,`癸在${p.name}为网点标识；地盘${p.earth}与用时干${hour||'（缺时柱）'}不同，未构成这条天网四张。`,yu+'印133页；'+fei+'印33页。',hour?[`余、费两书这条要求天盘癸加地盘用时干${hour}；本宫地盘实际为${p.earth}。`,'若按“天盘有癸即为网”的另一注本分支，还缺本宫取用的完整条文；网高低本身不能代替这条判断。']:['缺当前完整时柱，无法确定用时干。']),label:'网点'};
 }
 if(id==='atopx:ru-mu'){
  const tomb:Record<string,number>={乙:6,丙:6,丁:8};
  if(tomb[p.heaven]===p.id)return decision('bad',`${p.heaven}落${p.name}，符合费书三奇入墓表，谋事宜缓。`,fei+'印33页三奇入墓；与青岚另选乙未墓表分开保留，不互相改写。');
  const tombBranch=branchCells.find(branch=>stageAt(p.heaven,branch)==='墓');
  if(tombBranch&&p.branches.includes(tombBranch))return {...decision('neutral',`${p.heaven}以${tombBranch}为墓，${tombBranch}归${p.name}，表示闭藏受制的长生状态。`,'《奇门遁甲笔记》MD N-I063、066、068：十干墓支、四隅归宫及“力量被收住、闭藏、不易发挥”。',[
   `墓位表已明确：${p.heaven}→${tombBranch}→${p.name}，这一步不缺资料。`,
   '此项是六仪的墓态；若要进一步判对所问之事的吉凶，还缺该干的取用对象及相应作用条文。三奇入墓的凶格条不替所有干一律判凶。',
  ]),label:'墓态'};
  return decision(null,`${p.heaven}落${p.name}的这组入墓说法还缺落宫墓表条文。`,fei+'印33页三奇墓表与该程序全干墓表范围不同。',[`缺“天盘${p.heaven}落${p.name}为墓”的作者落宫表条文。`,'书中另有时干入墓的时支表，但它判时柱；还缺把该表用于这里天盘落宫的适用说明，不能仅凭“墓”字替换。']);
 }
 if(id==='atopx:fu-yin'||id==='atopx:fan-yin'){
  if(p.id!==5&&p.currentStar===chart.chiefStar){
   const role=eventRoleJudgment(id==='atopx:fu-yin'?'星伏吟':'星反吟',p.heaven+p.earth,p.currentDoor,actor);
   if(role)return {...role,kind:role.kind,brief:role.description,missing:[]};
  }
  const actual=chart.palaces.find(q=>q.id!==5&&(q.currentStar===chart.chiefStar||chart.chiefStar==='天禽'&&q.residentStem));
  if(p.id===5&&actual)return {...decision('neutral',`中五为原宫索引；值符星${chart.chiefStar}实际在${actual.name}，伏吟按真实星位另列。`,fei+'印33—34页星伏反吟与六甲伏反吟分别定义；原程序中五索引单独作定位，不重复算一个吉凶格。'),label:'定位'};
  return decision(null,'这里只记录值符原宫与落宫索引，还需核实际星位。',fei+'印33—34页星伏反吟与六甲伏反吟分别定义。',['缺少实际值符星所在的外宫记录，无法把原始宫索引转换为真实星位来判断伏吟。']);
 }
 return nineEscapeAssessment(r,p,chart);
}
