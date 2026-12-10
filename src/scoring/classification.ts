import {purposeCategories} from './purposeTaxonomy.mjs';
import {purposeProfiles,parseClassification,type PurposeClassification} from './purposes.mjs';
import type {ScoreReport} from './runtime';
/** Only short unambiguous shortcuts. Narrative questions go to the configured model. */
export function localClassification(text:string,current?:ScoreReport|null):PurposeClassification|null{
 if(current&&/评分|排名|这些结果|这些方位/.test(text)&&!purposeProfiles.some(p=>p.id!==current.purpose&&p.keywords.some(k=>text.includes(k))))return {purpose:current.purpose,variant:current.variant,actor:current.actor,needsClarification:false,clarification:'',confidence:1};
 if(text.length>24)return null;
 const matches=purposeCategories.flatMap(c=>c.items).flatMap(i=>{
  const hits=i.aliases.filter(k=>text.includes(k));return hits.length?[{...i,length:Math.max(...hits.map(k=>k.length))}]:[];
 }).sort((a,b)=>b.length-a.length);
 if(!matches.length)return null;
 const top=matches[0];if(matches.some(m=>m.length===top.length&&(m.purpose!==top.purpose||m.variant!==top.variant)))return null;
 const {purpose,variant}=top;
 const actor=/守待|等待|等通知|等对方|后应/.test(text)?'master':/主动|出发|去|上门|推进/.test(text)?'client':'unknown';
 return {purpose,variant,actor,needsClarification:false,clarification:'',confidence:.8};
}
export async function classifyQuestion(text:string,infer:(text:string,context:Record<string,unknown>)=>Promise<{text:string}>,current?:ScoreReport|null){
 const local=localClassification(text,current);if(local)return {route:local,source:'local' as const};
 const result=await infer(text,{classificationOnly:true});return {route:parseClassification(result.text),source:'model' as const};
}
/** AI questions always request an AI role decision, independently of mechanical defaults. */
export async function classifyAiQuestion(text:string,infer:(text:string,context:Record<string,unknown>)=>Promise<{text:string}>,previous?:PurposeClassification|null){
 const context:Record<string,unknown>={classificationOnly:true};
 if(previous)context.previousRouting={purpose:previous.purpose,variant:previous.variant,actor:previous.actor};
 const result=await infer(text,context);
 const route=parseClassification(result.text);
 return {route:route.actor==='unknown'&&!route.needsClarification?{...route,needsClarification:true,clarification:'这次你准备主动推进，还是等待对方行动？'}:route,source:'model' as const};
}
