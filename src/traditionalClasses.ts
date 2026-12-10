import {deityClassification} from './deityClassification';
import type {ActionRole} from './scoring/chartFacts';
export interface TraditionalClass {kind:'good'|'bad'|'neutral';label:string;note:string;}
export function traditionalClass(name:string,layer?:string,actor?:ActionRole,monthBranch?:string,protectedByWonderDoor=false):TraditionalClass|null{
 if((layer==='heaven'||layer==='earth')&&['乙','丙','丁'].includes(name.replace(/^寄/,'')))return {kind:'good',label:'三奇',note:'乙、丙、丁为三奇；具体作用仍须结合落宫、干对和受制情况。'};
 if(layer==='door'){
  if(['开门','生门','休门'].includes(name))return {kind:'good',label:'吉门',note:'开、生、休为传统三吉门；须结合实际事项和其他条件，不保证结果。'};
  if(['伤门','死门','惊门'].includes(name))return {kind:'bad',label:'凶门',note:'传统凶门分类；捕猎、收尾、诉讼等特定事项仍有各自用途。'};
  if(['景门','杜门'].includes(name))return {kind:'neutral',label:'中平门',note:'本应用采用景、杜中平的学习分类，是否有利用途须按具体事项判断。'};
 }
 if(layer==='star'){
  if(['天辅','天禽','天心','天冲','天任'].includes(name))return {kind:'good',label:['天冲','天任'].includes(name)?'小吉星':'上吉星',note:'依据维基文库《烟波钓叟歌》数字传本：辅禽心上吉，冲任小吉（该页括注）。这是传统分类，不是本局吉凶结论，仍须看旺衰与组合。'};
  if(['天蓬','天芮','天英','天柱'].includes(name))return {kind:'bad',label:['天英','天柱'].includes(name)?'小凶星':'大凶星',note:'依据所选《烟波钓叟歌》传本：蓬芮大凶，英柱小凶；原文随后讨论无气、旺相等条件。不能只凭星名判断本局，不用于诊断或判断生死。'};
 }
 if(layer==='deity'){
  return deityClassification(name,actor,monthBranch,protectedByWonderDoor);
 }
 return null;
}
