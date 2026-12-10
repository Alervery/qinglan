import {captureCompassSnapshotSurface,type CompassSnapshotSurface} from './compassSnapshotSurface';
import {observeCanvasViewportResize} from './canvasViewportResize';
import {createCompassGlyphLayer,type CompassGlyphLayer} from './compassGlyphLayer';
import {createCanvasTextFacingControllerAsync,isCanvasTextFacingMutation,type CanvasTextFacingController,type CanvasFacingTarget} from './canvasTextFacing';
import {createCompassGlyphAtlas,hitCompassGlyph,retireCompassGlyphLease,registerCompassGlyphHitResolver,type CompassGlyphAtlas,type CompassMotionFacingHandoff} from './compassGlyphAtlas';

/** Cache the plate separately from the characters. Each character follows its
 * own center while its glyph stays upright on the screen. */
export function createCompassTextureCache(frame:HTMLElement){
 const svg=frame.querySelector<SVGSVGElement>('.canvas-viewport > svg'),viewport=svg?.parentElement;
 if(!svg||!viewport)return {enable:(_value:boolean,_retain=false)=>{},moving:(_value:boolean)=>{},paint:(_bearing:number|null)=>{},dispose:()=>{}};
 let enabled=false,moving=false,disposed=false,generation=0,glyphGeneration=0,sourceCaptures=0,motionPhases=0,bearing=0,timer:ReturnType<typeof setTimeout>|null=null;
 let pending:AbortController|null=null,surface:CompassSnapshotSurface|null=null,pausedByCache=false;
 let facing:CanvasTextFacingController|null=null,atlas:CompassGlyphAtlas|null=null,glyphCanvas:HTMLCanvasElement|null=null,glyphLayer:CompassGlyphLayer|null=null,glyphWidth=0,glyphHeight=0;
 const transferred=new WeakSet<CompassGlyphAtlas>();
 let glyphSources=new Map<string,CanvasFacingTarget>();
 const rememberSources=(targets:readonly CanvasFacingTarget[])=>{glyphSources=new Map(targets.filter(target=>target.sourceElement.isConnected).map(target=>[target.id,target]));};
 const pause=()=>{if(!svg.animationsPaused()){svg.pauseAnimations();pausedByCache=true;}};
 const resume=()=>{if(pausedByCache){if(!svg.closest('[data-upright-active="true"]'))svg.unpauseAnimations();pausedByCache=false;}};
 const paint=()=>{facing?.paint(bearing);if(!glyphCanvas||!glyphLayer||!atlas)return;glyphCanvas.style.transform=`rotate(${-bearing}deg)`;glyphLayer.paint(bearing);};
 const showVector=()=>{delete viewport.dataset.compassTexture;if(surface)surface.canvas.style.visibility='hidden';if(!pending)resume();};
 const stopPending=()=>{if(timer!==null)clearTimeout(timer);timer=null;pending?.abort();pending=null;};
 const clearFaces=()=>{facing?.dispose();facing=null;glyphLayer?.dispose();glyphLayer=null;atlas?.dispose();atlas=null;glyphCanvas?.remove();glyphCanvas=null;glyphSources.clear();};
 const clearSurface=()=>{showVector();surface?.dispose();surface=null;clearFaces();};
 const usable=()=>{
  const world=svg.querySelector<SVGGElement>('[data-world]');
  return enabled&&!disposed&&!sourceCaptures&&!motionPhases&&document.visibilityState!=='hidden'&&getComputedStyle(svg).overflow==='hidden'&&world&&world.dataset.layoutPreparing!=='true'&&world.dataset.motionPreparing!=='true'&&Number(world.dataset.motionActive||0)===0&&!frame.closest('.infinite-stage')?.querySelector('[data-layout-cover],[data-ui="motion-proxy"]');
 };
 const schedule=()=>{
  if(surface||pending||timer!==null||!usable())return;
  timer=setTimeout(async()=>{
   timer=null;if(!usable())return;
   const requestGeneration=generation,requestGlyphGeneration=glyphGeneration,controller=new AbortController(),started=performance.now();pending=controller;pause();
   const options={pixelRatio:Math.min(devicePixelRatio||1,3),maxSide:3072,cooperative:true,signal:controller.signal,isCurrent:()=>requestGeneration===generation&&!!usable()};
   let prepared:CompassSnapshotSurface|null=null,letters:CompassGlyphAtlas|null=null,face:CanvasTextFacingController|null=null,committed=false;
   try{
    if(facing&&atlas&&glyphCanvas){face=facing;letters=atlas;}
    else{
     face=await createCanvasTextFacingControllerAsync(svg,options);if(!options.isCurrent())throw new Error('宫盘已更新');facing=face;face.paint(bearing);
     letters=await createCompassGlyphAtlas(face.targets,options);if(!options.isCurrent())throw new Error('宫盘已更新');
     const css=getComputedStyle(svg),width=parseFloat(css.width)||svg.clientWidth,height=parseFloat(css.height)||svg.clientHeight,ratio=Math.min(options.pixelRatio,3072/width,3072/height);
     const layer=createCompassGlyphLayer(letters,width,height,ratio,invalidate);if(!layer)throw new Error('文字显示不可用');const canvas=layer.canvas;canvas.dataset.glyphBackend=layer.backend;
     Object.assign(canvas.style,{position:'absolute',inset:'0',width:width+'px',height:height+'px',pointerEvents:'none',transformOrigin:'center'});canvas.dataset.compassGlyphLayer='true';canvas.dataset.compassGlyphCount=String(letters.sprites.length);canvas.setAttribute('aria-hidden','true');
     atlas=letters;glyphCanvas=canvas;glyphLayer=layer;glyphWidth=width;glyphHeight=height;rememberSources(face.targets);viewport.append(canvas);face.setBitmapMode(true);
     // Opacity-zero SVG text still participates in screen-matrix layout.
     face.overlay.remove();paint();performance.measure('compass-glyph:prepared',{start:started,end:performance.now()});
    }
    prepared=await captureCompassSnapshotSurface(svg,{...options,omitText:true});if(!options.isCurrent())throw new Error('宫盘已更新');
    surface=prepared;prepared.canvas.style.visibility=moving?'visible':'hidden';viewport.insertBefore(prepared.canvas,glyphCanvas);if(moving)viewport.dataset.compassTexture='true';
    committed=true;viewport.dataset.compassTextureReady='true';performance.measure('compass-texture:prepared',{start:started,end:performance.now()});
   }catch{/* The original chart stays readable until its latest scene settles. */}
   finally{if(!committed){prepared?.dispose();const keep=requestGlyphGeneration===glyphGeneration&&facing===face&&atlas===letters&&!!glyphCanvas;if(!keep){if(letters&&!transferred.has(letters))letters.dispose();if(atlas===letters){atlas=null;glyphCanvas?.remove();glyphCanvas=null;glyphLayer?.dispose();glyphLayer=null;}if(facing===face)facing=null;face?.dispose();}}if(controller.signal.aborted)performance.measure('compass-texture:cancelled',{start:started,end:performance.now()});if(pending===controller)pending=null;if(!moving)resume();}
  },400);
 };
 const invalidate=()=>{generation++;glyphGeneration++;stopPending();delete viewport.dataset.compassTextureReady;clearSurface();if(enabled&&moving)pause();schedule();};
 const backgroundOnly=(record:MutationRecord)=>{const target=record.target instanceof Element?record.target:record.target.parentElement,selector='[data-ui="auspice-effects"],[data-ui="auspice-cell-inlay"],[data-ui="fortune-direction"]';if(target?.closest(selector))return true;if(record.type==='attributes'&&(record.attributeName==='data-auspice-ink'||target?.hasAttribute('data-world')&&/^data-(auspice-|fortune-|danger-|gold-)/.test(record.attributeName||'')))return true;return record.type==='childList'&&[...record.addedNodes,...record.removedNodes].length>0&&[...record.addedNodes,...record.removedNodes].every(node=>node instanceof Element&&node.matches(selector));};
 const invalidateBackground=()=>{if(!atlas||!facing||!glyphCanvas){invalidate();return;}generation++;stopPending();delete viewport.dataset.compassTextureReady;showVector();surface?.dispose();surface=null;if(enabled&&moving)pause();schedule();};
 const displayMetadata=(record:MutationRecord)=>record.type==='attributes'&&(record.target===svg&&/^data-motion-text-(active|prepared)$/.test(record.attributeName||'')||(record.target as Element).hasAttribute?.('data-world')&&/^data-(motion-(frames|active|last|starts|proxy-phases|proxy-latency-ms)|layout-(phases|work-ms|max-task-ms|latency-ms|skipped|ms))$/.test(record.attributeName||''));
 const observer=new MutationObserver(records=>{const relevant=records.filter(record=>!isCanvasTextFacingMutation(record)&&!displayMetadata(record));if(relevant.length)(relevant.every(backgroundOnly)?invalidateBackground:invalidate)();else schedule();});observer.observe(svg,{attributes:true,attributeOldValue:true,characterData:true,childList:true,subtree:true});
 const resize=observeCanvasViewportResize(svg,invalidate);
 document.fonts?.addEventListener('loadingdone',invalidate);
 const sourceNeeded=()=>{if(atlas&&facing&&glyphCanvas){const targets=atlas.sprites.map(sprite=>glyphSources.get(sprite.id)).filter((target):target is CanvasFacingTarget=>!!target);if(targets.length===atlas.sprites.length){transferred.add(atlas);retireCompassGlyphLease(svg,{atlas,targets,width:glyphWidth,height:glyphHeight,bearing});atlas=null;}}invalidate();},sourceCapture=(event:Event)=>{const active=(event as CustomEvent<{active:boolean}>).detail.active;sourceCaptures=Math.max(0,sourceCaptures+(active?1:-1));if(active)invalidate();else schedule();};
 const motionPhase=(event:Event)=>{const active=(event as CustomEvent<{active:boolean}>).detail.active;motionPhases=Math.max(0,motionPhases+(active?1:-1));if(active)invalidate();else schedule();};
 const handoff=(event:Event)=>{
  const data=(event as CustomEvent<CompassMotionFacingHandoff>).detail;if(data.accepted||disposed||!enabled||sourceCaptures||document.visibilityState==='hidden'||!data.isCurrent())return;
  const layer=createCompassGlyphLayer(data.atlas,data.width,data.height,Math.min(devicePixelRatio||1,3),invalidate);if(!layer)return;const canvas=layer.canvas;canvas.dataset.glyphBackend=layer.backend;data.canvas.remove();data.canvas.width=data.canvas.height=0;
  generation++;glyphGeneration++;stopPending();delete viewport.dataset.compassTextureReady;clearSurface();facing=data.face;atlas=data.atlas;glyphCanvas=canvas;glyphLayer=layer;glyphWidth=data.width;glyphHeight=data.height;
  Object.assign(canvas.style,{position:'absolute',inset:'0',width:data.width+'px',height:data.height+'px',pointerEvents:'none',transformOrigin:'center',visibility:'visible',opacity:'1'});canvas.dataset.compassGlyphLayer='true';canvas.dataset.compassGlyphCount=String(data.atlas.sprites.length);rememberSources(data.targets);viewport.append(canvas);facing.setBitmapMode(true);facing.overlay.remove();paint();if(moving)pause();data.accepted=true;schedule();
 };
 const hitSource=(clientX:number,clientY:number)=>{
  if(!atlas||!facing||!glyphCanvas)return null;
  const rect=glyphCanvas.getBoundingClientRect();if(!rect.width||!rect.height)return null;
  const index=hitCompassGlyph(atlas,bearing,glyphWidth,glyphHeight,(clientX-rect.left)*glyphWidth/rect.width,(clientY-rect.top)*glyphHeight/rect.height),target=glyphSources.get(atlas.sprites[index]?.id)?.styleElement;return target?.isConnected?target:null;
 };
 const unregisterHit=registerCompassGlyphHitResolver(svg,hitSource),forwarded=new WeakSet<Event>(),click=(event:MouseEvent)=>{
  if(forwarded.has(event))return;const target=hitSource(event.clientX,event.clientY);if(!target)return;
  event.stopPropagation();const copy=new MouseEvent('click',{bubbles:true,cancelable:true,clientX:event.clientX,clientY:event.clientY,screenX:event.screenX,screenY:event.screenY,button:event.button,buttons:event.buttons,ctrlKey:event.ctrlKey,altKey:event.altKey,shiftKey:event.shiftKey,metaKey:event.metaKey,detail:event.detail});forwarded.add(copy);target.dispatchEvent(copy);
 };
 svg.addEventListener('qinglan-canvas-source-needed',sourceNeeded);svg.addEventListener('qinglan-facing-source-capture',sourceCapture);
 svg.addEventListener('qinglan-motion-facing-phase',motionPhase);svg.addEventListener('qinglan-motion-facing-handoff',handoff);
 viewport.addEventListener('click',click,true);
 return {
  enable(value:boolean,retain=false){if(disposed||enabled===value&&(value||retain||!surface))return;enabled=value;if(value)schedule();else{generation++;stopPending();if(retain&&surface){showVector();return;}glyphGeneration++;delete viewport.dataset.compassTextureReady;clearSurface();}},
  paint(angle:number|null){bearing=angle??0;paint();},
  moving(value:boolean){if(disposed||moving===value)return;moving=value;if(value){pause();if(enabled&&surface){surface.canvas.style.visibility='visible';viewport.dataset.compassTexture='true';}else schedule();}else{showVector();schedule();}},
  dispose(){if(disposed)return;disposed=true;generation++;glyphGeneration++;stopPending();observer.disconnect();resize.disconnect();document.fonts?.removeEventListener('loadingdone',invalidate);unregisterHit();svg.removeEventListener('qinglan-canvas-source-needed',sourceNeeded);svg.removeEventListener('qinglan-facing-source-capture',sourceCapture);svg.removeEventListener('qinglan-motion-facing-phase',motionPhase);svg.removeEventListener('qinglan-motion-facing-handoff',handoff);viewport.removeEventListener('click',click,true);delete viewport.dataset.compassTextureReady;clearSurface();},
 };
}
