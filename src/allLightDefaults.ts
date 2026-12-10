export const allLightDefaultsKey='qinglan-all-light-defaults-20261103';
/** User-requested one-time upgrade. Later manual off choices remain off. */
export function applyAllLightDefaults(storage:Pick<Storage,'getItem'|'setItem'>){
 if(storage.getItem(allLightDefaultsKey))return;
 const read=(key:string)=>{try{return JSON.parse(storage.getItem(key)||'{}')||{};}catch{return {};}};
 storage.setItem('qinglan-mechanical-lights-v1',JSON.stringify({...read('qinglan-mechanical-lights-v1'),enabled:true,avoid:true}));
 storage.setItem('qinglan-ai-lights-v1',JSON.stringify({...read('qinglan-ai-lights-v1'),blue:true,red:true,gold:true,directions:true,motion:true}));
 for(const key of ['qinglan-purpose-gold-v1','qinglan-purpose-gold-motion-v1','qinglan-great-fortune-direction-v1','qinglan-canvas-motion'])storage.setItem(key,'true');
 storage.setItem(allLightDefaultsKey,'applied');
}
