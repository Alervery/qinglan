import {throwIfWorkAborted} from './abortWork';
/** Character-facing display data. Source chart labels and every badge/frame stay intact. */
export interface FacingPoint {x:number;y:number;}
export interface FacingBox extends FacingPoint {width:number;height:number;}
export interface FacingMatrix {a:number;b:number;c:number;d:number;e:number;f:number;}
export interface CanvasFacingTarget {
 id:string;kind:'text'|'emoji';text:string;
 /** Controller.targets points at the owned single-grapheme node; sourceElement remains original. */
 element:SVGTextElement|SVGImageElement;sourceElement:SVGTextElement|SVGImageElement;
 styleElement:SVGElement;characterIndex:number;characterLength:number;
 center:FacingPoint;localBounds:FacingBox;localCenter:FacingPoint;start:FacingPoint;
 matrix:FacingMatrix;scale:{x:number;y:number};baseAngleDeg:number;characterAngleDeg:number;
 styles:Readonly<Record<string,string>>;localOffset:FacingPoint;
}
export const facingIdentity:FacingMatrix={a:1,b:0,c:0,d:1,e:0,f:0};
export function multiplyFacing(a:FacingMatrix,b:FacingMatrix):FacingMatrix{return {a:a.a*b.a+a.c*b.b,b:a.b*b.a+a.d*b.b,c:a.a*b.c+a.c*b.d,d:a.b*b.c+a.d*b.d,e:a.a*b.e+a.c*b.f+a.e,f:a.b*b.e+a.d*b.f+a.f};}
export function invertFacing(m:FacingMatrix):FacingMatrix{const det=m.a*m.d-m.b*m.c;if(!Number.isFinite(det)||Math.abs(det)<1e-12)throw new Error('文字定位矩阵不可逆');return {a:m.d/det,b:-m.b/det,c:-m.c/det,d:m.a/det,e:(m.c*m.f-m.d*m.e)/det,f:(m.b*m.e-m.a*m.f)/det};}
export function transformFacingPoint(point:FacingPoint,m:FacingMatrix):FacingPoint{return {x:m.a*point.x+m.c*point.y+m.e,y:m.b*point.x+m.d*point.y+m.f};}
export function rotateFacingAround(point:FacingPoint,degrees:number):FacingMatrix{const angle=degrees*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);return {a:c,b:s,c:-s,d:c,e:point.x-c*point.x+s*point.y,f:point.y-s*point.x-c*point.y};}
export function facingMatrix(target:Pick<CanvasFacingTarget,'center'|'matrix'|'baseAngleDeg'>,bearing:number){return multiplyFacing(rotateFacingAround(target.center,-bearing-target.baseAngleDeg),target.matrix);}
export function facingMatrixText(m:FacingMatrix){return `matrix(${[m.a,m.b,m.c,m.d,m.e,m.f].map(value=>Number(value.toFixed(8))).join(' ')})`;}
const facingSegmenter=new Intl.Segmenter('zh-CN',{granularity:'grapheme'});
export function segmentFacingGraphemes(value:string){return [...facingSegmenter.segment(value)].map(item=>({text:item.segment,index:item.index,length:item.segment.length}));}
const hanUnit=(text:string)=>{const characters=[...text];return !!characters.length&&/^\p{Script=Han}$/u.test(characters[0])&&characters.slice(1).every(value=>{const code=value.codePointAt(0)!;return code>=0xfe00&&code<=0xfe0f||code>=0xe0100&&code<=0xe01ef;});};
/** Two-Han words share a center; longer words and nonwords retain per-grapheme centers. */
export function segmentFacingUnits(value:string,boundary:(index:number)=>unknown=()=>null,canPair:(index:number)=>boolean=()=>true){
 const glyphs=segmentFacingGraphemes(value),units:ReturnType<typeof segmentFacingGraphemes>=[];
 for(let index=0;index<glyphs.length;){const first=glyphs[index];if(!hanUnit(first.text)){units.push(first);index++;continue;}let end=index+1;while(end<glyphs.length&&hanUnit(glyphs[end].text)&&boundary(glyphs[end].index)===boundary(first.index))end++;
  const run=glyphs.slice(index,end),plain=run.map(item=>[...item.text][0]).join(''),independent=/^[甲乙丙丁戊己庚辛壬癸]{2}$/.test(plain)||/^[子丑寅卯辰巳午未申酉戌亥]{2}$/.test(plain);
  if(run.length===2&&!independent&&canPair(first.index)&&canPair(run[1].index))units.push({text:run.map(item=>item.text).join(''),index:first.index,length:run.reduce((sum,item)=>sum+item.length,0)});else units.push(...run);index=end;
 }return units;
}
const ns='http://www.w3.org/2000/svg',ids=new WeakMap<Element,string>();let nextId=0;
const matrix=(m:DOMMatrix|SVGMatrix):FacingMatrix=>({a:m.a,b:m.b,c:m.c,d:m.d,e:m.e,f:m.f});
const box=(b:DOMRect|SVGRect):FacingBox=>({x:b.x,y:b.y,width:b.width,height:b.height});
const center=(b:FacingBox)=>({x:b.x+b.width/2,y:b.y+b.height/2});
const properties=['font-family','font-size','font-weight','font-style','font-stretch','font-variant','font-kerning','font-feature-settings','font-variation-settings','letter-spacing','word-spacing','dominant-baseline','alignment-baseline','fill','fill-opacity','stroke','stroke-width','stroke-opacity','paint-order','color','text-rendering','shape-rendering'];
function stableId(element:Element){let id=ids.get(element);if(!id){id='facing-'+(++nextId);ids.set(element,id);}return id;}
function plainStyles(element:SVGElement,svg:SVGSVGElement,cache:Map<SVGElement,Readonly<Record<string,string>>>){
 const known=cache.get(element);if(known)return known;const css=getComputedStyle(element),styles:Record<string,string>={};for(const property of properties)styles[property]=css.getPropertyValue(property);
 let opacity=1;for(let node:Element|null=element;node&&node!==svg;node=node.parentElement)opacity*=Number(getComputedStyle(node).opacity)||0;
 styles.opacity=String(opacity);styles['text-anchor']='start';styles['writing-mode']='horizontal-tb';styles['text-orientation']='upright';styles['baseline-shift']='0';cache.set(element,styles);return styles;
}
/** Mirror SVG's ordinary whitespace collapse while keeping each character's style owner. */
function renderedText(text:SVGTextElement){
 const items:{value:string;owner:SVGElement;node:Node}[]=[];
 const walk=(node:Node)=>{if(node.nodeType===Node.TEXT_NODE){const owner=node.parentElement as unknown as SVGElement;for(const value of node.textContent||'')items.push({value,owner,node});return;}if(node instanceof Element&&node.matches('title,desc'))return;node.childNodes.forEach(walk);};walk(text);
 // Array.from above uses code points. Expand the owner map back to UTF-16 because
 // SVG getExtentOfChar and Intl.Segmenter indices both use UTF-16 in Chromium.
 const white=getComputedStyle(text).whiteSpace,preserve=/pre|break-spaces/.test(white),normalized:typeof items=[];
 for(const item of items){const collapsible=/^[\t\n\r ]$/.test(item.value);if(!preserve&&collapsible){if(!normalized.length||normalized.at(-1)!.value===' ')continue;normalized.push({...item,value:' '});}else normalized.push(item);}
 if(!preserve&&normalized.at(-1)?.value===' ')normalized.pop();
 const unpack=(source:typeof items)=>{const owners:SVGElement[]=[],nodes:Node[]=[];let value='';for(const item of source){value+=item.value;for(let n=0;n<item.value.length;n++){owners.push(item.owner);nodes.push(item.node);}}return {value,owners,nodes};};
 const normalizedRun=unpack(normalized),raw=unpack(items),count=text.getNumberOfChars();
 if(normalizedRun.value.length===count)return normalizedRun;if(raw.value.length===count)return raw;
 throw new Error(`文字字形索引暂不支持：${text.getAttribute('data-canvas-plain-text')||raw.value}（${count}/${normalizedRun.value.length}）`);
}
type FacingUnit={text:string;index:number;length:number;indices?:number[]};
/** Automatic spread creates one tspan per character; the declared term remains one word. */
function semanticTextUnits(text:SVGTextElement,run:ReturnType<typeof renderedText>,svg:SVGSVGElement,styles:Map<SVGElement,Readonly<Record<string,string>>>):FacingUnit[]{
 const basic=segmentFacingUnits(run.value,index=>run.nodes[index]),groups=new Map<Element,ReturnType<typeof segmentFacingGraphemes>>();
 for(const item of segmentFacingGraphemes(run.value)){
  if(!item.text.trim())continue;const owner=run.owners[item.index]||text,declared=owner.closest('[data-term-name]');
  const term=declared&&(declared===text||text.contains(declared))?declared:text.hasAttribute('data-label-primary')?text:null;if(!term)continue;
  const list=groups.get(term)||[];list.push(item);groups.set(term,list);
 }
 const overrides:FacingUnit[]=[];
 for(const items of groups.values()){
  const name=items.map(item=>item.text).join('');
  if(items.length!==2||!items.every(item=>hanUnit(item.text)))continue;
  const characters=items.map(item=>[...item.text][0]).join('');if(/^[甲乙丙丁戊己庚辛壬癸]{2}$/.test(characters)||/^[子丑寅卯辰巳午未申酉戌亥]{2}$/.test(characters))continue;
  const first=plainStyles(run.owners[items[0].index]||text,svg,styles),second=plainStyles(run.owners[items[1].index]||text,svg,styles);if(JSON.stringify(first)!==JSON.stringify(second))continue;
  const start=items[0].index,end=items[1].index+items[1].length;overrides.push({text:name,index:start,length:end-start,indices:items.flatMap(item=>Array.from({length:item.length},(_,offset)=>item.index+offset))});
 }
 if(!overrides.length)return basic;
 return basic.flatMap(item=>{const word=overrides.find(word=>item.index>=word.index&&item.index<word.index+word.length);return word?item.index===word.index?[word]:[]:[item];});
}
function unionBounds(values:FacingBox[]):FacingBox{const x=Math.min(...values.map(value=>value.x)),y=Math.min(...values.map(value=>value.y));return {x,y,width:Math.max(...values.map(value=>value.x+value.width))-x,height:Math.max(...values.map(value=>value.y+value.height))-y};}
function visible(element:SVGElement){const css=getComputedStyle(element);return css.display!=='none'&&css.visibility!=='hidden'&&css.visibility!=='collapse';}
/** Read the source only. The external compass bearing is deliberately absent from getCTM. */
function* targetGroups(svg:SVGSVGElement){
 const root=svg.querySelector<SVGGElement>('[data-world]')||svg,styles=new Map<SVGElement,Readonly<Record<string,string>>>();
 for(const element of root.querySelectorAll<SVGTextElement|SVGImageElement>('text,image[data-canvas-emoji-image]')){
  const targets:CanvasFacingTarget[]=[];
  if(element.closest('defs,mask,clipPath,[data-compass-facing-owned],[data-layout-cover],[data-motion-cover],[data-ui="motion-proxy"]')||!visible(element))continue;
  const ctm=element.getCTM();if(!ctm)continue;const m=matrix(ctm),scale={x:Math.hypot(m.a,m.b),y:Math.hypot(m.c,m.d)},baseAngleDeg=Math.atan2(m.b,m.a)*180/Math.PI;
  if(!scale.x||!scale.y)continue;
  if(element.tagName.toLowerCase()==='image'){
   const bounds=box(element.getBBox());if(!bounds.width||!bounds.height)continue;const localCenter=center(bounds);
   targets.push({id:stableId(element),kind:'emoji',text:element.getAttribute('data-canvas-emoji-image')||'',element:element as SVGImageElement,sourceElement:element as SVGImageElement,styleElement:element,characterIndex:0,characterLength:0,center:transformFacingPoint(localCenter,m),localCenter,localBounds:bounds,start:{x:bounds.x,y:bounds.y},matrix:m,scale,baseAngleDeg,characterAngleDeg:0,styles:plainStyles(element,svg,styles),localOffset:{x:0,y:0}});yield targets;continue;
  }
  const text=element as SVGTextElement,run=renderedText(text);
  for(const segment of semanticTextUnits(text,run,svg,styles)){
   if(!segment.text.trim())continue;
   const bounds=unionBounds((segment.indices||Array.from({length:segment.length},(_,index)=>segment.index+index)).map(index=>box(text.getExtentOfChar(index))));if(!bounds.width||!bounds.height)continue;
   const localCenter=center(bounds),start=text.getStartPositionOfChar(segment.index),styleElement=run.owners[segment.index]||text;
   targets.push({id:stableId(text)+':'+segment.index,kind:'text',text:segment.text,element:text,sourceElement:text,styleElement,characterIndex:segment.index,characterLength:segment.length,center:transformFacingPoint(localCenter,m),localCenter,localBounds:bounds,start:{x:start.x,y:start.y},matrix:m,scale,baseAngleDeg,characterAngleDeg:text.getRotationOfChar(segment.index),styles:plainStyles(styleElement,svg,styles),localOffset:{x:0,y:0}});
  }yield targets;
 }
}
export function collectFacingTargets(svg:SVGSVGElement):CanvasFacingTarget[]{return [...targetGroups(svg)].flat();}
export interface CanvasTextFacingOptions {signal?:AbortSignal;isCurrent?:()=>boolean;}
const checkCurrent=(options:CanvasTextFacingOptions)=>{throwIfWorkAborted(options.signal);if(options.isCurrent&&!options.isCurrent())throw new DOMException('宫盘文字已更新','AbortError');};
let yieldCount=0;
const yieldFacing=()=>{const scheduler=(globalThis as unknown as {scheduler?:{yield?:()=>Promise<void>}}).scheduler;return scheduler?.yield&&++yieldCount%8!==0?scheduler.yield():new Promise<void>(resolve=>setTimeout(resolve,0));};
export async function collectFacingTargetsAsync(svg:SVGSVGElement,options:CanvasTextFacingOptions={}):Promise<CanvasFacingTarget[]>{
 const targets:CanvasFacingTarget[]=[];let start=performance.now(),groups=0;checkCurrent(options);
 for(const group of targetGroups(svg)){targets.push(...group);if(++groups%12===0||performance.now()-start>=6){await yieldFacing();checkCurrent(options);start=performance.now();}}
 checkCurrent(options);return targets;
}
function semanticAttributes(source:SVGElement,element:SVGElement){
 const owner=source.closest('[data-ring-id]'),term=source.getAttribute('data-term-name')||source.closest('[data-term-name]')?.getAttribute('data-term-name')||source.closest('text')?.getAttribute('data-canvas-plain-text')||source.textContent?.trim();
 if(term)element.setAttribute('data-term-name',term);
 for(const name of ['data-ring-id','data-ring-system','data-ring-binding','data-ring-name','data-ring-index']){const value=owner?.getAttribute(name);if(value!==null&&value!==undefined)element.setAttribute(name,value);}
 for(const name of ['data-event-palace','data-cell-palace','data-element-owner','data-element']){const value=source.closest('['+name+']')?.getAttribute(name);if(value!==null&&value!==undefined)element.setAttribute(name,value);}
}
/** A standalone glyph: no frame, badge rectangle, or parent-group rotation is copied. */
export function createFacingGlyphElement(target:CanvasFacingTarget):SVGTextElement|SVGImageElement{
 const element=document.createElementNS(ns,target.kind==='emoji'?'image':'text') as SVGTextElement|SVGImageElement;
 for(const [name,value] of Object.entries(target.styles))if(value)element.style.setProperty(name,value);
 if(target.kind==='text'){element.setAttribute('x',String(target.start.x));element.setAttribute('y',String(target.start.y));element.textContent=target.text;}
 else {const original=target.sourceElement;for(const name of ['x','y','width','height','href','preserveAspectRatio','data-canvas-emoji-image']){const value=original.getAttribute(name);if(value!==null)element.setAttribute(name,value);}element.setAttribute('preserveAspectRatio',original.getAttribute('preserveAspectRatio')||'none');}
 element.setAttribute('data-compass-facing-glyph',target.id);element.setAttribute('aria-hidden','true');semanticAttributes(target.styleElement,element);glyphSources.set(element,target.styleElement);return element;
}
export interface CanvasTextFacingController {
 readonly targets:readonly CanvasFacingTarget[];readonly overlay:SVGGElement;
 paint:(bearing:number)=>void;setBitmapMode:(enabled:boolean)=>void;
 withSource:<T>(capture:()=>T|Promise<T>)=>Promise<T>;dispose:()=>void;
}
const controllers=new WeakMap<SVGSVGElement,CanvasTextFacingController>();
export function currentCanvasTextFacingController(svg:SVGSVGElement){return controllers.get(svg)||null;}
const glyphSources=new WeakMap<Element,Element>();
export function sourceCanvasTextFacingElement(element:Element):Element{const glyph=element.closest('[data-compass-facing-glyph]');return glyph&&glyphSources.get(glyph)||element;}
function* controllerSteps(svg:SVGSVGElement,targets:CanvasFacingTarget[]):Generator<void,CanvasTextFacingController|undefined>{
 const overlay=document.createElementNS(ns,'g'),units=new Map<string,SVGGElement>(),originals=new Map<SVGElement,{value:string;priority:string;attribute:string|null}>();let committed=false;
 overlay.setAttribute('data-compass-facing-owned','true');overlay.setAttribute('data-ui','compass-facing');overlay.style.visibility='hidden';svg.appendChild(overlay);
 const restoreSources=()=>{for(const [element,old] of originals){if(old.value)element.style.setProperty('visibility',old.value,old.priority);else element.style.removeProperty('visibility');}};
 const restoreAttributes=()=>{for(const [element,old] of originals){if(old.attribute===null)element.removeAttribute('data-compass-facing-source');else element.setAttribute('data-compass-facing-source',old.attribute);}};
 try{
 const rootMatrix=svg.getCTM();if(!rootMatrix)throw new Error('当前宫盘没有可用的文字坐标');const initialInverse=invertFacing(matrix(rootMatrix));
 for(let index=0;index<targets.length;index++){const target=targets[index],unit=document.createElementNS(ns,'g');unit.setAttribute('data-compass-facing-transform',target.id);unit.setAttribute('data-compass-facing-owned','true');unit.setAttribute('transform',facingMatrixText(multiplyFacing(initialInverse,facingMatrix(target,0))));const glyph=createFacingGlyphElement(target);unit.appendChild(glyph);overlay.appendChild(unit);units.set(target.id,unit);target.element=glyph;if(index%32===31)yield;}
 // Batch all glyph ink reads before the first correction write. Different
 // dominant-baselines, tspan fonts and rotated characters keep their own center.
 const corrections:{target:CanvasFacingTarget;bounds:FacingBox;offset:FacingPoint}[]=[];
 for(let index=0;index<targets.length;index++){const target=targets[index],bounds=box(target.element.getBBox()),actual=center(bounds);corrections.push({target,bounds,offset:{x:target.localCenter.x-actual.x,y:target.localCenter.y-actual.y}});if(index%48===47)yield;}
 for(let index=0;index<corrections.length;index++){const {target,bounds,offset}=corrections[index];target.localBounds=bounds;target.localOffset=offset;if(offset.x||offset.y)target.element.setAttribute('transform',`translate(${offset.x} ${offset.y})`);if(index%64===63)yield;}
 // Commit in one turn: the original remains visible throughout cooperative preparation.
 for(const target of targets){const element=target.sourceElement;if(originals.has(element))continue;originals.set(element,{value:element.style.getPropertyValue('visibility'),priority:element.style.getPropertyPriority('visibility'),attribute:element.getAttribute('data-compass-facing-source')});element.setAttribute('data-compass-facing-source','true');element.style.setProperty('visibility','hidden','important');}
 overlay.style.removeProperty('visibility');let disposed=false,bitmap=false,bearing=0,painted=0,sourceDepth=0;
 const hideSources=()=>{for(const element of originals.keys())element.style.setProperty('visibility','hidden','important');};
 const paint=(angle:number)=>{if(!Number.isFinite(angle)||disposed)return;bearing=angle;if(bitmap||sourceDepth||painted===angle)return;const root=svg.getCTM();if(!root)return;const inverse=invertFacing(matrix(root));for(const target of targets)units.get(target.id)!.setAttribute('transform',facingMatrixText(multiplyFacing(inverse,facingMatrix(target,angle))));painted=angle;};
 const controller:CanvasTextFacingController={targets,overlay,paint,setBitmapMode(value){if(disposed||bitmap===value)return;bitmap=value;if(!bitmap){painted=NaN;paint(bearing);}},async withSource(capture){if(disposed)return await capture();sourceDepth++;overlay.style.display='none';restoreSources();try{return await capture();}finally{sourceDepth--;if(!disposed&&sourceDepth===0){hideSources();overlay.style.removeProperty('display');painted=NaN;paint(bearing);}}},dispose(){if(disposed)return;disposed=true;restoreSources();restoreAttributes();overlay.remove();if(controllers.get(svg)===controller)controllers.delete(svg);}};
 const byId=new Map(targets.map(target=>[target.id,target]));
 overlay.addEventListener('click',event=>{
  const glyph=(event.target as Element|null)?.closest('[data-compass-facing-glyph]'),target=glyph&&byId.get(glyph.getAttribute('data-compass-facing-glyph')!);if(!target||!target.styleElement.isConnected)return;
  // Delegate through the real jade-door/gui-net/event ancestors, once only.
  event.stopPropagation();const forwarded=new MouseEvent('click',{bubbles:true,cancelable:true,composed:true,view:window,detail:event.detail,screenX:event.screenX,screenY:event.screenY,clientX:event.clientX,clientY:event.clientY,button:event.button,buttons:event.buttons,ctrlKey:event.ctrlKey,shiftKey:event.shiftKey,altKey:event.altKey,metaKey:event.metaKey});
  if(!target.styleElement.dispatchEvent(forwarded))event.preventDefault();
 });
 controllers.set(svg,controller);committed=true;return controller;
 }finally{if(!committed){restoreSources();restoreAttributes();overlay.remove();}}
}
export function createCanvasTextFacingController(svg:SVGSVGElement):CanvasTextFacingController{
 controllers.get(svg)?.dispose();const steps=controllerSteps(svg,collectFacingTargets(svg));for(;;){const step=steps.next();if(step.done){if(!step.value)throw new Error('文字正立准备未完成');return step.value;}}
}
export async function createCanvasTextFacingControllerAsync(svg:SVGSVGElement,options:CanvasTextFacingOptions={}):Promise<CanvasTextFacingController>{
 checkCurrent(options);controllers.get(svg)?.dispose();const targets=await collectFacingTargetsAsync(svg,options),steps=controllerSteps(svg,targets);
 try{for(;;){checkCurrent(options);const step=steps.next();if(step.done){if(!step.value)throw new Error('文字正立准备未完成');return step.value;}await yieldFacing();}}
 catch(error){steps.return(undefined);throw error;}
}
/** Ordinary export/map captures use the untouched source geometry, then resume facing. */
export async function withCanvasTextFacingSource<T>(svg:SVGSVGElement,capture:()=>T|Promise<T>):Promise<T>{
 svg.dispatchEvent(new CustomEvent('qinglan-facing-source-capture',{detail:{active:true}}));
 try{const controller=controllers.get(svg);return controller?await controller.withSource(capture):await capture();}
 finally{svg.dispatchEvent(new CustomEvent('qinglan-facing-source-capture',{detail:{active:false}}));}
}

/** Cache observers may ignore our display-only writes, but not a real font/text change. */
export function isCanvasTextFacingMutation(record:MutationRecord){
 const target=record.target instanceof Element?record.target:record.target.parentElement;
 if(target?.closest('[data-compass-facing-owned]'))return true;
 if(record.type==='attributes'&&record.attributeName==='data-compass-facing-source')return true;
 if(record.type==='attributes'&&record.attributeName==='style'&&target?.hasAttribute('data-compass-facing-source')){
  const clean=(value:string|null)=>{const scratch=document.createElement('span').style;scratch.cssText=value||'';scratch.removeProperty('visibility');return [...scratch].sort().map(name=>name+':'+scratch.getPropertyValue(name)+'!'+scratch.getPropertyPriority(name)).join(';');};
  return clean(record.oldValue)===clean(target.getAttribute('style'));
 }
 if(record.type==='childList'){const nodes=[...record.addedNodes,...record.removedNodes];return nodes.length>0&&nodes.every(node=>node instanceof Element&&node.hasAttribute('data-compass-facing-owned'));}
 return false;
}
