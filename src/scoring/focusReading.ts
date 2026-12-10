import {focusFor,type PurposeId,type PurposeVariant} from './purposes.mjs';
import type {ScoreFacts,ScoreCalculation} from './core.mjs';
export interface FocusRow {facts:ScoreFacts;calculation:ScoreCalculation<number|null>;}
export interface FocusReading {name:string;lead:string;details:string[];palaceIds:number[];primary:string[];auxiliary:string[];source:string;}
const elements:Record<number,string>={1:'水',2:'土',3:'木',4:'木',5:'土',6:'金',7:'金',8:'土',9:'火'};
const generates:Record<string,string>={木:'火',火:'土',土:'金',金:'水',水:'木'};
const controls:Record<string,string>={木:'土',土:'水',水:'火',火:'金',金:'木'};
const matches=(f:ScoreFacts,key:string)=>[f.door,f.star,f.deity,f.sky].includes(key);
function condition(row:FocusRow){
 const f=row.facts,a=row.calculation.assessment;
 const constraints=[...f.limits.filter(s=>!s.includes('空支')),...(f.doorFu?['门伏吟']:[]),...(f.doorFan?['门反吟']:[]),...(f.strikes.some(x=>!x.resident)?['主干击刑']:[]),...(f.tombA.some(x=>x.role==='主干')?['主干入墓']:[])];
 const adverse=a?.pairEvaluations?.[0];if(adverse&&['adverse','severe'].includes(adverse.outcome))constraints.push(adverse.name);
 for(const [id,name] of [['fiveYellow','五黄'],['darkArrow','暗箭'],['fiveNotMeet','五不遇时']])if(row.calculation.log.some(x=>x.id===id))constraints.push(name);
 const good=a?.formations.filter(g=>g.effective>0).map(g=>g.name.replace(/〔[^〕]*〕/g,''))||[];
 return constraints.length?'受'+[...new Set(constraints)].slice(0,2).join('、')+'制约':good.length?'有'+good[0]+'配合':'还须合看星神与干对';
}
export function buildFocusReading(rows:FocusRow[],purpose:PurposeId,variant:PurposeVariant='general'):FocusReading{
 const native=rows[0]?.calculation.native;
 if(native){const focus=native.analysis.focus;return {name:native.analysis.purposeName,lead:focus.length?'本次重点：'+focus.join('、')+'。':native.analysis.overall,details:focus,palaceIds:[],primary:focus,auxiliary:[],source:native.analysis.source};}
 const focus=focusFor(purpose,variant),selected=rows.filter(r=>focus.primary.some(key=>matches(r.facts,key)));
 const details=focus.primary.map(key=>{
  const found=rows.filter(r=>matches(r.facts,key));
  return found.length?key+'在'+found.map(r=>r.facts.direction+'，'+condition(r)).join('；'):key+'在本次外八宫资料中未见落点';
 });
 const source=focus.pages+'；'+focus.note;
 let lead=details.length?'先看'+details.slice(0,2).join('；')+'。':focus.note;
 if(purpose==='relationship'&&variant!=='separation'){
  const a=rows.find(r=>r.facts.sky==='乙'),b=rows.find(r=>r.facts.sky==='庚');
  if(a&&b){
   const x=elements[a.facts.id],y=elements[b.facts.id];
   const relation=x===y?'双方宫位比和':generates[x]===y?'乙方宫生庚方宫':generates[y]===x?'庚方宫生乙方宫':controls[x]===y?'乙方宫克庚方宫':'庚方宫克乙方宫';
   lead=relation+'；'+condition(a)+'，'+condition(b)+'。';details.unshift(relation+'。双方状态和六合助力须合看，不能以别宫高分代替关系判断。');
  }else lead='先看乙庚双方关系；'+(!a?'乙':'庚')+'在本次外八宫主干中未见，暂不能合断双方关系。';
 }
 if(purpose==='wealth'&&variant==='debt'){
  const hurt=selected.find(r=>r.facts.door==='伤门');
  if(hurt&&!/[乙丙丁戊]/.test(hurt.facts.sky+hurt.facts.earth)&&hurt.facts.sky!==hurt.facts.xunStem&&hurt.facts.earth!==hurt.facts.xunStem){lead+='伤门缺少三奇或吉干相助。';details.push('伤门用途分保留，相助条件不足，不直接断款项能收回。');}
 }
 if(purpose==='lost'&&variant==='person')lead='先看六合及对象身份；费书这条限于小孩走失，不据盘面推断人的真实位置。';
 if(purpose==='lost'&&variant==='theft')lead='先分捕盗口径：费书取杜门，余书捉人取惊门；两支分别阅读。';
 if(purpose==='health')lead='本次看传统用事条件；'+(variant==='general'?'生门为重点，开门、休门亦佳。':variant==='overview'?'综合看求医休养，不代选具体行动。':'休养与求诊分开。')+'医疗安排听取医生意见。';
 if(purpose==='wealth'&&variant==='stock')lead+='本项看财利与交易条件，不区分买入卖出。';
 return {name:focus.name,lead,details,palaceIds:[...new Set(selected.map(r=>r.facts.id))],primary:focus.primary,auxiliary:focus.auxiliary,source};
}
