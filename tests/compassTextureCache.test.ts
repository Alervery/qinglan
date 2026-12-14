import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {createCompassTextureCache} from '../src/compassTextureCache';

const mocks=vi.hoisted(()=>({prepare:vi.fn(),atlas:vi.fn(),layer:vi.fn(),snapshot:vi.fn()}));
vi.mock('../src/canvasTextFacing',async importOriginal=>({
 ...await importOriginal<typeof import('../src/canvasTextFacing')>(),createCanvasTextFacingControllerAsync:mocks.prepare,isCanvasTextFacingMutation:()=>false,
}));
vi.mock('../src/compassGlyphAtlas',()=>({createCompassGlyphAtlas:mocks.atlas,registerCompassGlyphHitResolver:()=>()=>{}}));
vi.mock('../src/compassGlyphLayer',()=>({createCompassGlyphLayer:mocks.layer}));
vi.mock('../src/compassSnapshotSurface',()=>({captureCompassSnapshotSurface:mocks.snapshot}));

beforeEach(()=>{
 vi.useFakeTimers();
 vi.stubGlobal('document',{visibilityState:'visible'});
 vi.stubGlobal('devicePixelRatio',1);
 vi.stubGlobal('getComputedStyle',()=>({overflow:'hidden',width:'400px',height:'400px'}));
 vi.stubGlobal('ResizeObserver',class {observe(){}disconnect(){}});
 vi.stubGlobal('Element',class {});
});
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();vi.resetAllMocks();});

function fixture(){
 let mutate!:(changes:Partial<MutationRecord>[])=>void;
 vi.stubGlobal('MutationObserver',class {constructor(fn:typeof mutate){mutate=fn;}observe(){}disconnect(){}});
 const world=Object.assign(new Element(),{dataset:{},getCTM:vi.fn(),hasAttribute:(key:string)=>key==='data-world',closest:()=>null});
 const viewport=Object.assign(new EventTarget(),{dataset:{},append:vi.fn(),insertBefore:vi.fn()});
 const svg=Object.assign(new EventTarget(),{dataset:{} as DOMStringMap,parentElement:viewport,getClientRects:()=>[{}],
  animationsPaused:()=>true,querySelector:()=>world,appendChild:()=>{overlay.parentNode=svg;}});
 const overlay={parentNode:svg as typeof svg|null,remove(){this.parentNode=null;}};
 const face={targets:[],paint:vi.fn(),setBitmapMode:vi.fn(),overlay,dispose:vi.fn(()=>overlay.remove())};
 const canvas={dataset:{},style:{},setAttribute:vi.fn(),remove:vi.fn()};
 const atlas={sprites:[],dispose:vi.fn()},layer={canvas,paint:vi.fn(),dispose:vi.fn()},surface={canvas:{style:{}},dispose:vi.fn()};
 mocks.prepare.mockResolvedValue(face);mocks.atlas.mockResolvedValue(atlas);
 mocks.layer.mockReturnValue(layer);mocks.snapshot.mockResolvedValue(surface);
 const cache=createCompassTextureCache({querySelector:()=>svg,closest:()=>null} as unknown as HTMLElement);
 return {cache,face,svg,atlas,layer,surface,world,mutate};
}

it('uses the same upright overlay before the atlas is ready and after heading is cleared',async()=>{
 const {cache,face,svg,atlas,layer,surface}=fixture();
 cache.enable(true,false,false);await vi.advanceTimersByTimeAsync(1000);
 expect(face.paint).toHaveBeenCalledWith(0);expect(mocks.atlas).not.toHaveBeenCalled();
 cache.enable(true);cache.paint(67);await vi.advanceTimersByTimeAsync(399);
 expect(face.paint).toHaveBeenLastCalledWith(67);expect(face.overlay.parentNode).toBe(svg);
 expect(mocks.atlas).not.toHaveBeenCalled();
 await vi.advanceTimersByTimeAsync(1);
 expect(face.overlay.parentNode).toBeNull();expect(layer.paint).toHaveBeenCalledWith(67);
 cache.enable(true,false,false);cache.paint(null);
 expect(face.overlay.parentNode).toBe(svg);expect(face.paint).toHaveBeenLastCalledWith(0);
 expect(face.setBitmapMode).toHaveBeenLastCalledWith(false);expect(face.dispose).not.toHaveBeenCalled();
 for(const resource of [atlas,layer,surface])expect(resource.dispose).toHaveBeenCalledOnce();
 expect(mocks.prepare).toHaveBeenCalledOnce();
 cache.dispose();expect(face.dispose).toHaveBeenCalledOnce();expect(face.overlay.parentNode).toBeNull();
});

