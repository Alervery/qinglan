import {purposeCategories} from '../scoring/purposeTaxonomy.mjs';

export type NotebookPurpose={purpose:string;variant:string};
export type NotebookEntry={id:string;text:string;manualPurposes:NotebookPurpose[];aiPurposes:NotebookPurpose[];parsedText:string;aiEnabled:boolean;remind:boolean;done:boolean;updatedAt:number};
export const notebookPurposeItems=purposeCategories.flatMap(category=>category.items.map(item=>({...item,category:category.name,key:item.purpose+':'+item.variant})));
const valid=new Set(notebookPurposeItems.map(item=>item.key));
export function validNotebookPurpose(value:unknown):value is NotebookPurpose{
 if(!value||typeof value!=='object')return false;
 const item=value as NotebookPurpose;return valid.has(item.purpose+':'+item.variant);
}
export function uniqueNotebookPurposes(items:NotebookPurpose[]){return items.filter((item,index)=>validNotebookPurpose(item)&&items.findIndex(other=>other.purpose===item.purpose&&other.variant===item.variant)===index);}
export function notebookPurposes(entry:NotebookEntry){return uniqueNotebookPurposes([...entry.manualPurposes,...entry.aiPurposes]);}
export function notebookSuggestions(query:string,selected:NotebookPurpose[]){
 const needle=query.trim().toLowerCase(),chosen=new Set(selected.map(item=>item.purpose+':'+item.variant));
 return notebookPurposeItems.filter(item=>!chosen.has(item.key)&&(!needle||[item.label,...item.aliases].some(value=>value.toLowerCase().includes(needle)||needle.includes(value.toLowerCase())))).slice(0,16);
}
export function notebookEntry(raw:unknown):NotebookEntry|null{
 if(!raw||typeof raw!=='object')return null;const item=raw as Partial<NotebookEntry>;
 if(typeof item.id!=='string'||typeof item.text!=='string')return null;
 return {id:item.id,text:item.text.slice(0,2000),manualPurposes:uniqueNotebookPurposes(Array.isArray(item.manualPurposes)?item.manualPurposes:[]),aiPurposes:uniqueNotebookPurposes(Array.isArray(item.aiPurposes)?item.aiPurposes:[]),parsedText:typeof item.parsedText==='string'?item.parsedText:'',aiEnabled:item.aiEnabled===true,remind:item.remind!==false,done:item.done===true,updatedAt:Number.isFinite(item.updatedAt)?item.updatedAt!:0};
}
