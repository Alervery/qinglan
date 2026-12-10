import {withCanvasTextFacingSource} from '../canvasTextFacing';

/** Capture only the real SVG board. Photo skins and viewport transforms are omitted. */
export async function captureCompassPng(svg:SVGSVGElement|null=document.querySelector<SVGSVGElement>('.canvas-viewport > svg:not([data-ui]),svg.canvas-viewport:not([data-ui])')):Promise<string>{
 if(!svg)throw new Error('请先打开当前宫盘，再进入地图套盘');
 return withCanvasTextFacingSource(svg,()=>captureSourceCompassPng(svg));
}
export function cloneCompassForCapture(svg:SVGSVGElement):SVGSVGElement{
 const world=svg.querySelector<SVGGElement>('[data-world]');if(!world)throw new Error('当前宫盘还在准备，请落盘后再打开地图');
 if(world.dataset.layoutPreparing==='true'||world.dataset.motionPreparing==='true'||Number(world.dataset.motionActive||0)>0||svg.querySelector('[data-layout-cover],[data-ui="motion-proxy"]'))throw new Error('当前宫盘还在换盘，请落位后再打开地图');
 const bounds=world.getBBox();if(!bounds.width||!bounds.height)throw new Error('当前宫盘尚未绘制完成');
 const clone=svg.cloneNode(true) as SVGSVGElement,sourceNodes=[svg,...svg.querySelectorAll('*')],copies=[clone,...clone.querySelectorAll('*')];
 const properties=['fill','fill-opacity','stroke','stroke-width','stroke-opacity','font-family','font-size','font-weight','text-anchor','dominant-baseline','opacity','visibility','display','paint-order'];
 sourceNodes.forEach((node,index)=>{const style=getComputedStyle(node),copy=copies[index] as SVGElement;if(copy)for(const property of properties)copy.style.setProperty(property,style.getPropertyValue(property));});
 clone.querySelector<SVGGElement>('[data-world]')?.removeAttribute('transform');
 clone.querySelectorAll('[data-theme-backplate],[data-motion-cover],metadata,image:not([data-canvas-emoji-image]),[data-compass-facing-owned],[data-ui^="motion-facing"]').forEach(node=>node.remove());
 const size=Math.max(bounds.width,bounds.height),padding=size*.025,extent=size+padding*2,cx=bounds.x+bounds.width/2,cy=bounds.y+bounds.height/2;
 clone.setAttribute('viewBox',`${cx-extent/2} ${cy-extent/2} ${extent} ${extent}`);clone.setAttribute('width','1600');clone.setAttribute('height','1600');clone.style.background='transparent';clone.style.transform='none';
 clone.setAttribute('xmlns','http://www.w3.org/2000/svg');
 return clone;
}
export async function rasterizeCompassCapture(clone:SVGSVGElement):Promise<string>{
 const blob=new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml;charset=utf-8'}),url=URL.createObjectURL(blob);
 try{const image=new Image();image.src=url;await image.decode();const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=1600;const context=canvas.getContext('2d');if(!context)throw new Error('当前设备无法生成宫盘图');context.drawImage(image,0,0);return canvas.toDataURL('image/png');}finally{URL.revokeObjectURL(url);}
}
async function captureSourceCompassPng(svg:SVGSVGElement):Promise<string>{
 const clone=cloneCompassForCapture(svg);clone.querySelectorAll('image').forEach(node=>node.remove());
 return rasterizeCompassCapture(clone);
}
