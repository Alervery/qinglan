import {newRing,type CanvasRing} from './canvasModel';
export const branchCells=[...'午未申酉戌亥子丑寅卯辰巳'];
export const monthGeneralCells=['胜光','小吉','传送','从魁','河魁','登明','神后','大吉','功曹','太冲','天罡','太乙'];
export const extensionTemplates=[
 {name:'二十四山 · 固定方位',system:'branch',cells:branchCells,tone:'ivory'},
 {name:'十二月将 · 原支参考',system:'monthGeneral',cells:monthGeneralCells,tone:'blue'},
 {name:'十二建除 · 名目参考',system:'jianchu',cells:[...'建除满平定执破危成收开闭'],tone:'peach'},
 {name:'十二贵神〔十二天将〕·名目参考',system:'heavenGeneral',cells:['贵人','螣蛇','朱雀','六合','勾陈','青龙','天空','白虎','太常','玄武','太阴','天后'],tone:'mint'}
] as const;
export function makeExtensionRing(t:typeof extensionTemplates[number]):CanvasRing{return {...newRing(t.name,[...t.cells],t.tone),system:t.system};}
export function extensionMarker(system:CanvasRing['system'],name:string){if(system==='monthGeneral'&&['太冲','小吉','从魁'].includes(name))return name==='太冲'?'天三门 · 天马方':'天三门';if(system==='jianchu'&&['除','危','定','开'].includes(name))return '地四户';if(system==='heavenGeneral'&&['六合','太阴','太常'].includes(name))return '地私门';return null;}
