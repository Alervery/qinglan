import {Fragment} from 'react';
import './aiAnswerText.css';

type AnswerBlock={kind:'text';text:string}|{kind:'table';headers:string[];rows:string[][]};

function cells(line:string):string[]{
 let value=line.trim();
 if(value.startsWith('|'))value=value.slice(1);
 if(value.endsWith('|')&&!value.endsWith('\\|'))value=value.slice(0,-1);
 const result:string[]=[];let cell='';
 for(let i=0;i<value.length;i++){
  if(value[i]==='\\'&&value[i+1]==='|'){cell+='|';i++;}
  else if(value[i]==='|'){result.push(cell.trim());cell='';}
  else cell+=value[i];
 }
 result.push(cell.trim());return result;
}

/** Render only text, emphasis and pipe tables, including answers arriving in chunks. */
export function answerBlocks(text:string):AnswerBlock[]{
 const lines=text.replace(/\r\n?/g,'\n').split('\n'),blocks:AnswerBlock[]=[];let pending:string[]=[];
 const flush=()=>{const value=pending.join('\n').trim();if(value)blocks.push({kind:'text',text:value});pending=[];};
 for(let i=0;i<lines.length;){
  const headers=cells(lines[i]),divider=i+1<lines.length?cells(lines[i+1]):[];
  if(lines[i].includes('|')&&headers.length>1&&divider.length===headers.length&&divider.every(v=>/^:?-{3,}:?$/.test(v))){
   const rows:string[][]=[];let next=i+2;
   while(next<lines.length&&lines[next].includes('|')){const row=cells(lines[next]);if(row.length!==headers.length)break;rows.push(row);next++;}
   if(rows.length){flush();blocks.push({kind:'table',headers,rows});i=next;continue;}
  }
  pending.push(lines[i++]);
 }
 flush();return blocks;
}

function emphasis(text:string){return text.split(/(\*\*[^*\n]+\*\*)/g).map((part,i)=>part.startsWith('**')&&part.endsWith('**')?<strong key={i}>{part.slice(2,-2)}</strong>:<Fragment key={i}>{part}</Fragment>);}

export function AiAnswerText({text}:{text:string}){
 return <div className="ai-answer-text">{answerBlocks(text).map((block,i)=>block.kind==='text'?<div key={i} className="ai-answer-paragraph">{emphasis(block.text)}</div>:<div key={i} className="ai-answer-table-block">
  <small className="ai-answer-table-hint">时段对照 · 表格可左右滑动</small>
  <div className="ai-answer-table-scroll" role="region" aria-label="时段对照表" tabIndex={0}>
   <table><thead><tr>{block.headers.map((header,j)=><th key={j} scope="col">{emphasis(header)}</th>)}</tr></thead><tbody>{block.rows.map((row,j)=><tr key={j}>{row.map((cell,k)=><td key={k}>{emphasis(cell)}</td>)}</tr>)}</tbody></table>
  </div>
 </div>)}</div>;
}
