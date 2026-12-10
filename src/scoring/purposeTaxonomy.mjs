import {focusFor} from './purposeFocus.mjs';
const item=(purpose,variant,label,aliases=[])=>({purpose,variant,label,aliases});
const overviewPurpose={career:'career',study:'exam',relationship:'relationship',health:'health',travel:'travel',legal:'legal',lost:'lost',home:'home',recreation:'games'};
const category=(id,name,scope,items)=>({id,name,scope,items:overviewPurpose[id]?[item(overviewPurpose[id],'overview',focusFor(overviewPurpose[id],'overview').name),...items]:items});
// Display taxonomy. Entries route to existing local rules; no new score table.
export const purposeCategories=[
 category('finance','求财交易','不选细分时看求财综合；选定行动后，再看股票、买卖、合作或收款的对应条件。',[
  item('wealth','general','求财综合',['求财','赚钱','财运','盈利','收入']),
  item('wealth','stock','股票交易',['股票交易','证券交易','股票','炒股']),
  item('wealth','trade','卖货／做买卖',['卖货','做生意','买卖交易','贸易']),item('wealth','shopping','买货／购物',['购物','买东西','采购','买房']),item('cooperation','general','合作洽谈／签约',['合作','签约','合伙','谈判','合同']),item('cooperation','confidential','保密协商',['密谈','保密协商','秘密协商']),
  item('wealth','debt','催款／收租',['催款','讨债','索债','收租','追欠']),item('wealth','wait_payment','等约定还款',['等约定还款','等还款','等转账','等到账'])]),
 category('career','求职任职','找工作、面试展示、入职赴任按行动阶段区分。',[
  item('career','general','求职／求见',['求职','找工作','求见','求官']),item('career','interview','面试／述职',['面试','述职','工作汇报']),item('career','appointment','入职／赴任',['入职','赴任','上任'])]),
 category('study','学习考试','参加考试与拜师学艺分开；不把学习过程直接当录取结果。',[
  item('exam','general','参加考试',['考试','考研','考公','资格考','升学考']),item('exam','study','拜师／学艺',['拜师','学艺','学习技艺'])]),
 category('relationship','婚恋交往','交往、婚礼用事与关系了结分开。',[
  item('relationship','general','相亲／恋爱',['相亲','恋爱','约会','求偶']),item('relationship','ceremony','订婚／结婚',['订婚','结婚','婚礼']),item('relationship','separation','分手／关系了结',['分手','了结关系'])]),
 category('health','求医休养','只区分求诊与休养，不把盘面当疾病诊断。',[
  item('health','general','求诊／就医',['求医','看病','就医','挂号']),item('health','recovery','出院／休养',['出院','休养','疗养'])]),
 category('travel','出行搬迁','临时出行与搬入新居分开；装修动土放在「营建修造」。',[
  item('travel','general','远行／出差',['远行','出差','旅行','出行']),item('travel','moving','搬家／入宅',['搬家','入宅','移徙','搬迁','入住'])]),
 category('legal','诉讼调解','按想达成的结果区分胜诉、和解、追责或减轻事态。',[
  item('legal','general','争取胜诉',['胜诉','起诉','应诉']),item('legal','settlement','调解／和解',['调解','和解']),item('legal','accountability','要求追责',['追责']),item('legal','mitigation','减轻事态',['减轻处罚','减轻事态'])]),
 category('lost','寻人寻物','遗失、儿童走失与失盗追索分开；儿童条文不推广到所有失联人员。',[
  item('lost','general','寻找失物',['丢东西','找东西','失物','寻物']),item('lost','person','寻找走失儿童',['孩子走失','小孩走失','走失儿童']),item('lost','theft','失盗追索',['失盗','被偷','捕盗'])]),
 category('home','营建修造','装修、动土和工程开工；不把普通居住问题当作施工。',[
  item('home','general','装修／动土开工',['装修','动土','修造','工程开工'])]),
 category('recreation','博戏与竞赛','体育、文赛、博戏和垂钓各用各自条文。',[
  item('games','general','体育比赛',['体育比赛','打球','拳赛','田径']),item('games','literary','文赛',['文赛']),item('games','gambling','博戏',['博戏','赌博','投注']),item('hunting','general','垂钓／捕鱼',['钓鱼','垂钓','捕鱼'])]),
 category('other','其他事项','尚未说明具体行动时，先读综合条件。',[item('other','general','综合观察')])
];
export function canonicalPurposeRoute(purpose,variant='general'){
 if(purpose==='debt')return {purpose:'wealth',variant:'debt'};
 if(purpose==='home'&&variant==='moving')return {purpose:'travel',variant:'moving'};
 return {purpose,variant};
}
export function categoryFor(purpose,variant='general'){
 const route=canonicalPurposeRoute(purpose,variant);
 const found=purposeCategories.find(c=>c.items.some(i=>i.purpose===route.purpose&&i.variant===route.variant));
 if(!found)throw Error('该事项尚未归类');return found;
}
export function taxonomyFocus(item){
 const f=focusFor(item.purpose,item.variant);
 return {primary:f.primary,auxiliary:f.auxiliary,preferred:f.preferred,usable:f.usable,source:f.pages,
  hint:(f.primary.length?'重点看'+f.primary.join('、'):'按本次行动综合看')+'；'+(f.preferred.length?'重点用门：'+f.preferred.join('、'):f.usable.length?'可用门：'+f.usable.join('、'):'不指定唯一适用门')+'。'+f.note};
}
