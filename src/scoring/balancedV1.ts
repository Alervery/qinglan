import type {ScoreFacts,ScoreCalculation} from './core.mjs';
import {scoreFacts} from './score';
import {yuEarthHeaven,yuStarDoor,type YuGrade} from '../yuThreeCombinations';
import {effectivePurpose} from './purposes.mjs';
import {fiveNotMeet} from '../fiveNotMeet';
import {outerSupport} from './outer';
const goodGods=new Set(['值符','太阴','六合','九天','九地']);
const topStars=new Set(['天辅','天心','天禽']),goodStars=new Set(['天冲','天任']);
const clamp=(x:number)=>Math.max(0,Math.min(100,Math.round(x*10)/10));
/** New product conversion of Yu's 40/20/10/10/10/10 proportions.
 * The author gives proportions and a 50-point lower bound, not an
 * arithmetic value for each door, star state, or conflicting condition. */
export function balancedScore(f:ScoreFacts,options:{fivePalace:number|null;combined?:YuGrade|null;yuFormations?:string[]}):ScoreCalculation{
 const legacy=scoreFacts(f),log:ScoreCalculation['log']=[],caps:ScoreCalculation['caps']=[];
 const add=(id:string,delta:number,reason:string)=>log.push({id,delta,reason});
 const cap=(id:string,max:number,reason:string)=>caps.push({id,max,reason});
 const purpose=effectivePurpose(f.purpose,f.variant),preferred=purpose.doors.includes(f.door);
 const threeDoor=['开门','休门','生门'].includes(f.door);
 add('base',0,'按已成立的条件计分，不预置50分。');
 // Yu's p146 first classifies the door itself. A purpose mapping from Fei
 // must not turn a traditionally adverse door into Yu's forty-point good door.
 const doorPoints=threeDoor?(preferred?40:32):f.door==='景门'?(preferred?25:18):f.door==='杜门'?10:['伤门','惊门'].includes(f.door)?5:0;
 add('door',doorPoints,f.door+(threeDoor?'是余书三吉门，本宫八门项得'+doorPoints+'分。':f.door==='景门'?'是余书中吉门。':'按余书八门本义计分。')+(preferred?'本次事项也取用此门。':'本次事项另看取用门。'));
 const skyGood='甲乙丙丁戊'.includes(f.sky);
 add('sky',skyGood?20:0,'天盘主干'+f.sky+'；按余书印143页天盘吉干分组读取。');
 const earthGood='甲乙丙丁戊'.includes(f.earth);
 add('earth',earthGood?10:0,'地盘'+f.earth+'；与天盘分开读取。');
 add('deity',goodGods.has(f.deity)?10:0,
  goodGods.has(f.deity)?f.deity+'属于余书明列的五吉神。':f.deity+'未领取余书五吉神的10分；神名与作者盘式分别看。');
 const best=topStars.has(f.star)?10:goodStars.has(f.star)?7:['天英','天柱'].includes(f.star)?3:0;
 const star=['旺','相'].includes(f.starState)?best:['休','废','囚'].includes(f.starState)?Math.round(best*.5):best;
 add('star',star,f.star+'在本月为'+f.starState+'；按九星类别与当前月令读。');
 // The shared six-pair 得使 predicate follows the Fei/verse branch. Yu's
 // revised placement reading stays in the separate author event record.
 const formations=[...new Set([...f.escapes,...f.deceptions,...(options.yuFormations||[])])];
 const bonus=formations.some(x=>f.escapes.includes(x)||(options.yuFormations||[]).includes(x))?10:formations.length?8:0;
 add('namedPositive',bonus,formations.length?'同宫命中'+formations.join('、')+'；已成立的吉格只领取一次。':'本宫未命中已接入的余书吉格、三诈或三遁。');
 const pair=yuEarthHeaven(f.sky,f.earth);
 if(pair.grade==='凶')add('namedPair',-5,'余书天地表把天'+f.sky+'加地'+f.earth+'列为凶，作为组合制约。');
 if(f.limits.includes('门迫')){add('doorPalace',-8,f.door+'克本宫，门迫限制此事。');cap('doorPressure',49,'余书印88页：吉门克宫，吉事不成；凶门克宫更须避用。');}
 else if(f.limits.includes('宫制门'))add('doorPalace',-3,'宫克门，门的作用受制。');
 if(f.doorFan||f.doorFu){add('stasis',f.doorFan?-8:-5,f.door+(f.doorFan?'反吟':'伏吟')+'，用门受限。');cap(f.doorFan?'doorFan':'doorFu',49,'余书印88页将吉门逢伏反吟列为凶。');}
 else if(f.starFan||f.starFu)add('stasis',-4,f.star+(f.starFan?'反吟':'伏吟')+'，本次推进宜缓。');
 if(f.strikes.length||f.tombA.length){add('bound',-6,'主干或寄干实际命中击刑／入墓，须核作用对象。');cap('punishmentTomb',49,'三奇或六仪受制，不能以同宫吉名覆盖。');}
 const voidBranches=[...new Set(f.limits.filter(v=>/空支/.test(v)).flatMap(v=>[...v.slice(3)]))];
 if(voidBranches.length)add('void',-3,'本宫所含'+voidBranches.join('')+'支逢空，按实际支位检查。');
 add('role',0,f.actor==='unknown'?'本次主客待定。':(f.actor==='client'?'主动客方':'守待主方')+'；费书星宫克向另作角色参考，不并入余书六项比例。');
 if(f.actor==='unknown')cap('unknownRole',59,'本次主动或守待未确定，待确认后再用作择方。');
 if(options.fivePalace===f.id){add('fiveYellow',-40,'余书印145页：本宫五黄扣40分。');}
 const opposite:Record<number,number>={1:9,9:1,2:8,8:2,3:7,7:3,4:6,6:4};
 if(options.fivePalace!==null&&opposite[options.fivePalace]===f.id)add('darkArrow',-20,'余书印145页：本宫在五黄对宫，暗箭扣20分。');
 // Keep the historical, explicit day/hour test only when its full pair matches.
 const isFiveNotMeet=fiveNotMeet(f.dayStem,f.hour[0]).matched;
 if(isFiveNotMeet)add('fiveNotMeet',-20,'余书印145页：本时五不遇时条件成立，扣20分。');
 const table=yuStarDoor(f.star,f.door,{repeated:f.starFu||f.starFan||f.doorFu||f.doorFan,doorControlsPalace:f.limits.includes('门迫')});
 const severe=f.limits.includes('门迫')||f.doorFu||f.doorFan||f.strikes.length>0||f.tombA.length>0||isFiveNotMeet||options.fivePalace===f.id||options.fivePalace!==null&&opposite[options.fivePalace]===f.id;
 const current=log.reduce((sum,x)=>sum+x.delta,0);
 if(options.combined==='小凶')cap('authorCombined',49,'余书印89页三项合断为小凶；本次不列为可用。');
 if(options.combined==='中吉')cap('authorCombined',79,'余书印88—89页三项合断为中吉；不直接称大吉。');
 if(f.actor!=='unknown'&&!severe&&preferred&&options.combined==='大吉')
  add('authorSynthesis',Math.max(0,80-current),'余书印88页三项合断大吉；分数对应80分可用档。');
 else if(f.actor!=='unknown'&&!severe&&preferred&&options.combined==='中吉')
  add('authorSynthesis',Math.max(0,60-current),'余书印88—89页三项合断中吉；分数对应六七十分可用档。');
 else if(f.actor!=='unknown'&&!severe&&options.combined!== '小凶'&&preferred&&threeDoor&&pair.grade!=='凶'&&['大吉','吉'].includes(table.grade||''))
  add('doorUse',Math.max(0,60-current),'余书印116、145页：三吉门到、未受本局强制约，可供本次事项择用；将分数接到60分可用档。');
 const outer=outerSupport(f,!severe&&preferred&&threeDoor&&'乙丙丁'.includes(f.sky)&&f.actor!=='unknown');
 add('outer',outer.score,outer.reason);
 const raw=log.reduce((sum,x)=>sum+x.delta,0),upper=Math.min(100,...caps.map(x=>x.max));
 return {...legacy,score:clamp(Math.min(raw,upper)),raw,upper,log,caps,profile:'yu-gate-v1.2',decisionVersion:'yu-gate-v1.2',
  outerAllowed:outer.score>0,outerDetails:outer.candidates.map(b=>({branch:b.branch,tian:b.tian,di:b.di,private:b.private})),sensitivity:{rawWithoutOuter:raw-outer.score},
  sourceCompleteness:'余书印145页六项主分；同支外圈另加0—6分，采用盘面排法。内部换分为本程序设定，费书异说另列。'};
}
