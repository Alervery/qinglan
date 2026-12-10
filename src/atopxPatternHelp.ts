import {atopxPatterns,atopxReferenceName,atopxPatternSource} from './atopxPatterns';
import type {TermFunction} from './termFunctions';

export const atopxPatternHelp:Record<string,TermFunction>=Object.fromEntries(
 atopxPatterns.filter(p=>!p.reuse).map(p=>[atopxReferenceName(p),{
  role:`${p.name}的atopx固定版本程序判式，用来对照同名格局的输入和边界。`,
  usage:`在当前盘读取：${p.condition}。同宫条件不能跨宫拼接，主干不能用寄干替代。`,
  limit:`${p.difference} 仅核源码，不代表原典共识或现实结果；不自动追加五行、吉凶颜色或整宫评分。`,
  source:`atopx/qimen commit 8eb06d007d4a5fcc5352d9054f81469e5f023f45；${atopxPatternSource}；入墓另见plate/finder.go和internal/tables的StemTombPalace。`,
  uses:['比较青岚与该版本的同名判式差别。','逐项查看本盘条件命中、未命中或缺输入的原因。'],
  conditions:[p.condition,p.difference,'缺必要输入为未知；中宫不参与外八宫判式，值符原始中宫另作定位。'],
  examples:[p.example],
  distinctions:['传统格局定义、程序参考判式与本盘命中事件分开。','本参考不重排宫盘，也不替换青岚现有规则或旧快照。'],
 }] as [string,TermFunction]),
);

atopxPatternHelp['三奇配门〔程序参考〕']={
 role:'集中阅读得使的配法；乙奇、丙奇、丁奇是同类子项，不是三套无关事件。',
 usage:'天乙开门、天丙休门、天丁生门任一组同宫，显示三奇配门〔程序参考〕。三奇得使另按费书的六组天地盘干配对判断。',
 limit:'配法归同一词条不等于条件相同；不把乙开等程序组合当作六甲隐仪条件已成立，不推出现实结果。',
 source:'歌诀与六甲教学沿用青岚词典；乙开／丙休／丁生程序条件见atopx固定版本pattern/detect.go。',
 uses:['先识别所读配法，再逐项读实际输入。','把同类三奇子项集中查看，避免重复事件。'],
 conditions:['程序组合要求同宫天盘主干与对应八门。','六甲上下盘配法不能用八门代替地盘隐仪。','缺输入为未知；寄奇不覆盖主奇。'],
 examples:['天乙、开门、地壬：程序组合成立；不能声称六甲隐仪乙奇得使成立。','仅寄乙、天盘主庚，即使有开门也不命中天乙开门子项。'],
 distinctions:['同类归并与判定条件等价是两件事。','三奇得使、庚加三奇、玉女守门的条件分别保留。'],
};
atopxPatternHelp.悖格={
 role:'把相关异名和实际丙庚上下盘条件对齐，避免重复显示。',
 usage:'天庚地丙沿用白入荧，天丙地庚沿用荧入白；原事件详情附atopx悖格子条件和来源。勃格的身份干条件仍独立核对。',
 limit:'同一丙庚组合只显示一次；不能把所有丙庚互加都认作年月日时身份干勃格。',
 source:'青岚白入荧、荧入白与勃格既有词条；atopx固定版本pattern/detect.go的BoGe名称。',
 uses:['按实际干对查同名异式。','阅读一个事件的多个名称与依据。'],
 conditions:['白入荧为天庚地丙，荧入白为天丙地庚。','所选勃格需天丙加地盘年月日时原干；缺身份换算保留未知。'],
 examples:['天丙地庚显示荧入白，并在其详情看到悖格子条件。','若年月日时原干均非庚，不因天丙地庚自动认定身份勃格。'],
 distinctions:['白入荧和荧入白有上下方向，不能互换。','词语悖、勃的关联不自动取消具体配法差别。'],
};

/** Consolidated dictionary entries retain the precise predicates as subentries. */
export function applyAtopxFamilyHelp(target:Record<string,TermFunction>){
 for(const p of atopxPatterns.filter(p=>!p.reuse&&p.dictionaryName)){
  const name=p.dictionaryName!;
  if(['三奇配门〔程序参考〕','悖格','天网四张'].includes(name))continue;
  const reference=atopxPatternHelp[atopxReferenceName(p)];
  const current=target[name]||{...reference,role:`${name}的作用、当前条件与不同配法集中说明。`,usage:'同类归并不改变各配法的成立条件。'};
  const text=`程序对照（${p.name}）：${p.condition}。${p.difference}`;
  current.usage+=' '+text;
  current.conditions=[...new Set([...(current.conditions||[]),text])];
  current.examples=[...new Set([...(current.examples||[]),p.example])];
  current.distinctions=[...new Set([...(current.distinctions||[]),'同一实际条件不重复报事件；条件不同的配法在本词下分别保留，不能互相替换。'])];
  current.source+='；程序对照见atopx固定提交8eb06d0，非新增原典证据。';
  if(['神遁','龙遁'].includes(name)){
   current.usage+=' 这一组与既有词典配法相同，已接入自动检测，沿用本名。';
   current.limit=current.limit.replaceAll('未自动判盘','未统一验收全部异式');
  }
  if(name==='鬼遁')current.usage+=' 乙开九地沿用青岚鬼遁名称；丁杜九地另标atopx异式。';
  if(name==='入墓')current.usage+=' 丙乾六、丁艮八与既有三奇入墓同表，命中归原事件；乙坤二与乙乾六分开，不能整表合并。';
  if(name==='空亡')current.usage+=' 直接复用当前盘voidBranches；每宫只列实际命中的空支，落空亡为同类名称。';
  if(name.startsWith('值符星'))current.usage+=' 只比较值符星原始宫与实际宫；与星伏反吟同时命中时附原事件，中五定位不投影成坤二。';
  target[name]=current;
  // Canvas labels for distinct recipes still open the appropriate subentry.
  target[p.name+'〔atopx异式〕']=reference;
 }
}
