import {computeChart} from './engine';
import {defaultTimeSettings,resolveTimeInput,type PersonProfileData} from './timeSettingsStore';
import type {TimeEvidence} from './timeBasis';
export type BirthReference={status:'incomplete'|'invalid';hasInput:boolean;message:string;key:string}|{status:'ready';hasInput:true;key:string;pillars:[string,string,string,string];dayMaster:string;dayPolicy:'23'|'00';timeBasis:TimeEvidence;gender:string};
export function birthReference(profile:PersonProfileData,solar=true,dayPolicy:'23'|'00'='23'):BirthReference{
 const key=JSON.stringify([profile.birthDate,profile.birthTime,profile.birthPlace,profile.birthFold,profile.gender,solar,dayPolicy]);
 const hasInput=!!(profile.birthDate||profile.birthTime||profile.birthPlace);
 const missing=[!profile.birthDate&&'出生年月日',!profile.birthTime&&'出生时分',!profile.birthPlace&&'出生地'].filter(Boolean);
 if(missing.length)return {status:'incomplete',hasInput,key,message:'待补全：'+missing.join('、')+'。暂不推算八字与日主。'};
 try{
  const input=resolveTimeInput(0,{...defaultTimeSettings,scene:'birth',birthSolar:solar,birthDayPolicy:dayPolicy},profile);
  const chart=computeChart(input.ms,dayPolicy,input.ms,undefined,input.options);
  return {status:'ready',hasInput:true,key,pillars:chart.pillars as [string,string,string,string],dayMaster:chart.pillars[2][0],dayPolicy,timeBasis:chart.timeBasis!,gender:profile.gender==='male'?'男':profile.gender==='female'?'女':'未填写'};
 }catch(e){return {status:'invalid',hasInput,key,message:(e instanceof Error?e.message:'出生资料无法计算')+'。暂不推算八字与日主。'};}
}
export function birthAiContext(birth:BirthReference){
 if(birth.status!=='ready')return {status:'unavailable' as const,reason:birth.message};
 const [year,month,day,hour]=birth.pillars;
 return {status:'ready' as const,kind:'命主出生八字（独立于当前问事盘）',pillars:{year,month,day,hour},dayMaster:birth.dayMaster,gender:birth.gender,dayPolicy:birth.dayPolicy,timeBasis:birth.timeBasis};
}
