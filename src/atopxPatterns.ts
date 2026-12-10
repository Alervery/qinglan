import catalogue from '../data/atopx-patterns.json';
import type {ChartPalace,RuleResult} from './domain';
import {tombTable} from './threeWondersTomb';

export const atopxPatternVersion='atopx-8eb06d0-reference-v5';
export const atopxPatternSource='https://github.com/atopx/qimen/blob/8eb06d007d4a5fcc5352d9054f81469e5f023f45/pattern/detect.go';
export interface ReferencePattern {
 key:string;name:string;kind:'still'|'opposite'|'tomb'|'void'|'palace-controls-door'|'combination'|'pair';
 heaven?:string;earth?:string;doors?:string[];deity?:string;palace?:number;
 pairs?:string[][];reuse?:string;family?:string;dictionaryName?:string;condition:string;difference:string;example:string;
}
export const atopxPatterns=catalogue as ReferencePattern[];
export const atopxReferenceName=(p:ReferencePattern)=>`${p.name}〔atopx参考〕`;
// These are this pinned implementation's facts, not a universal tomb table.
const tombPalaces:Record<string,number>={甲:2,乙:6,丙:6,丁:8,戊:6,己:8,庚:8,辛:4,壬:4,癸:2};
const doorElements:Record<string,string>={休门:'水',生门:'土',伤门:'木',杜门:'木',景门:'火',死门:'土',惊门:'金',开门:'金'};
const controls:Record<string,string>={木:'土',土:'水',水:'火',火:'金',金:'木'};
export interface AtopxContext {chiefOriginalPalace?:number;chiefLandingPalace?:number}

/** Independent reference predicates. Never replace the selected primary rules. */
export function evaluateAtopxPattern(def:ReferencePattern,p:Partial<ChartPalace>,context:AtopxContext={}):RuleResult {
 const conditions:RuleResult['conditions']=[];
 const result=(status:RuleResult['status']):RuleResult=>({
  ruleId:`atopx:${def.key}`,name:atopxReferenceName(def),palaceId:p.id??null,status,conditions,
  basis:{profile:atopxPatternVersion,evidence:'implementation-reference',source:atopxPatternSource},
 });
 if(!p.id||!Number.isInteger(p.id)||p.id<1||p.id>9)return result('unknown');
 const add=(input:string,value:unknown,reason:string)=>conditions.push({input,value:String(value),reason});
 if(def.kind==='still'||def.kind==='opposite'){
  const a=context.chiefOriginalPalace,b=context.chiefLandingPalace;
  if(!a||!b||a<1||a>9||b<1||b>9)return result('unknown');
  // Center is a real raw landing, not automatically projected to 坤二.
  if(p.id!==b)return result('not_applicable');
  const hit=def.kind==='still'?a===b:a!==5&&b!==5&&a+b===10;
  add('值符原始宫→实际落宫',`${a}→${b}`,'仅比较值符原宫与落宫；不等同星、门、干整体伏反吟。');
  add(def.condition,hit,def.difference);
  return result(hit?'matched':'not_matched');
 }
 if(p.id===5)return result('not_applicable');
 let hit=false;
 if(def.kind==='tomb'){
  if(!p.heaven||!tombPalaces[p.heaven])return result('unknown');
  hit=tombPalaces[p.heaven]===p.id;
  add('天盘主干与参考墓宫',`${p.heaven}→${tombPalaces[p.heaven]}；实际${p.id}`,def.difference);
 }else if(def.kind==='void'){
  if(!Array.isArray(p.voidBranches))return result('unknown');
  hit=p.voidBranches.length>0;
  add('本宫实际命中的时旬空支',p.voidBranches.join('、')||'无','按支保留证据，不把同宫另一支也判空，不给整宫定凶。');
 }else if(def.kind==='palace-controls-door'){
  const d=doorElements[p.currentDoor||''];
  if(!d||!p.element||!controls[p.element])return result('unknown');
  hit=controls[p.element]===d;
  add('固定宫五行克门自身五行',`${p.element}→${p.currentDoor}·${d}`,def.difference);
 }else if(def.kind==='pair'){
  if(!p.heaven||!p.earth)return result('unknown');
  hit=(def.pairs||[[def.heaven!,def.earth!]]).some(([a,b])=>p.heaven===a&&p.earth===b);
  add('同宫天盘主干／地盘干',`${p.heaven}／${p.earth}`,def.condition);
 }else{
  if(!p.heaven||!p.currentDoor||(def.earth&&!p.earth)||(def.deity&&!p.deity))return result('unknown');
  const checks:[string,string|undefined,string|undefined][]=[['天盘主干',p.heaven,def.heaven],['同宫八门',p.currentDoor,def.doors?.join('或')]];
  if(def.earth)checks.push(['同宫地盘干',p.earth,def.earth]);
  if(def.deity)checks.push(['同宫八神',p.deity,def.deity]);
  if(def.palace)checks.push(['固定宫号',String(p.id),String(def.palace)]);
  hit=p.heaven===def.heaven&&!!def.doors?.includes(p.currentDoor)&&(!def.earth||p.earth===def.earth)&&(!def.deity||p.deity===def.deity)&&(!def.palace||p.id===def.palace);
  for(const [label,actual,expected] of checks)add(label,actual,`参考要求：${expected}；不以寄干替代主干。`);
 }
 add('判式口径','atopx参考；非已核传统共识',def.difference);
 return result(hit?'matched':'not_matched');
}

