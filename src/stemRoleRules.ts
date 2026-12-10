import type {ChartPalace,RuleResult} from './domain';
export const stemRoleNames=['岁格','月格','日格','时格','伏干','飞干','庚加三奇','勃格'];
export function stemRoleResult(name:string,p:Partial<ChartPalace>,pillars:string[]=[]):RuleResult{
 const base={ruleId:'role:'+name,name,palaceId:p.id??null};
 if(p.id===5)return {...base,status:'not_applicable',conditions:[]};
 const index=['岁格','月格','日格','时格'].indexOf(name);
 const stem=pillars[index<0?2:index]?.[0];
 const known=!!(p.heaven&&p.earth);
 if(name==='勃格'){
  const conditions=['年','月','日','时'].map((role,i)=>({input:`天盘丙加地盘本${role}原干${pillars[i]?.[0]||'缺'}`,value:String(p.heaven==='丙'&&p.earth===pillars[i]?.[0]&&pillars[i]?.[0]!=='甲'),reason:pillars[i]?.[0]==='甲'?'甲的身份换算待核':'原始柱干，不使用时旬六仪代替'}));
  const hit=conditions.some(c=>c.value==='true');
  return {...base,status:known&&hit?'matched':!known||pillars.length!==4||pillars.some(p=>p[0]==='甲')?'unknown':'not_matched',conditions};
 }
 if(name==='庚加三奇')return {...base,status:known?(p.heaven==='庚'&&['乙','丙','丁'].includes(p.earth!)?'matched':'not_matched'):'unknown',conditions:[{input:'同宫天盘庚加地盘乙丙丁之一',value:`天${p.heaven||'缺'}／地${p.earth||'缺'}`,reason:'任一三奇，不要求齐聚；不代替三奇得使'}]};
 const condition=name==='飞干'?`天盘本日日干${stem||'缺'}加地盘庚`:`天盘庚加地盘${index<0?'本日日干':'年月日时'[index]+'干'}${stem||'缺'}`;
 const complete=known&&!!stem&&stem!=='甲';
 const matched=name==='飞干'?p.heaven===stem&&p.earth==='庚':p.heaven==='庚'&&p.earth===stem;
 return {...base,status:complete?(matched?'matched':'not_matched'):'unknown',conditions:[{input:condition,value:`天${p.heaven||'缺'}／地${p.earth||'缺'}`,reason:stem==='甲'?'原始身份干为甲，隐甲换算规则待核；不擅用时旬六仪替换其他柱的甲':!stem?'缺四柱身份输入':'按原始柱干比较，寄干不覆盖主干；教学年、月、日来自参考日期，时柱手选'}]};
}
