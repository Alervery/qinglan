import {dispatchNative,nativeTarget} from './bridgeDispatch';
export const isQinglanNative=()=>typeof window!=='undefined'&&(window as unknown as {__QINGLAN_NATIVE__?:boolean}).__QINGLAN_NATIVE__===true&&!!nativeTarget();
export function nativeRequest<T=unknown>(method:string,args:Record<string,unknown>={},timeout=20000){
 return dispatchNative<T>(method,args,timeout);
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
