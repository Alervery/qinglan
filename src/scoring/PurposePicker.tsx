import {purposeCategories,categoryFor,canonicalPurposeRoute,taxonomyFocus,type PurposeItem} from './purposeTaxonomy.mjs';
import type {PurposeId,PurposeVariant} from './purposes.mjs';
import {setLocalRoute} from './purposePreference';
const memory=new Map<string,PurposeItem>();
const key=(id:string,scope='local')=>(scope==='local'?'qinglan-purpose-category-v1:':'qinglan-ai-purpose-category-v1:')+id;
function remember(group:string,item:PurposeItem,scope:string){memory.set(scope+':'+group,item);try{localStorage.setItem(key(group,scope),JSON.stringify({purpose:item.purpose,variant:item.variant}));}catch{}}
function lastChoice(group:typeof purposeCategories[number],scope:string){
 let saved=memory.get(scope+':'+group.id);
 try{const raw=localStorage.getItem(key(group.id,scope))||(group.id==='finance'?localStorage.getItem(key('business',scope)):null);if(raw)saved=JSON.parse(raw);}catch{}
 return group.items.find(i=>i.purpose===saved?.purpose&&i.variant===saved?.variant)||group.items[0];
}
export function PurposePicker({purpose,variant,label='分析事项',detailLabel='具体做什么',onChange,scope='local'}:{purpose:PurposeId;variant:PurposeVariant;label?:string;detailLabel?:string;scope?:'local'|'ai';onChange?:(purpose:PurposeId,variant:PurposeVariant)=>void}){
 const group=categoryFor(purpose,variant),route=canonicalPurposeRoute(purpose,variant);
 const item=group.items.find(i=>i.purpose===route.purpose&&i.variant===route.variant)!;
 const pick=(next:PurposeItem)=>{remember(group.id,item,scope);remember(categoryFor(next.purpose,next.variant).id,next,scope);if(onChange)onChange(next.purpose,next.variant);else setLocalRoute(next.purpose,next.variant);};
 const value=(i:Pick<PurposeItem,'purpose'|'variant'>)=>i.purpose+':'+i.variant;
 return <><select className="inquiry-purpose" aria-label={label} title={group.scope} value={group.id} onChange={e=>pick(lastChoice(purposeCategories.find(c=>c.id===e.target.value)!,scope))}>{purposeCategories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
 {group.items.length>1&&<select className="purpose-detail-select" aria-label={detailLabel} title={taxonomyFocus(item).hint} value={value(item)} onChange={e=>pick(group.items.find(i=>value(i)===e.target.value)!)}>{group.items.map((i,index)=><option key={value(i)} value={value(i)}>{index===0?'不选细分 · ':''}{i.label}</option>)}</select>}</>;
}
