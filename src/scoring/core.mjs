/** Explicit engineering discussion policy. Not fitted to book cases or real-world outcomes. */
import {effectivePurpose} from './purposes.mjs';
const gen={木:'火',火:'土',土:'金',金:'水',水:'木'}, ctrl={木:'土',土:'水',水:'火',火:'金',金:'木'};
const doorEl={休门:'水',生门:'土',伤门:'木',杜门:'木',景门:'火',死门:'土',惊门:'金',开门:'金'};
const palaceEl={1:'水',2:'土',3:'木',4:'木',9:'火',6:'金',7:'金',8:'土'};
const excellent=new Set(['天辅','天禽','天心']),smallGood=new Set(['天冲','天任']);
// B printed p34 explicit list only. Day-family alternatives are not silently merged.
const fiveNotMeetList={甲:'庚午',乙:'辛巳',丙:'壬辰',丁:'癸卯',戊:'甲寅',己:'乙丑',庚:'丙子',辛:'丁酉',壬:'戊申',癸:'己未'};
const fiveNotMeetCase=r=>fiveNotMeetList[r.dayStem]===r.hour;
const basePair={乙乙:-4,乙丙:0,乙丁:6,乙庚:-6,乙辛:-8,乙壬:-4,乙癸:0,
丙乙:6,丙丙:-6,丙丁:0,丙戊:8,丙庚:-8,丙辛:0,丙壬:-6,丙癸:-6,
丁乙:4,丁丙:0,丁丁:4,丁戊:3,丁己:-4,丁庚:0,丁辛:0,丁壬:0,丁癸:-6,
戊丙:8,戊丁:3,戊戊:-4,戊己:-6,戊庚:-8,戊壬:-6,
己乙:0,己丙:-3,己丁:0,己己:-6,己庚:0,己辛:0,己壬:-3,己癸:0,
庚乙:-6,庚丙:6,庚戊:-8,庚己:-3,庚庚:-6,庚辛:-6,庚壬:0,庚癸:0,
辛丙:-3,辛丁:8,辛戊:-6,辛己:-3,辛庚:-8,辛辛:-3,辛壬:-6,辛癸:-6,
壬乙:0,壬丙:-3,壬丁:0,壬戊:0,壬己:-4,壬庚:0,壬辛:-8,
癸乙:2,癸丙:0,癸丁:-6,癸己:-3,癸庚:0,癸辛:0,癸壬:0,癸癸:0};
const conditionalPairs=['乙戊','乙己','丙己','庚丁','戊乙','己戊','戊辛','癸戊','壬壬','壬癸','戊癸','辛乙','戊丙','戊丁'];
const weights={base:50,door:{开门:8,生门:8,休门:8,伤门:-4,杜门:-2,景门:0,死门:-8,惊门:-4},
starStrength:{旺:1.5,相:1.25,休:.75,废:.5,囚:.5},
caps:{doorFan:39,doorFu:49,doorPressure:49,punishmentTomb:49,fiveNotMeet:39,badProsperousStar:59,voidAll:59,voidPartial:64,mixedRoleNamed:59}};
const decisions=[
{id:'D00',basis:'费书各门用途不同；三吉门有普通经营参考。所有目的并无统一禁门表',sourcePriority:'无原文证明普通求财只能三吉门；这是本讨论的目的适配选择',engineering:'普通经营首选开休生；其他门仍计算全部条件，但最高59，不能凭通用吉格越过本模型的推荐门槛。追债须另配规则'},
{id:'D01',basis:'费书B-R-007，原文得奇也不可用',sourcePriority:'门反吟不被一般得奇覆盖',engineering:'减8，最高39；数字和推荐阈值自定'},
{id:'D02',basis:'费书门迫定义及吉门被迫限制',sourcePriority:'门迫先于吉门常态推荐',engineering:'减10，最高49；不因分数高翻回推荐'},
{id:'D03',basis:'费书主动/守待与伏吟用途',sourcePriority:'静守之利不直接套主动经营',engineering:'主动时门伏最高49；守待分支减轻，不套主动上限。门/星/同干伏反限制取最重一次'},
{id:'D04',basis:'费书B-R-009和十干表',sourcePriority:'青龙回首遇迫、墓、击刑，不能继续按无条件吉',engineering:'撤销该格正向；同一原因仅在门迫/刑墓项扣一次并执行上限，避免格局再扣。主寄实体分开'},
{id:'D05',basis:'费书B-R-008、014等并存',sourcePriority:'得使不自动消除乙辛等凶格',engineering:'先按主客分支判断；乙辛、丁癸守待不套主动扣项，其他负面组合保留；三奇/得使/三遁/三诈正项取最大，负面组合时取消这组泛化正项'},
{id:'D06',basis:'费书辛乙遇休、开惊制化和主客段',sourcePriority:'具体组合先于不分角色的格名判断',engineering:'辛乙休门改0；开惊时采用客方作用但保留风险，最高59；用兵到经营为现代映射'},
{id:'D07',basis:'费书庚丙为客进利/为主破财',sourcePriority:'角色相反不得共用同一符号分',engineering:'本例客方+6；不声称原书给6'},
{id:'D08',basis:'三奇入墓B表、六仪击刑卡',sourcePriority:'相关实体受制须保留，不能被普通吉项抹除',engineering:'主干刑墓同实体取最重-6；寄干-3，组内取最重，最高49'},
{id:'D09',basis:'费书印34页明列十组日干/完整时柱；日家另有异说不混用',sourcePriority:'仅执行本时家列表，不外推所有时干克日干',engineering:'明列时减10且最高39；此上限数字是工程设定'},
{id:'D10',basis:'原文有旬空对象与作用；整宫处理仍待核',sourcePriority:'不能把含空支宫直接当全宫空亡',engineering:'日/时空支去重，覆盖本宫全部地支-5/上限59，部分-2/上限64；这是保守位置筛选，不是全宫空亡断语'},
{id:'D11',basis:'传统九星等级与月令旺衰',sourcePriority:'不得只奖励吉星旺而忽略凶星旺',engineering:'上吉+4、小吉+2、大凶-4、小凶-2乘状态系数；凶星旺相最高59'},
{id:'D12',basis:'歌诀五阳/五阴取奇及费书星宫主客',sourcePriority:'先定角色，不把每个问事者默认为永久客方',engineering:'主动客星克宫+5、宫克星-5；守待主反向。比和+2。对应盘层取奇的五阳/五阴参考按角色+2或-2，其余0'},
{id:'D13',basis:'费书扩展三门、四户、私门及求法；现代求财用途未单独验证',sourcePriority:'完整同支组合先于整宫混拼；不能抵销主层限制',engineering:'采用费书研究排法；财门+主奇且无门迫/刑墓/门伏反/五不遇时才启用，单支天三门/地四户/地私门各+1，单宫最高3；试验映射'},
{id:'D14',basis:'来源差异与去重要求',sourcePriority:'不把余书乙墓表和费书乙墓表相加',engineering:'主评分固定B口径；A表只作敏感性分析。固定底图不加分；甲长生显示不另罚；八神只在完整同名组合参与'},
{id:'D15',basis:'费书十干表庚戊“百事不可谋为”、壬辛“纵得门亦不能安”、戊己/戊庚等明确限制',sourcePriority:'本次已启用的明确否定不能被普通吉门与星旺抵回优选',engineering:'仅实际负向分支启用受限上限49；不把条文当现实灾祸，不泛化到全部未评干对'},
];
function pairValue(p,r,profile='B'){
 const good=['开门','休门','生门'].includes(r.door),press=r.limits.includes('门迫'),control=r.limits.includes('宫制门');
 const tomb=profile==='B'?r.tombB:r.tombA;
 const ownTomb=tomb.some(x=>x.role===p.role&&(!x.stem||x.stem===p.stem));
 const ownStrike=r.strikes.some(x=>(x.resident?'寄干':'主干')===p.role&&(!x.stem||x.stem===p.stem));
 const impeded=press||ownTomb||ownStrike;
 const key=p.stem+p.earth;
 const purpose=r.purpose||'wealth';
 const generic=new Set(['丙戊','戊丙','丙乙','乙丁','乙辛','丁癸','癸丁','戊己','戊庚','壬辛','庚庚','丙丙','庚戊','乙乙','戊戊','辛辛','辛乙','庚丙',...conditionalPairs.filter(x=>x!=='壬癸')]);
 if(!['wealth','cooperation'].includes(purpose)&&!generic.has(key))return {key,delta:0,reason:'本目的未启用该干对专题解释：只展示原条件，不把未评估当中性',source:p.excerpt,role:p.role,coverage:'reference_only'};
 let v=basePair[key],reason='十干表已启用作用与本次目的的工程映射；具体数字均为工程设定',restricted=false;
 switch(key){
 case '乙辛':case '丁癸':v=r.actor==='client'?basePair[key]:0;reason=r.actor==='master'?'费书主客段为主者不害，撤去主动出击的扣项；不另加吉分':'主动出击受限；未知角色不猜作用';break;
 case '庚丙':v=r.actor==='unknown'?0:r.actor==='master'?-8:6;reason='为客进利、为主破财；未知角色不猜，数值工程';break;
 case '戊戊':v=r.actor==='unknown'?0:r.actor==='master'?4:-4;reason='静守为吉，不直接套用于主动；未知角色只保留结构，不猜作用';break;
 case '乙戊':v=0;restricted=press;reason='保留门逢网迫条件；已计门迫时不因同一原因重复罚该格';break;
 case '乙己':v=r.door==='开门'?8:good?-3:-6;reason='得开门为地遁的具体条件覆盖一般组合标签';break;
 case '丙己':v=good?4:-6;reason='原文吉门得吉、凶门转凶；本模型仍依三吉门分类';break;
 case '庚丁':v=good?-2:-6;reason='门吉有救仅减轻，不直接变大吉';break;
 case '戊乙':v=good?4:-4;reason='门吉事吉、门凶事凶';break;
 case '己戊':v=good?6:-4;reason='门吉谋望遂意、门凶枉劳';break;
 case '戊辛':v=good?2:-6;reason='吉门生助尚可谋为、凶门失财；吉门当作生助为工程近似';break;
 case '癸戊':v=good&&!press&&!control?4:-6;reason='门凶迫制触发反转';break;
 case '壬壬':v=good&&(excellent.has(r.star)||smallGood.has(r.star))?-2:-6;reason='吉门吉星只减轻，不判全消';break;
 case '壬癸':v=good&&!excellent.has(r.star)&&!smallGood.has(r.star)?4:0;reason='按本段门吉星凶反祸福隆作研究映射，非普遍反转';break;
 case '戊癸':v=good?4:-4;reason='吉格者招福/门凶多乖的门类近似，属工程化';break;
 case '辛乙':v=r.door==='休门'?0:r.actor==='unknown'?0:r.actor==='master'?-8:['开门','惊门'].includes(r.door)?4:-4;reason='按本次主客与休水制化分支；十干表泛凶保留风险标记';break;
 case '戊丙':v=impeded?0:8;restricted=impeded;reason=impeded?'本实体遇迫/墓/刑，撤销吉加分；负向只在对应制约项处理一次':'青龙回首结构正向；其他同宫限制及未覆盖口径仍另列';break;
 case '戊丁':restricted=press||ownTomb;v=restricted?0:3;reason='本实体墓迫时取消正向，制约项已计，不在此重复扣分';break;
 }
 if(v===undefined)throw Error('unmapped pair '+key);
 return {key,delta:v,reason,source:p.excerpt,role:p.role,restricted};
}
function calculate(r,profile='B'){
 const purpose=effectivePurpose(r.purpose||'wealth',r.variant||'general');
 const log=[],caps=[];const add=(id,delta,reason)=>log.push({id,delta,reason});const cap=(id,max,reason)=>caps.push({id,max,reason});
 const tomb=profile==='B'?r.tombB:r.tombA;
 add('base',50,'工程基线');
 const purposeFit=purpose.doors.includes(r.door);
 const doorScore=purpose.id==='wealth'&&(r.variant||'general')==='general'?weights.door[r.door]:purposeFit?8:['开门','休门','生门'].includes(r.door)?2:weights.door[r.door];
 add('door',doorScore,purpose.name+'门类适配；依据：'+purpose.source+'；数字工程');
 if(!purposeFit)cap('purposeFit',59,'本次目的适配工程门槛，不是其他门一律凶');
 if(purpose.id!=='wealth'){const theme=Math.max(purpose.stars.includes(r.star)?3:0,purpose.gods.includes(r.deity)&&!r.deceptions.length?2:0);add('purposeTheme',theme,'本目的符号主题适配取最高；八神已进三诈时不再奖励，同一依据不堆加');}
 const pe=palaceEl[r.id],de=doorEl[r.door];
 if(ctrl[de]===pe){add('doorPalace',-10,'门克宫');cap('doorPressure',49,'门迫优先于一般吉门推荐');}
 else if(ctrl[pe]===de)add('doorPalace',-4,'宫克门，非门迫');
 else if(gen[pe]===de)add('doorPalace',3,'宫生门');
 else if(pe===de)add('doorPalace',2,'门宫同类');
 else add('doorPalace',-1,'门生宫，耗泄的工程解释');
 const starBase=excellent.has(r.star)?4:smallGood.has(r.star)?2:['天蓬','天芮'].includes(r.star)?-4:-2;
 add('star',starBase*weights.starStrength[r.starState],'星等级×状态系数；系数为工程');
 if(starBase<0&&['旺','相'].includes(r.starState))cap('badProsperousStar',59,'凶星旺相不被普通正项覆盖');
 const pv=r.patterns.map(p=>pairValue(p,r,profile));
 const main=pv.find(x=>x.role==='主干'),res=pv.find(x=>x.role==='寄干');
 if(pv.some(x=>['庚戊','壬辛','戊己','戊庚'].includes(x.key)&&x.delta<0))cap('explicitNamedLimit',49,'该干格有明确否定，普通吉门/星旺不自动解除；49是工程受限门槛');
 // Resident positive is reference only; negative is half weighted. Worst one per pair group.
 const pairDelta=Math.min(main.delta,res&&res.delta<0?res.delta*.5:main.delta);
 if(main.key==='辛乙')cap('mixedRoleNamed',59,'泛凶与主客段的经营映射未验证，保留风险上限');
 const qi=['乙','丙','丁'].includes(r.sky)?3:0;
 const namedBonus=Math.max(qi,r.deshi.some(x=>x.role==='主干')?4:0,r.deceptions.length?4:0,r.escapes.length?8:0,Math.max(0,pairDelta));
 const negative=pairDelta<0||main.restricted;
 // Avoid counting same-stem stasis separately from fu-yin; non-stasis material warning still retained.
 const stasisPair=['乙乙','戊戊','辛辛'].includes(main.key)&&main.delta<0;
 if(!stasisPair&&pairDelta<0)add('namedPair',pairDelta,'负面组合保留，泛化得奇/得使不得抵销');
 add('namedPositive',negative?0:namedBonus,negative?'本组负面或正向受限，取消泛化正项；制约依赖只计一次，不相加抵销':'三奇/得使/三诈/三遁/正面干格取最大一次');
 const boundPenalty=Math.max(r.strikes.some(x=>!x.resident)?6:r.strikes.length?3:0,tomb.some(x=>x.role==='主干')?6:tomb.length?3:0);
 if(boundPenalty){add('bound',-boundPenalty,'同一组主/寄刑墓取最重，不堆扣');cap('punishmentTomb',49,'实体受制上限，工程保守门槛');}
 const still=Math.max(r.doorFan?8:0,r.doorFu?(r.actor==='master'?3:6):0,r.starFu||r.starFan?3:0,stasisPair?Math.abs(pairDelta):0);
 if(still)add('stasis',-still,'门/星伏反及同干停滞取最大一次');
 if(r.doorFan)cap('doorFan',39,'门反得奇不直接解');
 else if(r.doorFu&&r.actor!=='master')cap('doorFu',49,'本次主动或角色未定，门伏吟采用工程保守上限；不推定永久客方');
 const voidSet=new Set(r.limits.filter(x=>x.startsWith('时空支')||x.startsWith('日空支')).flatMap(x=>[...x.slice(3)]));
 if(voidSet.size){
  const branchCount=r.rawByBranch.length,full=voidSet.size===branchCount;
  add('void',full?-5:-2,'日时同一空支去重；仅位置覆盖保守修正，不宣称全宫空');
  cap(full?'voidAll':'voidPartial',full?59:64,'空支位置保守筛选上限，工程设定');
 }
 if(fiveNotMeetCase(r)){add('fiveNotMeet',-10,'仅费书印34页明列日干/完整时柱');cap('fiveNotMeet',39,'明列五不遇时优先限制');}
 const roleDelta=r.role.starPalace.startsWith('星克宫')?5:r.role.starPalace.startsWith('宫克星')?-5:pe===({天蓬:'水',天芮:'土',天冲:'木',天辅:'木',天禽:'土',天心:'金',天柱:'金',天任:'土',天英:'火'})[r.star]?2:0;
 add('role',r.actor==='unknown'?0:r.actor==='master'?(Math.abs(roleDelta)===5?-roleDelta:roleDelta):roleDelta,'所选主客；原文克向，现代用途映射及数值为工程');
 if(r.actor==='unknown')cap('unknownRole',64,'本次行动角色未明，零为未计入，不是比和/中性；工程保守上限');
 const yang='甲乙丙丁戊'.includes(r.hour[0]);
 const timeRole=r.actor==='unknown'?0:r.actor==='master'?(yang&&qi?-2:!yang&&['乙','丙','丁'].includes(r.earth)?2:0):(yang&&qi?2:!yang&&['乙','丙','丁'].includes(r.earth)?-2:0);
 add('hourRole',timeRole,'只在对应盘层有奇时使用五阳/五阴参考，不把所有阴时判凶');
 const outerAllowed=purpose.scope!=='symbol_study'&&['开门','休门','生门'].includes(r.door)&&r.financeDoor&&qi&&!r.doorFu&&!r.doorFan&&!boundPenalty&&!r.limits.includes('门迫')&&!fiveNotMeetCase(r)&&pairDelta>=0&&!stasisPair;
 const outerDetails=r.rawByBranch.map(b=>({branch:b.branch,tian:['太冲','小吉','从魁'].includes(b.monthGeneral),di:['除','危','定','开'].includes(b.B_jianchuResearch),private:['六合','太阴','太常'].includes(b.B_heavenGeneralResearch)}));
 const outerBonus=outerAllowed?Math.max(...outerDetails.map(x=>+x.tian + +x.di + +x.private)):0;
 add('outer',outerBonus,'采用费书研究分支；同一支最多3，不跨支拼条件；普通经营择方为试验映射，不能抵销上层限制');
 const raw=log.reduce((s,x)=>s+x.delta,0);
 const upper=Math.min(100,...caps.map(x=>x.max));
 const score=Math.round(Math.max(0,Math.min(raw,upper))*10)/10;
 return {score,raw,upper,log,caps,pairDetails:pv,outerAllowed,outerDetails,profile,decisionVersion:'purpose-engineering-v0.8',
 sourceCompleteness:'本版本未启用岁月身份格；完整求财及原文异文未获统一裁决，本值为未校准工程模型',
 sensitivity:{rawWithoutOuter:raw-outerBonus}};
}

export {calculate, decisions, weights};