it('reprojects the same upright glyphs when tracking changes the world scale',async()=>{
 const {cache,face,svg,world,mutate}=fixture();
 const target={matrix:{a:1,b:0,c:0,d:1,e:0,f:0},center:{x:50,y:70},scale:{x:1,y:1}};
 Object.assign(face,{targets:[target]});
 const delta={a:.5,b:0,c:0,d:.5,e:25,f:25};
 world.getCTM.mockReturnValueOnce({inverse:()=>target.matrix}).mockReturnValue({...delta,multiply:()=>delta});
 cache.enable(true,false,false);await vi.advanceTimersByTimeAsync(60);
 cache.enable(true);cache.paint(67);
 mutate([{type:'attributes',attributeName:'transform',target:world}]);
 expect(target.center).toEqual({x:50,y:60});expect(target.scale).toEqual({x:.5,y:.5});
 expect(face.overlay.parentNode).toBe(svg);expect(face.paint).toHaveBeenLastCalledWith(67);
 expect(face.dispose).not.toHaveBeenCalled();cache.dispose();
});

it.each(['atlas','layer','snapshot'] as const)('keeps SVG tracking after %s failure',async failure=>{
 const {cache,face,svg,atlas,layer}=fixture();
 if(failure==='layer')mocks.layer.mockReturnValue(null);
 else mocks[failure].mockRejectedValue(new Error('bitmap unavailable'));
 cache.enable(true);await vi.advanceTimersByTimeAsync(1500);cache.paint(-73);
 expect(mocks.atlas).toHaveBeenCalledOnce();expect(mocks[failure]).toHaveBeenCalledOnce();
 expect(face.setBitmapMode).toHaveBeenLastCalledWith(false);
 expect(face.overlay.parentNode).toBe(svg);expect(face.paint).toHaveBeenLastCalledWith(-73);
 expect(face.dispose).not.toHaveBeenCalled();
 expect(atlas.dispose).toHaveBeenCalledTimes(failure==='atlas'?0:1);
 expect(layer.dispose).toHaveBeenCalledTimes(failure==='snapshot'?1:0);
 cache.dispose();expect(face.dispose).toHaveBeenCalledOnce();
});

it('reports failed measurements, retries three times, and clears on reset or success',async()=>{
 const {cache,svg,face}=fixture();
 mocks.prepare.mockRejectedValue(new Error('measurement failed'));
 cache.enable(true,false,false);await vi.advanceTimersByTimeAsync(60);
 expect(svg.dataset.staticTextFacingError).toBe('measurement failed');
 await vi.advanceTimersByTimeAsync(5000);expect(mocks.prepare).toHaveBeenCalledTimes(4);
 cache.enable(false);expect(svg.dataset.staticTextFacingError).toBeUndefined();
 mocks.prepare.mockRejectedValueOnce(new Error('temporary')).mockResolvedValue(face);
 cache.enable(true,false,false);await vi.advanceTimersByTimeAsync(179);
 expect(svg.dataset.staticTextFacingError).toBe('temporary');
 await vi.advanceTimersByTimeAsync(1);expect(svg.dataset.staticTextFacingError).toBeUndefined();
 expect(face.paint).toHaveBeenCalledWith(0);
 cache.dispose();
});
