import type {ComponentId,FitTier} from './model';
import {pairRules} from './pairRules';

export interface RuleOwnership {id:string;owner:ComponentId|'time'|'outer';source:string;condition:string;counterEvidence:string;targets:string[];effect:string;}
/** Source rules and product mappings are separate. These are the sole numeric owners. */
export const ruleOwnership:RuleOwnership[]=[
 {id:'purpose-door',owner:'door',source:'余95—98页及已核用途专章；本地用途矩阵',condition:'实际门、本次事项和行动阶段',counterEvidence:'具体用途不符不得套专项',targets:['door'],effect:'事项适配'},
 {id:'door-pressure',owner:'door',source:'余88页；195页完整实例例外',condition:'门克实际宫；例外须整组匹配',counterEvidence:'宫克门不是门迫',targets:['door','dependent formations'],effect:'门失效及其依赖失效，不再另罚'},
 {id:'door-state',owner:'door',source:'余98、131—132页',condition:'宫制门、门伏吟或反吟及得奇条件',counterEvidence:'不连续乘多个折损',targets:['door'],effect:'最终门档'},
 {id:'stem-general',owner:'stems',source:'余143页通用干分类；155、158等页专题符首',condition:'主干、地盘干、本旬身份及适用事项',counterEvidence:'专题不适用退回通用；不能将全部六仪当甲',targets:['heaven','earth'],effect:'无适用干对时的有据通用判断'},
 {id:'stem-bound',owner:'stems',source:'余130—131页；本书实际主干刑墓表',condition:'天盘主干在真实宫位受刑墓',counterEvidence:'地盘同名干、寄干、格名中的墓字不能代替此条件',targets:['heaven'],effect:'天盘助力受制；同一天盘主干只计一次'},
 {id:'stem-position',owner:'stems',source:'余115—116页三奇升殿与得使',condition:'具体三奇与实际宫位',counterEvidence:'不覆盖已成立的不利干对；不在吉格再加分',targets:['heaven'],effect:'明确得位增强'},
 {id:'star-class-season',owner:'star',source:'余102—103页及明确推荐星的专题',condition:'既定星类、本次用途与九星月令',counterEvidence:'不能将九星月令表套十干；旺不自动当吉',targets:['star'],effect:'星的实际适配档'},
 {id:'star-repeat',owner:'star',source:'余131—132页星伏反吟及得奇条件',condition:'星的真实落宫与本位',counterEvidence:'不重复扣同一个最终星档',targets:['star'],effect:'星的实际制约'},
 {id:'deity-use',owner:'deity',source:'余90—91、143页；费17、29页同位与制化',condition:'实际神、事项、主客、季节及有效门奇',counterEvidence:'不移植十二天将属性；制化中平不作吉神金项',targets:['deity'],effect:'神的用途与制化'},
 {id:'extra-formation',owner:'formation',source:'余116—125页；已核同宫配方',condition:'完整同宫组合及新增作用',counterEvidence:'干对别名、已计得使、仅重复门条件不得再计',targets:['patterns'],effect:'新增正向配合，最高一项'},
 ...pairRules.map(r=>({id:r.id,owner:'stems' as const,source:'余胜唐《奇门遁甲开运实务》印'+r.page+'页；已核81干对',condition:r.pair+'；'+r.mode+'；'+r.topics.join('/')+'；'+r.meaning,counterEvidence:'须逐分支检查角色、用途、门星、旬限、刑墓及对象；作者异说不叠加',targets:['heaven','earth'],effect:r.name})),
 ...[['tianfuTime','天辅时','增强已有支持，上限20'],['fiveNotMeet','五不遇时','核心乘0.8'],['fiveYellow','紫白五黄','核心乘0.6'],['darkArrow','五黄对宫暗箭','核心乘0.8']].map(([id,name,effect])=>({id,owner:'time' as const,source:'余145页'+name+'方向与幅度；有界函数及系数为v3产品参数',condition:name+'的已核实际条件',counterEvidence:'不在分项预扣；五黄与对宫暗箭同宫互斥',targets:['core'],effect})),
 {id:'outer',owner:'outer',source:'两书天三门、地四户、地私门；本局实际外圈排法',condition:'核心已可用；同一实际支位每类2、最高6',counterEvidence:'跨支不拼；不解除限制；不补足不足60的核心',targets:['monthGeneral','jianchu','heavenGeneral'],effect:'有界增强，上限为该支命中数值'}
];
export const pairTier={good:1,partial:.75,neutral:.5,adverse:.25,severe:0} satisfies Record<string,FitTier>;
export const genericDoorTier:Record<string,FitTier>={开门:.75,休门:.75,生门:.75,景门:.5,杜门:.25,伤门:.25,惊门:.25,死门:.25};
export function formationKey(name:string){
 const s=name.replace(/〔[^〕]*〕/g,'').replace(/[\s·]/g,'');
 if(/青龙[返回]首|龙返首/.test(s))return '青龙返首';
 if(/飞鸟跌穴|鸟跌穴/.test(s))return '飞鸟跌穴';
 return s;
}
