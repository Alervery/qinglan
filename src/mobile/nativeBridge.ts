type Bridge={postMessage:(message:string)=>void;onmessage:((event:{data:string})=>void)|null};
const bridge=()=>typeof window==='undefined'?undefined:(window as unknown as {AndroidBridge?:Bridge}).AndroidBridge;
export const isQinglanNative=()=>typeof window!=='undefined'&&(window as unknown as {__QINGLAN_NATIVE__?:boolean}).__QINGLAN_NATIVE__===true&&!!bridge();
let counter=0;
const pending=new Map<string,{resolve:(value:unknown)=>void;reject:(error:Error)=>void;timer:ReturnType<typeof setTimeout>}>();
let installed:Bridge|undefined;
function install(){
 const native=bridge();if(!native)throw new Error('此功能需要青岚 Android App');
 if(installed!==native){const previous=native.onmessage;native.onmessage=event=>{try{const value=JSON.parse(event.data),request=pending.get(value.id);if(!request){previous?.(event);return;}pending.delete(value.id);clearTimeout(request.timer);value.error?request.reject(new Error(value.error)):request.resolve(value.result);}catch{previous?.(event);}};installed=native;}
 return native;
}
export function nativeRequest<T=unknown>(method:string,args:Record<string,unknown>={},timeout=20000):Promise<T>{
 return new Promise((resolve,reject)=>{let native:Bridge;try{native=install();}catch(error){reject(error);return;}const id='qinglan-mobile-'+Date.now()+'-'+(++counter),timer=setTimeout(()=>{pending.delete(id);reject(new Error('手机操作等待超时，请重试'));},timeout);pending.set(id,{resolve:value=>resolve(value as T),reject,timer});try{native.postMessage(JSON.stringify({id,method,args}));}catch(error){clearTimeout(timer);pending.delete(id);reject(error);}});
}
export interface NativeHeading {magneticHeading:number;trueHeading:number|null;accuracy:number;source:'rotation-vector'|'accelerometer-magnetometer';timestamp:number;declination?:number;error?:string;screenTilt?:number;uprightMagneticHeading?:number|null;uprightTrueHeading?:number|null;}
let headingListeners=0;
/** Streams into the existing compositor follower; callers decide when to update readable numbers. */
export function subscribeNativeHeading(callback:(heading:NativeHeading)=>void){
 const receive=(event:Event)=>callback((event as CustomEvent<NativeHeading>).detail);
 window.addEventListener('qinglan-heading',receive);headingListeners++;
 if(headingListeners===1)void nativeRequest('compass.start').catch(error=>callback({error:error instanceof Error?error.message:'方向源未能开启'} as NativeHeading));
 return ()=>{window.removeEventListener('qinglan-heading',receive);headingListeners=Math.max(0,headingListeners-1);if(!headingListeners)void nativeRequest('compass.stop').catch(()=>{});};
}
