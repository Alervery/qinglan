/** AbortSignal.throwIfAborted is absent in older Android WebViews. */
export function throwIfWorkAborted(signal?:AbortSignal){
 if(signal?.aborted)throw signal.reason??new DOMException('操作已取消','AbortError');
}
