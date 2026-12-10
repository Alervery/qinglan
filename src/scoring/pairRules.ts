import type {ScoreFacts} from './core.mjs';
import catalog from '../../data/pattern-readings.json';
export type PairMode='good'|'bad'|'severe'|'quiet'|'retreat'|'door'|'doorGuard'|'doorRescue'|'star'|'boundGood'|'activeBad'|'role'|'topicGood'|'topicBad'|'topicSevere'|'gradual'|'peace'|'identity'|'context'|'legalRetreat';
export interface PairRule {pair:string;name:string;mode:PairMode;topics:string[];meaning:string;page:number;id:string;}
/** Reviewed against A printed 106–112 original images on 2026-10-25.
 * Each ordered pair has an explicit rule; there is no unlisted-pair neutral default. */
const lines=`
乙乙|日奇伏吟|quiet|*|宜安分守己，主动求名求利不取此格|106
乙丙|奇仪顺遂|star|*|逢吉星利进职，逢凶星有关系不和之意|106
乙丁|奇仪相佐|good|*|文书考试与谋事有助力|106
乙戊|利阴害阳|doorGuard|*|逢凶门或门迫时财事受损，不能只见乙奇就判吉|106
乙己|日奇得使|door|*|吉门有利，凶门反受阻；这条干对不直接替代完整地遁配方|106
乙庚|日奇被刑|bad|*|财务争执与关系分歧，宜先厘清约定|106
乙辛|青龙逃走|severe|*|人员背离、财物流失的限制；主客专项另列|106
乙壬|日奇入地|bad|*|职责与长幼尊卑失序，沟通和官事易生分歧|106
乙癸|华盖逢星|retreat|*|适合隐遁藏形，不把这种用途扩成积极进取的助力|106
丙乙|日月并行|good|*|公私谋事皆有顺遂之意|107
丙丙|月奇悖师|bad|*|文书受阻及财物损耗|107
丙丁|三奇顺遂|topicGood|exam,career,cooperation,legal|考试、贵人文书有助；生门天遁另按完整结构识别|107
丙戊|奇逢重生|good|*|吉从天降、意外收获；不自动扩大成全部旬的飞鸟跌穴|107
丙己|太孛入刑|door|*|吉门转吉，凶门转凶，文书条件必须随门检查|107
丙庚|荧入太白|activeBad|*|门户损耗，宜退避、不宜进击|107
丙辛|日月相会|good|*|谋事有成；病占原文另列，不作医疗安排依据|107
丙壬|火入天罗|activeBad|*|为客不利、徒劳，主动访友取用受阻|107
丙癸|华盖孛师|bad|*|易受暗中干扰；正文不支持总表中的无条件吉分|107
丁乙|星奇日耀|good|*|求谋、进职有助力|107
丁丙|星随月转|topicGood|career|贵人升迁之用；其他事项保留乐极生悲的提醒|107
丁丁|奇入太阴|good|*|文书传送与事务推进有助力|107
丁戊|星奇乘龙|topicGood|career|求官求职、贵人相助|108
丁己|火入勾陈|topicBad|relationship,cooperation,legal|私情引发怨隙，关系和争议事项需防牵连|108
丁庚|玉女刑杀|bad|*|文书不通、谋事难有实效|108
丁辛|朱雀入狱|identity|legal,career|在囚者释囚与任职者失位是相反对象，不能混成一个吉凶|108
丁壬|五神互合|topicGood|career,legal|求职与诉讼公平之用|108
丁癸|朱雀投江|severe|*|文书音信与官事受阻；费书守待用法单列|108
戊乙|青龙入云|door|*|吉门事吉，凶门事凶|108
戊丙|青龙得明|boundGood|*|诸事有利；遇墓、迫、击刑，正向作用失效|108
戊丁|青龙奇星|boundGood|*|求名求职有利；逢墓迫时不取其正向作用|108
戊戊|青龙伏吟|quiet|*|事情闭塞，静守可用，主动推进不取其吉|108
戊己|天门蒙尘|severe|*|公私事务均有阻碍|108
戊庚|青龙持势|bad|*|吉事不吉、凶事更凶，取用偏阻|108
戊辛|青龙相侵|severe|*|财权退失；费书另有吉门生助缓解分支，不冒称余书也这样写|108
戊壬|龙入天牢|bad|*|事务难以突破|109
戊癸|青龙相合|door|*|吉门有招财助力，凶门多有违碍|109
己乙|日入地户|retreat|*|隐遁可用，其他事情平平|109
己丙|火孛地户|bad|*|有相害之意；甲戌旬青龙返首专节另外检查|109
己丁|朱雀入墓|gradual|legal,exam,cooperation|文状先曲后直，遇阻后转折，不能只因名称有墓字便按三奇入墓扣分|109
己戊|明堂从禄|door|*|吉门可成，凶门所为不遂|109
己己|地户逢鬼|severe|*|百事不吉的限制，病占原话仅作出处|109
己庚|刑格返名|activeBad|*|先动者不利，争议事项宜先处理条件|109
己辛|游魂入墓|bad|*|有内在牵累之象，不把格名直接当成实际干入墓|109
己壬|地网高张|topicBad|relationship,legal|涉及私情与关系伤害，不泛套所有现代事项|109
己癸|地刑玄武|topicBad|health,legal|原文限定病讼之忧，不把它当作其他事项的必然灾祸|109
庚乙|太白贪合|activeBad|*|谋事宜退守，主动推进不利|110
庚丙|太白入荧|role|*|为客进利，为主破财，必须分本次行动角色|110
庚丁|亭亭白妖|doorRescue|*|吉门有救，凶门财乖；有救不直接算大吉|110
庚戊|庚戊|bad|*|诸事不利、谋事不成，须防争讼|110
庚己|官伏刑格|topicSevere|legal,career|明确忌诉讼及官事|110
庚庚|太白重刑|bad|*|冲突与官事牵连，不利强行推进|110
庚辛|白虎干格|topicSevere|travel|明确不利远行，其他事项不凭远行条文一概否决|110
庚壬|太白退位|topicBad|travel,lost,relationship|远行与音信往来受阻|110
庚癸|大格反吟|topicBad|travel,lost,legal,health|余书行人不至、官司破财；费书行人至、官司止，原文有差异|110
辛乙|白虎猖狂|severe|*|家事、出行受损的限制；费书休门制化及主客专项另列|110
辛丙|干合孛师|topicBad|legal|讼事因财起争，不把讼事条文泛化成所有交易失败|110
辛丁|狱神得奇|identity|wealth,debt,cooperation,legal|经商有利；在囚者获救需明确对象|110
辛戊|龙虎争强|legalRetreat|*|讼事不利，宜退守，主动不利|110
辛己|入狱自刑|topicBad|career,cooperation,legal|部属背离、冤难伸，重协作及争议问题|110
辛庚|虎逢太白|severe|*|主客双方相残，不能把一方受损当另一方得利|111
辛辛|伏吟天庭|topicBad|legal,career|官讼受累，其他私事不自动套官讼结论|111
辛壬|天庭逢狱|topicBad|relationship,legal|关系争执与诉讼不息|111
辛癸|虎投罗网|bad|*|小人暗中干扰，举事易受牵制|111
壬乙|日入地户|context|relationship|原文男女角色断语不同；不把传统性别断语转成现代用户的固定分数|111
壬丙|天牢伏奇|topicBad|legal|官刑诉讼牵连；其他事项只保留提示|111
壬丁|太阴被狱|context|exam,career,legal|文书牵连与男女角色分支并存，未按用户性别强行赋分|111
壬戊|蛇入天门|context|career,health|事业与生产是不同对象，不以一条性别断语统一评分|111
壬己|天地刑冲|legalRetreat|*|官讼败诉，宜退守，主动推进不利|111
壬庚|太白擒蛇|severe|*|余书纵得奇门亦难有望；费书有刑狱公平分支，分别保留|111
壬辛|白虎犯狱|bad|*|谋事不安，须核实对方信息，防受欺瞒|111
壬壬|蛇入地罗|doorRescue|*|得吉门可化解；费书另要求吉星，不混写成同一条|111
壬癸|阴阳重地|door|*|余书门吉可转吉；费书门吉星凶条件另列|111
癸乙|华盖逢日|peace|*|贵人进禄、常人平安，通用仅取较轻助力|112
癸丙|华盖孛师|good|*|贵人喜事与常人平安顺利，正文偏吉|112
癸丁|螣蛇天矫|severe|*|文书官非有阻；费书主客专项另列|112
癸戊|青龙入地|doorGuard|wealth,debt,cooperation,relationship|财喜婚姻有助，凶门或迫制时正向作用失效|112
癸己|华盖地户|retreat|*|往来音信阻碍，躲避灾难为上，不把退避助力用于催促对方|112
癸庚|太白入网|topicBad|legal|余书讼事不利；费书以暴争讼力平的对象条件另列|112
癸辛|网盖天牢|topicSevere|legal|官讼败诉的限制，不以格名扩成其他事项必败|112
癸壬|天网覆狱|topicBad|relationship|明确不利嫁娶；子嗣原文不作现实断言|112
癸癸|天网四张|topicBad|travel,lost,health,legal|行人音信与病讼有阻；不与天盘任意见癸的网点标识混淆|112
`;
export const pairRules:PairRule[]=lines.trim().split('\n').map(line=>{const [pair,name,mode,topics,meaning,page]=line.split('|');return {pair,name,mode:mode as PairMode,topics:topics.split(','),meaning,page:Number(page),id:'pair-v21:'+pair};});
const rules=new Map(pairRules.map(r=>[r.pair,r]));
const references=new Map(catalog.entries.map(r=>[r.pair,r]));
export interface PairEvaluation {key:string;name:string;ruleId:string;outcome:'good'|'partial'|'neutral'|'adverse'|'severe'|'context'|'notApplicable'|'missing';bonus:number;penalty:number;reason:string;source:string;adopted:'A'|'B';alternatives:string[];dependency:'pair'|'door'|'bound';needs?:string;restriction?:string;}
export function evaluatePair(f:ScoreFacts):PairEvaluation{
 const key=f.sky+f.earth,r=rules.get(key),topic=f.variant==='overview'||f.variant==='stock'?'other':f.purpose==='wealth'?(f.variant==='debt'?'debt':f.variant==='trade'?'wealth':f.variant==='shopping'?'shopping':'other'):f.purpose||'other';
 const a=references.get(key),alternative=a?.readings.find(x=>x.sourceId.endsWith(':B'))?.text;
 const result:PairEvaluation={key,name:r?.name||key,ruleId:r?.id||'pair-missing:'+key,outcome:'missing',bonus:0,penalty:0,reason:r?.meaning||'缺少此有序干对的条件记录',source:r?'余胜唐《奇门遁甲开运实务》印'+r.page+'页；原图A-'+String(Math.floor(r.page/2)+1).padStart(3,'0'):'' ,adopted:'A',alternatives:alternative?['费秉勋十干克应：'+alternative]:[],dependency:'pair'};
 if(!r){result.needs='缺'+key+'有序干对资料';return result;}
 const set=(outcome:PairEvaluation['outcome'],reason?:string)=>{result.outcome=outcome;result.bonus=outcome==='good'?10:outcome==='partial'?5:0;result.penalty=outcome==='severe'?-10:outcome==='adverse'?-5:0;if(reason)result.reason=reason;if(result.adopted==='A'&&['adverse','severe'].includes(outcome)&&['乙庚','乙辛','辛乙','丁癸','癸丁'].includes(key))result.restriction='余书印126—127页对'+key+'明确列为不宜用事，本次没有采用可解除此限制的专项分支。';if(key==='庚己'&&topic==='legal')result.restriction='余书印110页明确忌诉讼及官事，本次正是该用途。';return result;};
 const goodDoor=['开门','休门','生门','景门'].includes(f.door),mainBound=f.tombA.some(x=>x.role==='主干')||f.strikes.some(x=>!x.resident),pressed=f.limits.includes('门迫')||f.limits.includes('宫制门');
 const confront=['cooperation','legal','games','debt'].includes(topic);
 if(key==='己丙'&&f.xun==='甲戌'&&f.xunStem==='己'){
  result.source='余胜唐《奇门遁甲开运实务》印113页青龙返首甲戌旬专节';result.name='青龙返首〔甲戌旬〕';result.dependency='bound';
  result.alternatives.unshift('余书印109页己丙一般干对为火孛地户；本次有甲戌旬条件，按113页专节读取。');
  return set(mainBound||pressed?'neutral':'good',mainBound||pressed?'甲戌旬己丙结构成立，但刑墓迫制下不取吉格收益。':'甲戌旬己丙满足作者青龙返首专节，不把一般干对凶语直接覆盖专项。');
 }
 // Fei's explicit role passage is a named supplement for confrontational actions;
 // it does not rewrite Yu's general reading or apply to unrelated medical/travel topics.
 if(confront&&['乙辛','丁癸','辛乙','癸丁','丙庚'].includes(key)){
  result.adopted='B';result.source='费秉勋《奇门遁甲新述》印32、38—39页主客专项；用于现代交涉是产品映射';result.alternatives.unshift('余书一般断语：'+r.meaning);
  if(key==='辛乙'&&f.door==='休门')return set('neutral','辛乙遇休门有制化；主客均不领取此条胜负吉分。');
  if(f.actor==='unknown'){result.needs=key+'用于本次交涉须明确主动或守待';return set('context',result.needs);}
  if(['乙辛','丁癸'].includes(key))return set(f.actor==='master'?'neutral':'severe',key+(f.actor==='master'?'按费书为主者无害，不另加吉分。':'按费书不利主动，宜先调整交涉条件。'));
  const favored=key==='丙庚'?'master':'client',currentRole=f.actor==='master'?'守待':'主动推进';
  return set(f.actor===favored?'good':'severe',key+'，本次'+currentRole+(f.actor===favored?'取用有助；仍须合看门奇及同宫制约。':'受制；费书此格偏利'+(favored==='master'?'守待':'主动')+'。'));
 }
 if(!r.topics.includes('*')&&!r.topics.includes(topic))return set('notApplicable',r.meaning+'；此条限定'+r.topics.join('／')+'，本次不套用其专项分。');
 switch(r.mode){
  case 'good':return set('good');case 'bad':return set('adverse');case 'severe':return set('severe');
  case 'quiet':case 'role':if(f.actor==='unknown'){result.needs=key+'需要本次主动或守待身份';return set('context',result.needs);}return set(f.actor===(r.mode==='quiet'?'master':'client')?'good':'adverse');
  case 'retreat':return set(f.actor==='master'?'good':'neutral');
  case 'activeBad':if(f.actor==='unknown'){result.needs=key+'需要明确是否主动推进';return set('context',result.needs);}return set(f.actor==='client'?'adverse':'neutral');
  case 'door':result.dependency='door';return set(goodDoor?'good':'adverse');
  case 'doorRescue':result.dependency='door';return set(goodDoor?'neutral':'adverse');
  case 'doorGuard':result.dependency='door';return set(!goodDoor||pressed?'adverse':key==='癸戊'?'good':'neutral');
  case 'star':return set(['天辅','天禽','天心','天冲','天任'].includes(f.star)?'good':topic==='relationship'?'adverse':'neutral');
  case 'boundGood':result.dependency='bound';return set(mainBound||pressed?'neutral':'good',mainBound||pressed?r.meaning+'；本宫受制，取消此项吉格，不重复扣同一个刑墓迫。':undefined);
  case 'topicGood':return set('good');case 'topicBad':return set('adverse');case 'topicSevere':return set('severe');
  case 'gradual':case 'peace':return set('partial');
  case 'legalRetreat':return set(topic==='legal'||f.actor==='client'?'adverse':'neutral');
  case 'context':return set('notApplicable',r.meaning+'；此处保留原文对象说明，不按性别给现实用户加减分。');
  case 'identity':
   if(key==='辛丁'&&['wealth','debt','cooperation'].includes(topic))return set('good');
   if(f.subjectRole==='detained')return set('good','本次明确为在囚者求释，按该身份取用。');
   if(f.subjectRole==='official')return set(key==='丁辛'?'adverse':'neutral','本次明确为任职者，不能套在囚者获释的吉利分支。');
   if(f.subjectRole==='ordinary')return set('notApplicable','本次不属于该条在囚者或任职者对象，不套其分值。');
   result.needs=key+'须区分在囚求释、任职官务或其他对象';return set('context',result.needs);
 }
}
