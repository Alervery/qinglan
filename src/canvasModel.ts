export interface CanvasRing {width?:number;density?:number;fixedKind?:'fourSymbols';id:string;name:string;cells:string[];tone:'mint'|'ivory'|'blue'|'peach';system?:'branch'|'monthGeneral'|'jianchu'|'heavenGeneral'|'lifeStages';binding?:'palace'|'star'|'door'|'deity'|'heaven'|'earth'|'patterns';}
export interface CanvasDesign {version:1;shape:'circle'|'octagon'|'square';centerText:string;centerRadius:number;ringWidth:number;rings:CanvasRing[];}
export const directions=['南','西南','西','西北','北','东北','东','东南'];
export const directionPalaces=[9,2,7,6,1,8,3,4];
export const newRing=(name='自定义圈',cells=Array(8).fill(''),tone:CanvasRing['tone']='ivory'):CanvasRing=>({id:crypto.randomUUID(),name,cells:[...cells],tone});
export function defaultDesign():CanvasDesign{return {version:1,shape:'circle',centerText:'',centerRadius:98,ringWidth:68,rings:[newRing('八方位',directions,'mint')]};}
export function swapRings(design:CanvasDesign,from:number,to:number):CanvasDesign{if(from===to||from<0||to<0||from>=design.rings.length||to>=design.rings.length)return design;const rings=[...design.rings];[rings[from],rings[to]]=[rings[to],rings[from]];return {...design,rings};}
export function validateDesign(value:unknown):CanvasDesign {const d=value as CanvasDesign;if(!d||d.version!==1||!['circle','octagon','square'].includes(d.shape)||typeof d.centerText!=='string'||d.centerText.length>400||!Number.isFinite(d.centerRadius)||d.centerRadius<60||d.centerRadius>1400||!Number.isFinite(d.ringWidth)||d.ringWidth<40||d.ringWidth>120||!Array.isArray(d.rings)||d.rings.length<1||d.rings.length>24)throw new Error('宫盘文件格式不正确。最多24圈，每圈8或12项。');const ids=new Set<string>();for(const r of d.rings){if(!r||typeof r.id!=='string'||r.id.length>100||ids.has(r.id)||typeof r.name!=='string'||r.name.length>40||!['mint','ivory','blue','peach'].includes(r.tone)||!Array.isArray(r.cells)||![8,12].includes(r.cells.length)||(r.system==='lifeStages'&&r.cells.length!==12)||(r.fixedKind==='fourSymbols'&&r.cells.length!==8)||r.cells.some(c=>typeof c!=='string'||c.length>100))throw new Error('圈层数据不正确。');if(r.width!==undefined&&(!Number.isFinite(r.width)||r.width<100||r.width>1800))throw new Error('圈宽须在100至1800之间');ids.add(r.id);}return {version:1,shape:d.shape,centerText:d.centerText,centerRadius:d.centerRadius,ringWidth:d.ringWidth,rings:d.rings.map(r=>({id:r.id,name:r.name,tone:r.tone,cells:[...r.cells],...(r.width!==undefined?{width:r.width}:{}),...(r.fixedKind==='fourSymbols'?{fixedKind:r.fixedKind}:{}),...(['branch','monthGeneral','jianchu','heavenGeneral','lifeStages'].includes(r.system||'')?{system:r.system}:{}),...(['palace','star','door','deity','heaven','earth','patterns'].includes(r.binding||'')?{binding:r.binding}:{})}))};}
export const polar=(r:number,angle:number)=>({x:r*Math.sin(angle),y:-r*Math.cos(angle)});
export function sectorPath(shape:CanvasDesign['shape'],inner:number,outer:number,index:number,parts=8){const a=(index-.5)*Math.PI*2/parts,b=(index+.5)*Math.PI*2/parts;const point=(r:number,angle:number)=>{if(shape==='circle')return polar(r,angle);const delta=angle-Math.round(angle/(Math.PI/4))*Math.PI/4;return polar(r*Math.cos(Math.PI/8)/Math.cos(delta),angle);};if(shape==='octagon'){const angles=[a,...Array.from({length:40},(_,n)=>Math.PI/8+(n-20)*Math.PI/4).filter(v=>v>a+1e-8&&v<b-1e-8),b];const outerPoints=angles.map(v=>point(outer,v));const innerPoints=[...angles].reverse().map(v=>point(inner,v));return [...outerPoints,...innerPoints].map((v,n)=>`${n?'L':'M'} ${v.x} ${v.y}`).join(' ')+' Z';}const p=point(outer,a),q=point(outer,b),s=point(inner,b),t=point(inner,a);return shape==='circle'?`M ${p.x} ${p.y} A ${outer} ${outer} 0 0 1 ${q.x} ${q.y} L ${s.x} ${s.y} A ${inner} ${inner} 0 0 0 ${t.x} ${t.y} Z`:`M ${p.x} ${p.y} L ${q.x} ${q.y} L ${s.x} ${s.y} L ${t.x} ${t.y} Z`;}
export function radialDistance(x:number,y:number,shape:CanvasDesign['shape']){if(shape==='circle')return Math.hypot(x,y);const ax=Math.abs(x),ay=Math.abs(y);return Math.max(ax,ay,(ax+ay)*Math.SQRT1_2)/Math.cos(Math.PI/8);}
export function ringAt(design:CanvasDesign,x:number,y:number){const r=radialDistance(x,y,design.shape);return Math.min(design.rings.length-1,Math.max(0,Math.floor((r-design.centerRadius)/design.ringWidth)));}
export function zoomAt(view:{x:number;y:number;scale:number},point:{x:number;y:number},scale:number){const next=Math.min(3,Math.max(.001,scale));return {x:point.x-(point.x-view.x)*next/view.scale,y:point.y-(point.y-view.y)*next/view.scale,scale:next};}

