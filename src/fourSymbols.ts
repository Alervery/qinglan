import {newRing,type CanvasDesign,type CanvasRing} from './canvasModel';
export const fourSymbolCells=['朱雀','','白虎','','玄武','','青龙',''];
export const fourSymbolElements:Record<string,string>={青龙:'木',朱雀:'火',白虎:'金',玄武:'水'};
export function makeFourSymbols():CanvasRing{return {...newRing('四象〔固定方位〕',fourSymbolCells,'ivory'),fixedKind:'fourSymbols'};}
export function ensureFourSymbols(d:CanvasDesign):CanvasDesign{
 if(d.rings.some(r=>r.fixedKind==='fourSymbols')||d.rings.length>=24)return d;
 const rings=[...d.rings];const at=rings.findIndex(r=>r.name==='八方位');rings.splice(at<0?0:at+1,0,makeFourSymbols());return {...d,rings};
}
