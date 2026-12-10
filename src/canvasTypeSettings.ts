export type CanvasOrientation='tangent'|'horizontal'|'vertical'|'adaptive'|'radial'|'radial-horizontal';
export type CanvasTypeSettings={annotationStyle?:'ordered'|'classic';version?:2;percent:number;auxPercent?:number;emojiPercent?:number;orientation?:CanvasOrientation;font?:'kai'|'song'|'sans';autoSpread:boolean};
export const canvasFonts={kai:'KaiTi, STKaiti, FangSong, serif',song:'SimSun, Songti SC, serif',sans:'Microsoft YaHei, PingFang SC, sans-serif'};
export const defaultTypeSettings:CanvasTypeSettings={version:2,percent:85,auxPercent:50,emojiPercent:65,orientation:'tangent',font:'kai',autoSpread:true};
export const spreadThreshold=160;
export function validateTypeSettings(value:unknown):CanvasTypeSettings{
 const v=value as Partial<CanvasTypeSettings>|null;
 const clamp=(n:unknown,min:number,max:number,fallback:number)=>typeof n==='number'&&Number.isFinite(n)?Math.max(min,Math.min(max,Math.round(n/5)*5)):fallback;
 // Old percentages multiplied a source font. They have no meaning as cell ratios.
 const current=v?.version===2;
 return {version:2,percent:current?clamp(v?.percent,40,100,85):85,auxPercent:current?clamp(v?.auxPercent,30,80,50):50,emojiPercent:current?clamp(v?.emojiPercent,30,100,65):65,...(v?.annotationStyle?{annotationStyle:v.annotationStyle==='classic'?'classic' as const:'ordered' as const}:{}),orientation:['tangent','horizontal','vertical','adaptive','radial','radial-horizontal'].includes(v?.orientation||'')?v!.orientation:v?.autoSpread===false?'horizontal':'tangent',font:['kai','song','sans'].includes(v?.font||'')?v!.font:'kai',autoSpread:v?.autoSpread!==false};
}
// Kept for older callers; orientation is now an explicit preference at every size.
export function useSpreadLayout(settings:CanvasTypeSettings){return settings.orientation?settings.orientation==='tangent':settings.autoSpread&&settings.percent>=spreadThreshold;}

export const defaultSquareTypeSettings:CanvasTypeSettings={...defaultTypeSettings,percent:100,auxPercent:85,emojiPercent:65,orientation:'horizontal'};
export function validateSquareTypeSettings(value:unknown):CanvasTypeSettings{
 const v=value as Partial<CanvasTypeSettings>|null;
 const n=(value:unknown,min:number,max:number,fallback:number)=>typeof value==='number'&&Number.isFinite(value)?Math.max(min,Math.min(max,Math.round(value/5)*5)):fallback;
 return {...defaultSquareTypeSettings,percent:n(v?.percent,50,150,100),auxPercent:n(v?.auxPercent,40,180,85),emojiPercent:n(v?.emojiPercent,30,150,65),font:validateTypeSettings(v).font};
}
