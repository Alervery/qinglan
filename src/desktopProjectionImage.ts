import {solidSvgStyles} from './canvasPalette';

export function desktopProjectionImage(svg:SVGSVGElement,r:number){
   const copy=svg.cloneNode(true) as SVGSVGElement;
   // The desk projection uses the same live positions and effects with a white solid surface.
   copy.dataset.canvasPalette='solid';copy.dataset.solidFill=svg.dataset.canvasPalette==='solid'?svg.dataset.solidFill||'white':'white';
   const sourceNodes=svg.querySelectorAll<SVGElement>('text,tspan'),copyNodes=copy.querySelectorAll<SVGElement>('text,tspan');
   const styles=['fill','fill-opacity','stroke','stroke-opacity','stroke-width','font-family','font-size','font-weight','font-style','letter-spacing','text-anchor','dominant-baseline','writing-mode','paint-order'];
   sourceNodes.forEach((source,index)=>{const css=getComputedStyle(source),target=copyNodes[index];for(const property of styles)target.style.setProperty(property,css.getPropertyValue(property));});
   copy.querySelectorAll('[data-theme-backplate],[data-celestial-frame],[data-palette-cell],[data-square-palette]').forEach(node=>node.remove());
   const skinStyle=document.createElementNS('http://www.w3.org/2000/svg','style');skinStyle.textContent=solidSvgStyles(svg.dataset.solidColor||'#d9e8dd');copy.querySelector('defs')?.append(skinStyle);
   copy.querySelectorAll('[data-center-shell],[data-center-information],[data-center-hour-marker],metadata,script,foreignObject,[data-ui="motion-ghosts"],[data-search-highlights]').forEach(node=>node.remove());
   copy.setAttribute('xmlns','http://www.w3.org/2000/svg');copy.setAttribute('viewBox',`${-r} ${-r} ${r*2} ${r*2}`);copy.setAttribute('width','100%');copy.setAttribute('height','100%');copy.setAttribute('data-desktop-projection','true');copy.style.cssText='display:block;width:100%;height:100%;overflow:visible';copy.querySelector('[data-world]')?.removeAttribute('transform');
   copy.removeAttribute('data-projection-status');
   return new XMLSerializer().serializeToString(copy);
}
