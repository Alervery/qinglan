import {fourSymbolCells} from './fourSymbols';
import type {CanvasRing} from './canvasModel';
// South at the top; each palace owns three 15-degree cells.
export const fixedDirections24=[...'午丁未坤申庚酉辛戌乾亥壬子癸丑艮寅甲卯乙辰巽巳丙'];
export function extensionDisplayCells(r:CanvasRing){
 if(r.fixedKind==='fourSymbols')return [...fourSymbolCells];
 if(!r.system)return r.cells;
 if(r.system==='branch')return [...fixedDirections24];
 return r.cells.flatMap(cell=>[cell,'']);
}
export function extensionSlot(index:number){return index*2;}
export function mountainCategory(name:string){
 return '子丑寅卯辰巳午未申酉戌亥'.includes(name)&&name.length===1?'branch':
  '甲乙丙丁庚辛壬癸'.includes(name)&&name.length===1?'stem':'corner';
}
export const mountainCategoryColors={
 branch:{background:'#e1f0ed',text:'#326d6a',label:'十二地支'},
 stem:{background:'#eee7f6',text:'#745993',label:'八天干'},
 corner:{background:'#f3f0e7',text:'#82785f',label:'四维卦'},
};
