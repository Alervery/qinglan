type LabelSize={width:number;height:number};
type Layout={width:number;height:number;side:number;sizes:LabelSize[];bearing:number};
const layouts=new WeakMap<HTMLElement,Layout>();
const clamp=(value:number,low:number,high:number)=>Math.max(low,Math.min(high,value));

export function phoneLabelPositions(layout:Omit<Layout,'bearing'>,bearing:number){
 const angle=bearing*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle),radius=layout.side*.49;
 return layout.sizes.map((size,index)=>{
  const a=index*Math.PI/4+angle;
  const x=clamp(radius*Math.sin(a),-layout.width/2+size.width/2+8,layout.width/2-size.width/2-8);
  const y=clamp(-radius*Math.cos(a),-layout.height/2+size.height/2+70,layout.height/2-size.height/2-68);
  return {localX:c*x+s*y,localY:-s*x+c*y,x:layout.width/2+x,y:layout.height/2+y};
 });
}
export function paintPhoneCompassLabels(element:HTMLElement,bearing:number){
 const layout=layouts.get(element);if(!layout)return;layout.bearing=bearing;
 const positions=phoneLabelPositions(layout,bearing);
 [...element.children].forEach((child,index)=>{if(!(child instanceof HTMLElement))return;const p=positions[index];if(p)child.style.transform=`translate3d(${p.localX}px,${p.localY}px,0) translate(-50%,-50%) rotate(${-bearing}deg)`;});
}
export function measurePhoneCompassLabels(element:HTMLElement){
 const stage=element.closest<HTMLElement>('.infinite-stage');if(!stage)return;
 const css=getComputedStyle(stage),side=parseFloat(getComputedStyle(element).width)||element.clientWidth;
 const frame=element.parentElement?.style.transform||'',match=/rotate\(([-+.\deE]+)deg\)/.exec(frame);
 const bearing=layouts.get(element)?.bearing??(match?Number(match[1]):0);
 layouts.set(element,{width:parseFloat(css.width)||stage.clientWidth,height:parseFloat(css.height)||stage.clientHeight,side,bearing,sizes:[...element.children].map(child=>({width:(child as HTMLElement).offsetWidth,height:(child as HTMLElement).offsetHeight}))});
 paintPhoneCompassLabels(element,bearing);
}
