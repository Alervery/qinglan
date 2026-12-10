let turns=0;
/** Yield real work in small time budgets, without a 4ms timer for every tiny batch. */
export function yieldCompassWork(){
 const scheduler=(globalThis as unknown as {scheduler?:{yield?:()=>Promise<void>}}).scheduler;
 return scheduler?.yield&&++turns%8!==0?scheduler.yield():new Promise<void>(resolve=>setTimeout(resolve,0));
}