/** Only the 16 non-equivalent entries are added; eight existing rules are reused. */
export function atopxSupplementResults(p:Partial<ChartPalace>,context:AtopxContext){
 // PDF-reviewed book recipes already run through mdEventRules. These three
 // incompatible implementation recipes remain in the catalogue for comparison only.
 return atopxPatterns.filter(def=>!def.reuse&&!['feng-dun','yun-dun','hu-dun'].includes(def.key)).map(def=>evaluateAtopxPattern(def,p,context));
}

/** One visible event per existing meaning; retain every sub-predicate for audit. */
export function mergeAtopxResults(primary:RuleResult[],reference:RuleResult[],palace?:Partial<ChartPalace>):RuleResult[]{
 const output=[...primary];
 const attach=(target:RuleResult,variants:RuleResult[])=>{
  const aliases=[...new Set([...(target.aliases||[]),...variants.flatMap(v=>[v.name,...(v.aliases||[])])])];
  return {...target,aliases,variants:[...(target.variants||[]),...variants],conditions:[...target.conditions,...variants.map(v=>({
   input:`归并子条件：${v.name}`,value:v.status,
   reason:v.conditions.map(c=>`${c.input}：${c.value}（${c.reason}）`).join('；'),
  }))]};
 };
 const mergeInto=(name:string,variants:RuleResult[])=>{
  const i=output.findIndex(r=>r.name===name);
  if(i<0)return false;
  output[i]=attach(output[i],variants);return true;
 };
 const qi:RuleResult[]=[];
 for(const r of reference){
  const key=r.ruleId.replace(/^atopx:/,'');
  if(key==='fu-yin'||key==='fan-yin'){
   const primaryName=key==='fu-yin'?'星伏吟':'星反吟';
   const existing=output.find(v=>v.name===primaryName);
   if(r.status==='not_applicable')continue;
   if(existing&&(r.status!=='matched'||existing.status==='matched')){
    mergeInto(primaryName,[r]);continue;
   }
   output.push({...r,name:key==='fu-yin'?'值符星伏吟':'值符星反吟',aliases:[r.name]});continue;
  }
  if(key==='ru-mu'){
   const selected=palace?.heaven?tombTable[palace.heaven]:undefined;
   if(selected&&palace?.id&&palace.id!==5){
    const selectedStatus=palace.id===selected.palace?'matched':'not_matched';
    const selectedEvent:RuleResult={ruleId:'selected:three-wonders-tomb',name:'三奇入墓',palaceId:palace.id,status:selectedStatus,
     conditions:[{input:'天盘主奇与青岚所选墓宫',value:`${palace.heaven}→${selected.palace}（${selected.branch}）；实际${palace.id}`,reason:'直接复用threeWondersTomb的既有表；寄干入墓仍由原函数分别显示。'}],
    };
    if(r.status!=='matched'||selectedStatus==='matched'){
     output.push(attach(selectedEvent,[r]));continue;
    }
    output.push(selectedEvent);
   }
   output.push({...r,name:'入墓〔atopx异式〕',aliases:[r.name]});continue;
  }
  if(key==='kong-wang'){
   output.push({...r,name:'空亡',aliases:[r.name,'落空亡']});continue;
  }
  // The source's 地遁 recipe is exactly the selected dictionary 鬼遁 recipe.
  // This is a cross-name equivalence, not a change to the primary 地遁 rule.
  if(['shen-dun','long-dun','di-dun'].includes(key)){
   output.push({...r,name:key==='di-dun'?'鬼遁':key==='shen-dun'?'神遁':'龙遁',aliases:[r.name]});continue;
  }
  if(['gui-dun','feng-dun','yun-dun','hu-dun'].includes(key)){
   output.push({...r,name:r.name.replace('〔atopx参考〕','〔atopx异式〕'),aliases:[r.name]});continue;
  }
  if(['yi-de-shi','bing-de-shi','ding-de-shi'].includes(key)){qi.push(r);continue;}
  if(key==='tian-wang'){
   if(mergeInto('天盘癸天网',[r])||r.status==='not_applicable')continue;
  }
  if(key==='bo-ge'){
   // Both branches already have directional primary events. Do not merge with
   // 勃格: that rule additionally depends on the year/month/day/hour identity.
   const pair=output.find(v=>['白入荧','荧入白'].includes(v.name)&&v.status==='matched');
   if(pair){mergeInto(pair.name,[{...r,aliases:['悖格']}]);continue;}
   if(r.status!=='matched'){
    for(const name of ['白入荧','荧入白'])mergeInto(name,[{...r,aliases:['悖格']}]);
    continue;
   }
  }
  output.push(r);
 }
 if(qi.length){
  const hit=qi.some(r=>r.status==='matched'),unknown=qi.some(r=>r.status==='unknown');
  const status=hit?'matched':unknown?'unknown':qi.every(r=>r.status==='not_applicable')?'not_applicable':'not_matched';
  output.push(attach({ruleId:'atopx:qi-de-shi',name:'三奇配门〔程序参考〕',palaceId:qi[0].palaceId,status,basis:qi[0].basis,
   conditions:[{input:'奇门组合',value:'乙开／丙休／丁生',reason:'保留atopx程序的三组干门组合；与三奇得使六组天地盘干配对分开判断。'}],
  },qi));
 }
 return output;
}
