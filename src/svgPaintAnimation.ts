/** Keep decorative SVG paint on the SVG renderer. CSS animations on these
 * clipped world-space paths promote overlapping text into enormous surfaces. */
const ns='http://www.w3.org/2000/svg';
export function svgPaintClock(node:SVGElement){
 const svg=node.tagName.toLowerCase()==='svg'?node as SVGSVGElement:node.ownerSVGElement;
 return svg?.getCurrentTime?.()||0;
}
export function appendSvgPaintAnimation(parent:SVGElement,attributes:Record<string,string|number>,transform=false){
 const animation=document.createElementNS(ns,transform?'animateTransform':'animate');
 animation.setAttribute('repeatCount','indefinite');
 animation.setAttribute('data-svg-paint-animation','true');
 for(const [name,value] of Object.entries(attributes))animation.setAttribute(name,String(value));
 parent.appendChild(animation);return animation;
}
