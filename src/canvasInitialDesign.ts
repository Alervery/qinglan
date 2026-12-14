import type {Chart} from './domain';
import {defaultDesign,newRing,validateDesign,directionPalaces,type CanvasDesign,type CanvasRing} from './canvasModel';
import {palaces} from './knowledge';
import {ensureFourSymbols} from './fourSymbols';
import {extensionTemplates,makeExtensionRing} from './extensionRings';

export const canvasStorageKey='qinglan-canvas-v1';
const seasonalCells=['夏至\n小暑\n大暑','立秋\n处暑\n白露','秋分\n寒露\n霜降','立冬\n小雪\n大雪','冬至\n小寒\n大寒','立春\n雨水\n惊蛰','春分\n清明\n谷雨','立夏\n小满\n芒种'];
const order=directionPalaces.map(id=>palaces.find(p=>p.id===id)!);

export function baseCenter(chart:Chart){
 const earth=chart.palaces.find(p=>p.id===5)!.earth;
 const head=({戊:'甲子',己:'甲戌',庚:'甲申',辛:'甲午',壬:'甲辰',癸:'甲寅'} as Record<string,string>)[earth];
 const resident=chart.palaces.find(p=>p.residentStem);
 return ['中五宫 · 土','本位星：天禽 · 土 · 阳星','无本位门与八神','参考地盘干：'+earth+(head?'〔'+head+'〕':''),
  '参考'+(chart.yang?'阳遁':'阴遁')+chart.ju+'局',resident?'本局寄宫：'+resident.name:'本局未标寄宫'].join('\n');
}

/** Upgrade old layouts in memory once. Preserve all explicit v2 edits and snapshots. */
export function initialCanvasDesign(chart:Chart,storage:Pick<Storage,'getItem'>):CanvasDesign{
 let design:CanvasDesign|undefined;
 try{
  const raw=JSON.parse(storage.getItem(canvasStorageKey)||'null');
  if(raw){
   design=validateDesign(raw);
   if(raw.snapshotFormat===2)return design;
  }
 }catch{/* Leave the source record in place. */}
 const base=design??defaultDesign();
 const current=directionPalaces.map(id=>chart.palaces.find(p=>p.id===id)!);
 const raw=[...base.rings];
 if(!raw.some(r=>r.name==='宫名')&&raw.length<24)raw.push(newRing('宫名',current.map(p=>p.name),'ivory'));
 if(!raw.some(r=>r.binding==='door'||r.name==='本位八门'||r.name==='本局八门')&&raw.length<24)
  raw.push({...newRing('本位八门',order.map(p=>p.door),'blue'),binding:'door'});
 const rings=[...ensureFourSymbols({...base,rings:raw}).rings];
 function add(ring:CanvasRing,at=rings.length){if(rings.length<24)rings.splice(at,0,ring);}
 function moveTo(index:number,at:number){if(index>=0&&rings.length>at)[rings[index],rings[at]]=[rings[at],rings[index]];}
 moveTo(rings.findIndex(r=>r.binding==='door'||r.name==='本位八门'||r.name==='本局八门'),2);
 const terms=rings.findIndex(r=>r.name==='二十四节气 · 一气统三');
 if(terms>=0)moveTo(terms,3);else add(newRing('二十四节气 · 一气统三',seasonalCells,'peach'),3);
 if(!rings.some(r=>r.name==='四季'))add(newRing('四季',['夏','秋','秋','冬','冬','春','春','夏'],'ivory'));
 if(!rings.some(r=>r.binding==='star'||r.name==='本局九星'||r.name==='本位九星'))add({...newRing('本位九星',order.map(p=>p.star),'mint'),binding:'star'});
 if(!rings.some(r=>r.binding==='earth'))add({...newRing('地盘干 · 参考局',current.map(p=>p.earth),'ivory'),binding:'earth'});
 if(!rings.some(r=>r.binding==='heaven'))add({...newRing('天盘干 · 参考盘',current.map(p=>p.residentStem?p.heaven+'\n寄'+p.residentStem:p.heaven),'blue'),binding:'heaven'});
 for(const template of extensionTemplates)if(!rings.some(r=>r.system===template.system))add(makeExtensionRing(template));
 if(!rings.some(r=>r.binding==='deity'||r.name==='本局八神')){
  const heaven=rings.findIndex(r=>r.binding==='heaven');
  add({...newRing('本局八神〔神盘〕',current.map(p=>p.deity),'ivory'),binding:'deity'},heaven<0?rings.length:heaven+1);
 }
 return {...base,centerText:base.centerText||baseCenter(chart),rings:rings.map(r=>{
  if(r.binding==='door'||['本局八门','本位八门'].includes(r.name))return {...r,name:'本位八门',binding:'door',cells:order.map(p=>p.door)};
  if(r.binding==='star'||['本局九星','本位九星'].includes(r.name))return {...r,name:'本位九星',binding:'star',cells:order.map(p=>p.star)};
  if(r.name==='本局八神')return {...r,binding:'deity'};
  return r;
 })};
}