export function moveRing(design:CanvasDesign,from:number,to:number):CanvasDesign{if(from===to||from<0||to<0||from>=design.rings.length||to>=design.rings.length)return design;const rings=[...design.rings];const [ring]=rings.splice(from,1);rings.splice(to,0,ring);return {...design,rings};}
export function layoutBounds(design:CanvasDesign,rings=design.rings){let radius=canvasCenterRadius(design);return rings.map((r,i)=>{const gap=i>0&&(r.cells.length===12)!==(rings[i-1].cells.length===12)?32:0;radius+=gap;const inner=radius;radius+=ringThickness(r,design.ringWidth);return {inner,outer:radius,gap};});}

export function canvasCenterRadius(design:CanvasDesign){return design.rings.length>=4?Math.max(design.centerRadius,800,500+Math.ceil(design.rings.length/3)*60):design.centerRadius;}

export function ringThickness(r:CanvasRing,minimum=68){
 if(r.width!==undefined)return Math.max(100,Math.min(1800,r.width));
 const base=r.cells.length===12?240:r.binding==='heaven'||r.binding==='earth'?640:r.binding==='star'?580:r.binding==='door'?400:r.name.includes('节气')?480:240;
 const lines=Math.max(1,...r.cells.map(c=>c.split('\n').length));
 return Math.min(1800,Math.max(minimum,base)+(lines-1)*90+Math.max(0,r.density||0)*45);
}

/** Reserve event space once so a new time never pushes the fixed bottom map.
 * Explicit widths remain authoritative; different systems keep different sizes. */
export function timeStableRingWidth(r:CanvasRing,minimum=68){
 if(r.width!==undefined)return ringThickness(r,minimum);
 const lines=r.binding==='star'||r.binding==='heaven'?2:r.binding==='patterns'?12:1;
 const density=r.binding==='heaven'?8:r.binding==='door'?3:r.binding==='star'?2:0;
 return ringThickness({...r,cells:r.binding?['x'+ '\nx'.repeat(lines-1)]:r.cells,density},minimum);
}
