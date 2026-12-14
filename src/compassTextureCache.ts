import {captureCompassSnapshotSurface,type CompassSnapshotSurface} from './compassSnapshotSurface';
import {observeCanvasViewportResize} from './canvasViewportResize';
import {createCompassGlyphLayer,type CompassGlyphLayer} from './compassGlyphLayer';
import {createFacingPreparation} from './useStaticCanvasTextFacing';
import {multiplyFacing,transformFacingPoint,isCanvasTextFacingMutation,type CanvasTextFacingController,type CanvasFacingTarget} from './canvasTextFacing';
import {createCompassGlyphAtlas,hitCompassGlyph,retireCompassGlyphLease,registerCompassGlyphHitResolver,type CompassGlyphAtlas,type CompassMotionFacingHandoff} from './compassGlyphAtlas';

/** Cache the plate separately from the characters. Each character follows its
 * own center while its glyph stays upright on the screen. */
export function createCompassTextureCache(frame:HTMLElement){
 const svg=frame.querySelector<SVGSVGElement>('.canvas-viewport > svg'),viewport=svg?.parentElement;
 if(!svg||!viewport)return {enable:(_value:boolean,_retain=false,_tracking=true)=>{},moving:(_value:boolean)=>{},paint:(_bearing:number|null)=>{},dispose:()=>{}};
 let enabled=false,tracking=false,bitmapFailed=false,moving=false,disposed=false,generation=0,sourceCaptures=0,motionPhases=0,bearing=0,timer:ReturnType<typeof setTimeout>|null=null;
 let pending:AbortController|null=null,surface:CompassSnapshotSurface|null=null,pausedByCache=false;
 let facing:CanvasTextFacingController|null=null,atlas:CompassGlyphAtlas|null=null,glyphCanvas:HTMLCanvasElement|null=null,glyphLayer:CompassGlyphLayer|null=null,glyphWidth=0,glyphHeight=0;
 const worldMatrix=()=>svg.querySelector<SVGGElement>('[data-world]')?.getCTM?.();
 let facingMatrix:DOMMatrix|null|undefined;
 let glyphSources=new Map<string,CanvasFacingTarget>();
 const rememberSources=(targets:readonly CanvasFacingTarget[])=>{glyphSources=new Map(targets.filter(target=>target.sourceElement.isConnected).map(target=>[target.id,target]));};
 const pause=()=>{if(!svg.animationsPaused()){svg.pauseAnimations();pausedByCache=true;}};
 const resume=()=>{if(pausedByCache){if(!svg.closest('[data-upright-active="true"]'))svg.unpauseAnimations();pausedByCache=false;}};
 const paint=()=>{facing?.paint(bearing);if(!glyphCanvas||!glyphLayer||!atlas)return;glyphCanvas.style.transform=`rotate(${-bearing}deg)`;glyphLayer.paint(bearing);};
 const showVector=()=>{delete viewport.dataset.compassTexture;if(surface)surface.canvas.style.visibility='hidden';if(!pending)resume();};
 const stopPending=()=>{if(timer!==null)clearTimeout(timer);timer=null;pending?.abort();pending=null;};
 const clearBitmap=()=>{
  generation++;stopPending();delete viewport.dataset.compassTextureReady;showVector();
  surface?.dispose();surface=null;glyphLayer?.dispose();glyphLayer=null;
  atlas?.dispose();atlas=null;glyphCanvas?.remove();glyphCanvas=null;glyphSources.clear();
 };
 const restoreFacing=()=>{
  if(!facing)return;
  if(facing.overlay.parentNode!==svg)svg.appendChild(facing.overlay);
  facing.setBitmapMode(false);facing.paint(bearing);
 };
 const bitmapFallback=()=>{bitmapFailed=true;clearBitmap();restoreFacing();};
 const clearScene=()=>{
  preparation.reset();clearBitmap();bitmapFailed=false;
  facing?.dispose();facing=null;
 };
 const ready=()=>{
  const world=svg.querySelector<SVGGElement>('[data-world]');
  return enabled&&!disposed&&!sourceCaptures&&!motionPhases&&document.visibilityState!=='hidden'&&svg.dataset.motionTextActive!=='true'&&!!world&&world.dataset.layoutPreparing!=='true'&&world.dataset.motionPreparing!=='true'&&Number(world.dataset.motionActive||0)===0&&!frame.closest('.infinite-stage')?.querySelector('[data-layout-cover],[data-motion-cover],[data-ui="motion-proxy"]');
 };
 // A single SVG controller owns the source for both zero bearing and tracking.
 // Only the optional bitmap work waits for 400 ms of stable chart geometry.
 const preparation=createFacingPreparation(svg,()=>!facing&&ready(),face=>{
  facing=face;facingMatrix=worldMatrix();face.paint(bearing);schedule();
 });
 const usable=()=>tracking&&!bitmapFailed&&ready()&&getComputedStyle(svg).overflow==='hidden';
 const mountGlyphLayer=(width:number,height:number,ratio:number)=>{
  if(!atlas||!facing)throw new Error('宫盘文字已更新');
  const layer=createCompassGlyphLayer(atlas,width,height,ratio,bitmapFallback);
  if(!layer)throw new Error('文字显示不可用');
  glyphLayer=layer;glyphCanvas=layer.canvas;glyphWidth=width;glyphHeight=height;
  const canvas=layer.canvas;canvas.dataset.glyphBackend=layer.backend;
  Object.assign(canvas.style,{position:'absolute',inset:'0',width:width+'px',height:height+'px',pointerEvents:'none',transformOrigin:'center'});
  canvas.dataset.compassGlyphLayer='true';canvas.dataset.compassGlyphCount=String(atlas.sprites.length);canvas.setAttribute('aria-hidden','true');
  viewport.append(canvas);facing.setBitmapMode(true);facing.overlay.remove();paint();
 };
 const schedule=()=>{
  if(!facing){preparation.schedule();return;}
  if(surface||pending||timer!==null||!usable())return;
  timer=setTimeout(async()=>{
   timer=null;if(!facing||!usable())return;
   const requestGeneration=generation,controller=new AbortController(),started=performance.now();pending=controller;pause();
   const options={pixelRatio:Math.min(devicePixelRatio||1,3),maxSide:3072,cooperative:true,signal:controller.signal,isCurrent:()=>requestGeneration===generation&&usable()};
   try{
    if(!glyphCanvas){
     if(!atlas){
      const letters=await createCompassGlyphAtlas(facing.targets,options);
      if(!options.isCurrent()){letters.dispose();return;}
      atlas=letters;rememberSources(facing.targets);
     }
     const css=getComputedStyle(svg),width=parseFloat(css.width)||svg.clientWidth,height=parseFloat(css.height)||svg.clientHeight;
     mountGlyphLayer(width,height,Math.min(options.pixelRatio,3072/width,3072/height));
     performance.measure('compass-glyph:prepared',{start:started,end:performance.now()});
    }
    const prepared=await captureCompassSnapshotSurface(svg,{...options,omitText:true});
    if(!options.isCurrent()){prepared.dispose();return;}
    surface=prepared;prepared.canvas.style.visibility=moving?'visible':'hidden';viewport.insertBefore(prepared.canvas,glyphCanvas);if(moving)viewport.dataset.compassTexture='true';
    viewport.dataset.compassTextureReady='true';performance.measure('compass-texture:prepared',{start:started,end:performance.now()});
   }catch{
    // A stale request must never tear down a newer scene or a transferred atlas.
    if(pending===controller)bitmapFallback();
   }finally{
    if(controller.signal.aborted)performance.measure('compass-texture:cancelled',{start:started,end:performance.now()});
    if(pending===controller)pending=null;if(!moving&&!pending)resume();
   }
  },400);
 };
 const invalidate=()=>{clearScene();if(enabled&&moving)pause();schedule();};
 const backgroundOnly=(record:MutationRecord)=>{const target=record.target instanceof Element?record.target:record.target.parentElement,selector='[data-fixed-frame],[data-ui="auspice-effects"],[data-ui="auspice-cell-inlay"],[data-ui="fortune-direction"]';if(target?.closest(selector))return true;if(record.type==='attributes'&&(record.attributeName==='data-auspice-ink'||target?.hasAttribute('data-world')&&/^data-(auspice-|fortune-|danger-|gold-)/.test(record.attributeName||'')))return true;return record.type==='childList'&&[...record.addedNodes,...record.removedNodes].length>0&&[...record.addedNodes,...record.removedNodes].every(node=>node instanceof Element&&node.matches(selector));};
 const invalidateBackground=()=>{if(!surface&&!pending)return;generation++;stopPending();delete viewport.dataset.compassTextureReady;showVector();surface?.dispose();surface=null;if(enabled&&moving)pause();schedule();};
 const displayMetadata=(record:MutationRecord)=>record.type==='attributes'&&(record.target===svg&&/^data-(static-text-facing-error|motion-text-(active|prepared))$/.test(record.attributeName||'')||(record.target as Element).hasAttribute?.('data-world')&&/^data-(motion-(frames|active|last|starts|proxy-phases|proxy-latency-ms)|layout-(phases|work-ms|max-task-ms|latency-ms|skipped|ms))$/.test(record.attributeName||''));
 // Tracking refits octagons and squares. This changes only translation and
 // uniform scale, so reproject existing glyphs before the next browser paint.
 const refitFacing=()=>{
  const next=worldMatrix();
  if(!facing||!facingMatrix||!next)return false;
  const delta=next.multiply(facingMatrix.inverse());
  if(!Number.isFinite(delta.a)||delta.a<=0||delta.a!==delta.d||delta.b||delta.c)return false;
  if(next.a===facingMatrix.a&&next.d===facingMatrix.d&&next.e===facingMatrix.e&&next.f===facingMatrix.f)return true;
  clearBitmap();bitmapFailed=false;facingMatrix=next;
  for(const target of facing.targets){
   target.matrix=multiplyFacing(delta,target.matrix);
   target.center=transformFacingPoint(target.center,delta);
   target.scale={x:target.scale.x*delta.a,y:target.scale.y*delta.a};
  }
  facing.setBitmapMode(true); // Reset the controller's last painted angle.
  restoreFacing();schedule();return true;
 };
 const observer=new MutationObserver(records=>{
  const relevant=records.filter(record=>!isCanvasTextFacingMutation(record)&&!displayMetadata(record));
  if(!relevant.length){schedule();return;}
  const changes=relevant.filter(record=>!backgroundOnly(record));
  if(!changes.length){invalidateBackground();return;}
  if(changes.every(record=>record.attributeName==='transform'&&(record.target as Element).hasAttribute('data-world'))&&refitFacing())return;
  invalidate();
 });observer.observe(svg,{attributes:true,attributeOldValue:true,characterData:true,childList:true,subtree:true});
 const resize=observeCanvasViewportResize(svg,invalidate);
 document.fonts?.addEventListener('loadingdone',invalidate);
 const sourceNeeded=()=>{if(atlas&&facing){const targets=atlas.sprites.map(sprite=>glyphSources.get(sprite.id)).filter((target):target is CanvasFacingTarget=>!!target);if(targets.length===atlas.sprites.length){retireCompassGlyphLease(svg,{atlas,targets,width:glyphWidth,height:glyphHeight,bearing});atlas=null;}}invalidate();},sourceCapture=(event:Event)=>{const active=(event as CustomEvent<{active:boolean}>).detail.active;sourceCaptures=Math.max(0,sourceCaptures+(active?1:-1));if(active)invalidate();else schedule();};
 const motionPhase=(event:Event)=>{const active=(event as CustomEvent<{active:boolean}>).detail.active;motionPhases=Math.max(0,motionPhases+(active?1:-1));if(active)invalidate();else schedule();};
 const handoff=(event:Event)=>{
  const data=(event as CustomEvent<CompassMotionFacingHandoff>).detail;if(data.accepted||disposed||!enabled||sourceCaptures||document.visibilityState==='hidden'||!data.isCurrent())return;
  clearScene();facing=data.face;facingMatrix=worldMatrix();atlas=data.atlas;glyphWidth=data.width;glyphHeight=data.height;
  rememberSources(data.targets);data.canvas.remove();data.canvas.width=data.canvas.height=0;data.accepted=true;
  if(tracking){
   try{mountGlyphLayer(data.width,data.height,Math.min(devicePixelRatio||1,3));}
   catch{bitmapFallback();}
  }else restoreFacing();
  if(moving)pause();schedule();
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
  enable(value:boolean,retain=false,follow=true){
   if(disposed||enabled===value&&tracking===follow&&(value||retain||!facing))return;
   enabled=value;tracking=follow;
   if(!enabled){
    if(retain&&surface&&tracking){showVector();return;}
    clearScene();return;
   }
   if(!tracking){clearBitmap();restoreFacing();bitmapFailed=false;}
   schedule();
  },
  paint(angle:number|null){bearing=angle??0;paint();},
  moving(value:boolean){if(disposed||moving===value)return;moving=value;if(value){pause();if(enabled&&surface){surface.canvas.style.visibility='visible';viewport.dataset.compassTexture='true';}else schedule();}else{showVector();schedule();}},
  dispose(){if(disposed)return;disposed=true;observer.disconnect();resize.disconnect();document.fonts?.removeEventListener('loadingdone',invalidate);unregisterHit();svg.removeEventListener('qinglan-canvas-source-needed',sourceNeeded);svg.removeEventListener('qinglan-facing-source-capture',sourceCapture);svg.removeEventListener('qinglan-motion-facing-phase',motionPhase);svg.removeEventListener('qinglan-motion-facing-handoff',handoff);viewport.removeEventListener('click',click,true);delete viewport.dataset.compassTextureReady;clearScene();},
 };
}
