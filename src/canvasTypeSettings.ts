export type CanvasOrientation='tangent'|'horizontal'|'vertical'|'adaptive'|'radial'|'radial-horizontal';
export type CanvasTypeSettings={annotationStyle?:'ordered'|'classic';version?:2;percent:number;auxPercent?:number;emojiPercent?:number;orientation?:CanvasOrientation;font?:'kai'|'song'|'sans';autoSpread:boolean};
export const canvasFonts={kai:'KaiTi, STKaiti, FangSong, serif',song:'SimSun, Songti SC, serif',sans:'Microsoft YaHei, PingFang SC, sans-serif'};
export const defaultTypeSettings:CanvasTypeSettings={version:2,percent:85,auxPercent:50,emojiPercent:65,orientation:'tangent',font:'kai',autoSpread:true};
export const spreadThreshold=160;
const clamp=(n:unknown,min:number,max:number,fallback:number)=>typeof n==='number'&&Number.isFinite(n)?Math.max(min,Math.min(max,Math.round(n/5)*5)):fallback;
export function validateTypeSettings(value:unknown):CanvasTypeSettings{
 const v=value as Partial<CanvasTypeSettings>|null;
 // Old percentages multiplied a source font. They have no meaning as cell ratios.
 const current=v?.version===2;
 return {version:2,percent:current?clamp(v?.percent,40,100,85):85,auxPercent:current?clamp(v?.auxPercent,30,80,50):50,emojiPercent:current?clamp(v?.emojiPercent,30,100,65):65,...(v?.annotationStyle?{annotationStyle:v.annotationStyle==='classic'?'classic' as const:'ordered' as const}:{}),orientation:['tangent','horizontal','vertical','adaptive','radial','radial-horizontal'].includes(v?.orientation||'')?v!.orientation:v?.autoSpread===false?'horizontal':'tangent',font:['kai','song','sans'].includes(v?.font||'')?v!.font:'kai',autoSpread:v?.autoSpread!==false};
}

// Phone controls share one preference across shapes. Keep the full square slider
// range on disk so switching to a round view never destroys a saved value.
export function validatePhoneTypeSettings(value:unknown,defaults:CanvasTypeSettings,shape?:'square'|'circle'|'octagon'):CanvasTypeSettings{
 const v=value as Partial<CanvasTypeSettings>|null;
 if(v?.version!==2)return {...defaults};
 const round=shape==='circle'||shape==='octagon';
 return {...defaults,percent:clamp(v.percent,shape==='square'?50:40,round?100:150,defaults.percent),
  auxPercent:clamp(v.auxPercent,30,round?80:180,defaults.auxPercent!),emojiPercent:clamp(v.emojiPercent,30,round?100:150,defaults.emojiPercent!),
  font:v.font==='kai'||v.font==='song'||v.font==='sans'?v.font:defaults.font};
}
export function canvasTypeKey(phone:boolean,square:boolean){
 return phone?'qinglan-phone-type':square?'qinglan-square-type':'qinglan-canvas-type';
}

// Kept for older callers; orientation is now an explicit preference at every size.
export function useSpreadLayout(settings:CanvasTypeSettings){return settings.orientation?settings.orientation==='tangent':settings.autoSpread&&settings.percent>=spreadThreshold;}

export const defaultSquareTypeSettings:CanvasTypeSettings={...defaultTypeSettings,percent:100,auxPercent:85,emojiPercent:65,orientation:'horizontal'};
export function validateSquareTypeSettings(value:unknown):CanvasTypeSettings{
 const v=value as Partial<CanvasTypeSettings>|null;
 return {...defaultSquareTypeSettings,percent:clamp(v?.percent,50,150,100),auxPercent:clamp(v?.auxPercent,40,180,85),emojiPercent:clamp(v?.emojiPercent,30,150,65),font:validateTypeSettings(v).font};
}
