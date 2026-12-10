import {termReferences} from './knowledgeBase/termReferences';
const keys=Object.keys(termReferences).filter(k=>k.length>=2).sort((a,b)=>b.length-a.length);
const pattern=new RegExp('('+keys.join('|')+')','g');
export function LinkedExplanation({text,onOpen}:{text:string;onOpen:(name:string)=>void}){return <>{text.split(pattern).map((part,i)=>termReferences[part]?<button type="button" key={i} className="definition-link" onClick={()=>onOpen(part)}>{part}</button>:part)}</>;}
