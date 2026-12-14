/** One bundled engine. Workers still have independent lifetimes and cancellation. */
export function calculationWorker(){
 return new Worker(new URL('./calculation.worker.ts',import.meta.url),{type:'module'});
}
