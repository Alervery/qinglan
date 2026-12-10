import {focusFor,type PurposeId,type PurposeVariant} from './purposes.mjs';
const generic:Record<string,number>={开门:32,休门:32,生门:32,景门:24,杜门:12,伤门:4,惊门:4,死门:0};
interface DoorMatrix {id:string;author:string;pages:string;values:Record<string,number>;suitable:string[];unsuitable:string[];condition:string;mapping?:string;}
/** Every topic has an explicit source override. Unmentioned cells retain a labelled
 * general classification, never pretend to be a verified topic-specific neutral. */
/** Active default matrices; detailed rows are exported through purposeDoorRule. */
export const doorMatrices=Object.fromEntries((['wealth','debt','hunting','career','exam','relationship','cooperation','health','travel','legal','lost','home','games','other'] as PurposeId[]).map(key=>{
 const f=focusFor(key,'general');
 return [key,{id:'local-focus-v23:'+key,author:'两书与笔记分项取用',pages:f.pages,values:{...generic,...Object.fromEntries(f.usable.map(d=>[d,36])),...Object.fromEntries(f.preferred.map(d=>[d,40]))},suitable:[...f.preferred,...f.usable],unsuitable:[],condition:f.note}];
})) as unknown as Record<PurposeId,DoorMatrix>;
export function purposeDoorRule(purpose:PurposeId|undefined,variant:PurposeVariant|undefined,door:string){
 const key=purpose||'other',detail=focusFor(key,variant||'general');
 const preferred=detail.preferred.includes(door),usable=detail.usable.includes(door);
 const tier=preferred?'专项重点':usable?'专项可用':'通常门性';
 const values={...generic,...Object.fromEntries(detail.usable.map(d=>[d,36])),...Object.fromEntries(detail.preferred.map(d=>[d,40]))};
 const value=values[door]??null;
 return {id:'local-focus-v23:'+key+':'+detail.id,author:'两书与笔记分项取用',pages:detail.pages,key,values,value,tier,
  suitable:[...detail.preferred,...detail.usable],unsuitable:[] as string[],condition:detail.note,genericFallback:!preferred&&!usable,
  explanation:door+'为'+tier+'，门内'+(value===null?'未定':value/40*100)+'分×40%。'+detail.note+'数字为程序分层；得奇及其他配合另项计算。'};
}

export function topicSupports(purpose:PurposeId|undefined,variant:PurposeVariant='general'){
 if(variant==='overview'||variant==='stock')return null;
 if(purpose==='wealth'&&!['trade','shopping','debt'].includes(variant))return null;
 if(purpose==='lost'||purpose==='other'||purpose==='wealth'&&variant==='wait_payment')return null;
 if(purpose==='wealth'&&variant==='debt'||purpose==='debt')return {page:'188',xunSupport:true,stars:[]};
 const page=purpose==='wealth'?'158':purpose==='cooperation'?(variant==='general'?'158':null):purpose==='exam'&&variant==='general'||purpose==='career'&&variant==='interview'?'170':purpose==='health'&&variant==='general'?'155':purpose==='games'&&variant==='general'?'176':purpose==='relationship'&&variant==='ceremony'?'182':purpose==='home'&&variant==='general'?'190':null;
 return page?{page,xunSupport:true,stars:purpose==='relationship'?['天辅','天心','天冲','天任','天英']:['天辅','天心','天冲','天任']}:null;
}
