import {normalizeSearchText,characterMapper} from '../searchMatching';
import simplifiedChars from '../coreKnowledgeSimplified.json';
export interface AiBookPage {id:string;bookId:string;bookTitle:string;author:string;pdfPage:number;pdfUnit:string;title:string;printedPages:string[];mdLineStart:number;mdLineEnd:number;body:string;transcriptionNotice:string;}
let loaded:Promise<AiBookPage[]>|null=null;
async function loadPages():Promise<AiBookPage[]>{
 if(import.meta.env.SSR)return (await import('./bookSources.json')).default.entries;
 const response=await fetch(new URL('./bookSources.json',import.meta.url));
 if(!response.ok)throw Error('离线原书暂时无法读取');
 const data=await response.json();
 if(!Array.isArray(data.entries))throw Error('离线原书内容不完整');
 return data.entries;
}
const load=()=>loaded??=loadPages().catch(error=>{loaded=null;throw error;});
const simplify=characterMapper(simplifiedChars);
const norm=(v:string)=>normalizeSearchText(simplify(v));
let indexed:Promise<{page:AiBookPage;title:string;body:string}[]>|null=null;
const index=()=>indexed||(indexed=load().then(pages=>pages.map(page=>({page,title:norm(page.title),body:norm(page.body)}))).catch(error=>{indexed=null;throw error;}));
const groups=[['租房','租住','居住','房子','房屋','搬家','入宅','入厝','移徙','迁移'],['合同','签约','契约','文书','交易'],['主客','主动','守待','先动','后动'],['年月','年盘','月盘','年家','月家','日盘','日家'],['求职','事业','工作','上任'],['考试','学业','升学','天辅']];
export async function searchAiBookPages(query:string,options:{limit?:number;offset?:number;bookId?:string}={}){
 const pages=await index(),normalized=norm(query),words=new Set(query.split(/[\s,，。；;、：:?!？！/]+/).map(norm).filter(x=>x.length>1));
 for(const g of groups)if(g.some(w=>normalized.includes(norm(w))))g.forEach(w=>words.add(norm(w)));
 const ranked=pages.filter(p=>!options.bookId||p.page.bookId===options.bookId).map(({page,title,body})=>({page,score:[...words].reduce((n,w)=>n+(title.includes(w)?24:body.includes(w)?2:0),0)+(normalized&&title.includes(normalized)?120:normalized&&body.includes(normalized)?40:0)})).filter(p=>p.score>0).sort((a,b)=>b.score-a.score||a.page.id.localeCompare(b.page.id));
 const offset=Math.max(0,options.offset||0),limit=Math.max(1,Math.min(6,options.limit||3));
 return {query,total:ranked.length,offset,nextOffset:offset+limit<ranked.length?offset+limit:null,pages:ranked.slice(offset,offset+limit).map(x=>x.page)};
}
export async function readAiBookPages(ids:string[]){const pages=await load();return ids.map(id=>pages.find(p=>p.id===id)).filter((p):p is AiBookPage=>!!p);}
