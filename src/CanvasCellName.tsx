import type {CanvasRing} from './canvasModel';
import {canvasFonts,type CanvasTypeSettings} from './canvasTypeSettings';
import {starPolarity,palaceTrigramPolarity} from './starPalacePolarity';
import {ancientStemName} from './ancientStars';
import {stemPolarityLabel} from './stemClassifications';
import {directionPalaces} from './canvasModel';

export function CanvasCellName({ring:r,cell,n,x,y,settings,readingPlate,xunStem,showStemAddition}:{ring:CanvasRing;cell:string;n:number;x:number;y:number;settings:CanvasTypeSettings;readingPlate:string;xunStem:string;showStemAddition:boolean}){
 const lines=r.binding==='patterns'?cell.split('\n').flatMap(l=>l.match(/.{1,8}/gu)||['']):cell.split('\n').flatMap(l=>l.length>8?[l.slice(0,8),l.slice(8,16)]:[l]).slice(0,3);
 const angle=Math.atan2(x,-y);
 const vertical=settings.orientation==='vertical'||settings.orientation==='radial'||settings.orientation==='adaptive'&&Math.abs(Math.sin(angle))>.5;
 const stem=r.binding==='heaven'||r.binding==='earth';
 const mainLines=stem?lines.slice(0,1):lines;
 const palace=r.binding==='palace'||r.name==='宫名'||r.name==='后天八卦';
 return <>
  <text data-label-primary data-label-slot={n} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontFamily={canvasFonts[settings.font||'kai']} fontSize={r.name==='八方位'?22:20}>
   {mainLines.map((line,j)=>{
    const value=(r.name==='四季'?line.split('·')[0]:line)||'·';
    const cx=vertical?x+(j-(mainLines.length-1)/2)*28:x;
    return <tspan key={j} data-term-name={line} data-reading-wonder={r.binding===readingPlate&&['乙','丙','丁'].includes(line.replace(/^寄/,''))?'priority':undefined} data-geng-emphasis={showStemAddition&&stem&&line.replace(/^寄/,'')==='庚'?'true':undefined} data-emphasis={r.binding==='door'&&['开门','生门','休门'].includes(line)?'good-door':stem&&line.replace(/^寄/,'')===xunStem?'xun-stem':undefined} x={cx} dy={vertical?0:j===0?-(mainLines.length-1)*14:28}>
     {vertical?[...value].map((char,k)=><tspan key={k} x={cx} y={y+(k-(value.length-1)/2)*22}>{char}</tspan>):value}
    </tspan>;
   })}
  </text>
  {stem&&lines.slice(1).map((line,j)=><text key={'resident-'+j} data-label-secondary data-resident-label data-term-name={line} x={x} y={y+40+j*20} textAnchor="middle" dominantBaseline="middle" fontSize={12} fill="#52634f">{line}</text>)}
  {lines.flatMap((line,j)=>{
   const labels:{value:string;term:string;kind:string}[]=[];
   if(r.name==='四季'&&line.includes('·'))labels.push({value:line.split('·')[1],term:line.split('·')[1],kind:'element'});
   if(r.fixedKind==='fourSymbols')labels.push({value:'四象',term:line+'〔四象〕',kind:'family'});
   if(r.binding==='deity')labels.push({value:'八神',term:line==='值符'?'八神值符':line+'〔八神〕',kind:'family'});
   const polarity=starPolarity(line);if(r.binding==='star'&&polarity)labels.push({value:polarity,term:polarity,kind:'star'});
   const palacePolarity=palaceTrigramPolarity(directionPalaces[n]);if(palace&&palacePolarity)labels.push({value:palacePolarity,term:palacePolarity==='阳卦宫'?'阳卦':'阴卦',kind:'palace'});
   const stemPolarity=stemPolarityLabel(line.replace(/^寄/,''));if(stem&&stemPolarity)labels.push({value:stemPolarity,term:line,kind:'stem'});
   const ancient=ancientStemName(line);if(stem&&ancient)labels.push({value:ancient,term:ancient,kind:'ancient'});
   return labels.map((label,k)=><text key={j+'-'+label.kind} data-label-secondary data-label-kind={label.kind} data-label-slot={n} data-term-name={label.term} data-star-polarity={label.kind==='star'?label.value:undefined} data-palace-polarity={label.kind==='palace'?label.value:undefined} data-stem-polarity={label.kind==='stem'?label.value:undefined} x={x} y={y+50+j*35+k*18} textAnchor="middle" dominantBaseline="middle" fontSize={12} fill="#647466">{label.value}</text>);
  })}
 </>;
}
