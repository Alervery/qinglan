import {normalizeSearchText} from '../searchMatching';
import type {AiSource} from './types';
import simplifiedChars from '../coreKnowledgeSimplified.json';
export interface AiBookPage {id:string;bookId:string;bookTitle:string;author:string;pdfPage:number;pdfUnit:string;title:string;printedPages:string[];mdLineStart:number;mdLineEnd:number;body:string;transcriptionNotice:string;}
let loaded:Promise<AiBookPage[]>|null=null;
const load=()=>loaded||(loaded=import('./bookSources.json').then(v=>v.default.entries));
const charMap=simplifiedChars as Record<string,string>;
const norm=(v:string)=>normalizeSearchText([...v].map(c=>charMap[c]||c).join('')).toLowerCase();
let indexed:Promise<{page:AiBookPage;title:string;body:string}[]>|null=null;
const index=()=>indexed||(indexed=load().then(pages=>pages.map(page=>({page,title:norm(page.title),body:norm(page.body)}))));
const groups=[['租房','租住','居住','房子','房屋','搬家','入宅','入厝','移徙','迁移'],['合同','签约','契约','文书','交易'],['主客','主动','守待','先动','后动'],['年月','年盘','月盘','年家','月家','日盘','日家'],['求职','事业','工作','上任'],['考试','学业','升学','天辅']];
export async function searchAiBookPages(query:string,options:{limit?:number;offset?:number;bookId?:string}={}){
 const pages=await index(),normalized=norm(query),words=new Set(query.split(/[\s,，。；;、：:?!？！/]+/).map(norm).filter(x=>x.length>1));
 for(const g of groups)if(g.some(w=>normalized.includes(norm(w))))g.forEach(w=>words.add(norm(w)));
 const ranked=pages.filter(p=>!options.bookId||p.page.bookId===options.bookId).map(({page,title,body})=>({page,score:[...words].reduce((n,w)=>n+(title.includes(w)?24:body.includes(w)?2:0),0)+(normalized&&title.includes(normalized)?120:normalized&&body.includes(normalized)?40:0)})).filter(p=>p.score>0).sort((a,b)=>b.score-a.score||a.page.id.localeCompare(b.page.id));
 const offset=Math.max(0,options.offset||0),limit=Math.max(1,Math.min(6,options.limit||3));
 return {query,total:ranked.length,offset,nextOffset:offset+limit<ranked.length?offset+limit:null,pages:ranked.slice(offset,offset+limit).map(x=>x.page)};
}
export async function readAiBookPages(ids:string[]){const pages=await load();return ids.map(id=>pages.find(p=>p.id===id)).filter((p):p is AiBookPage=>!!p);}
export function aiBookSource(page:AiBookPage):AiSource{return {id:page.id,title:page.title,author:page.author,location:page.pdfUnit==='project-note'?'公开版项目自写说明':`《${page.bookTitle}》${page.author}，PDF${page.pdfUnit==='spread'?'跨页':'页'}${page.pdfPage}${page.printedPages.length?'，印'+page.printedPages.join('／')+'页':''}，MD第${page.mdLineStart}—${page.mdLineEnd}行`,excerpt:page.body,note:page.transcriptionNotice};}
