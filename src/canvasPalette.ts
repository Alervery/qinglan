import type {CanvasRing} from './canvasModel';
export type CanvasPalette='original'|'elements'|'textures'|'celestial'|'solid';
export type SolidFill='clear'|'white'|'color';
export function validateSolidFill(value:unknown):SolidFill{return value==='clear'||value==='color'?value:'white';}
export function validateSolidColor(value:unknown){return typeof value==='string'&&/^#[0-9a-fA-F]{6}$/.test(value)?value:'#d9e8dd';}
export function solidSvgStyles(color:string){const fill=validateSolidColor(color);return `
svg[data-canvas-palette="solid"] [data-canvas-cell]>path[data-auspice-cell-shape],
svg[data-canvas-palette="solid"] [data-square-grid] [data-auspice-cell-shape],
svg[data-canvas-palette="solid"] [data-square-palace]>rect:first-child,
svg[data-canvas-palette="solid"] [data-square-grid] [data-square-row]>rect{fill:transparent;fill-opacity:1}
svg[data-canvas-palette="solid"][data-solid-fill="white"] [data-canvas-cell]>path[data-auspice-cell-shape],
svg[data-canvas-palette="solid"][data-solid-fill="white"] [data-square-grid] [data-auspice-cell-shape],
svg[data-canvas-palette="solid"][data-solid-fill="white"] [data-square-palace]>rect:first-child,
svg[data-canvas-palette="solid"][data-solid-fill="white"] [data-square-grid] [data-square-row]>rect{fill:#fff}
svg[data-canvas-palette="solid"][data-solid-fill="color"] [data-canvas-cell]>path[data-auspice-cell-shape],
svg[data-canvas-palette="solid"][data-solid-fill="color"] [data-square-grid] [data-auspice-cell-shape],
svg[data-canvas-palette="solid"][data-solid-fill="color"] [data-square-palace]>rect:first-child,
svg[data-canvas-palette="solid"][data-solid-fill="color"] [data-square-grid] [data-square-row]>rect{fill:${fill}}
svg[data-canvas-palette="solid"] [data-square-palette],svg[data-canvas-palette="solid"] [data-palette-cell]{display:none}
`;}
export type PaletteElement='木'|'火'|'土'|'金'|'水';
export const paletteMaterials:Record<PaletteElement,{color:string;file:string;label:string;wash:number}>={
 木:{color:'#bfd7b0',file:'wood-leaves-v4.webp',label:'绿叶与树枝特写',wash:.52},
 火:{color:'#f3cfc2',file:'fire.webp',label:'火焰',wash:.55},
 土:{color:'#d9d7ce',file:'earth-v2.webp',label:'灰米土壤',wash:.45},
 金:{color:'#f4dfa0',file:'metal-v2.webp',label:'亮金属',wash:.28},
 水:{color:'#cce3ed',file:'water.webp',label:'海水',wash:.55},
};
export function validatePalette(value:unknown):CanvasPalette{return value==='elements'||value==='textures'||value==='celestial'||value==='solid'?value:'original';}
const generalElements:Record<string,PaletteElement>={贵人:'土',螣蛇:'火',朱雀:'火',六合:'木',勾陈:'土',青龙:'木',天空:'土',白虎:'金',太常:'土',玄武:'水',太阴:'金',天后:'水'};
const symbolElements:Record<string,PaletteElement>={青龙:'木',朱雀:'火',白虎:'金',玄武:'水'};
/** Use the entity's own verified scope; an unknown element never inherits the palace. */
export function cellPaletteElements(ring:CanvasRing,cell:string,elementOf:(name:string)=>string|null):{owner:string;element:PaletteElement}[]{
 if(ring.binding==='deity'||ring.binding==='patterns'||ring.system==='jianchu'||ring.system==='lifeStages'||ring.name.includes('节气'))return [];
 return cell.split('\n').flatMap(owner=>{
  let value:string|null=ring.fixedKind==='fourSymbols'?symbolElements[owner]||null:ring.system==='heavenGeneral'?generalElements[owner]||null:ring.name==='四季'?({春:'木',夏:'火',秋:'金',冬:'水'} as Record<string,string>)[owner]||null:elementOf(owner);
  if(ring.system==='branch')value=({乾:'金',坤:'土',艮:'土',巽:'木'} as Record<string,string>)[owner]||value;
  return value&&value in paletteMaterials?[{owner,element:value as PaletteElement}]:[];
 });
}
