import {applyAllLightDefaults} from './allLightDefaults';
import {resolveCanvasDisplay} from './canvasDisplayMode';
import {applyNewUserDefaults} from './newUserDefaults';

// This module must be the first import in main.tsx. Some preference modules read
// storage while loading, before React mounts the first screen.
if(typeof window!=='undefined'&&new URLSearchParams(location.search).get('widget')!=='1'){
 const mobile=resolveCanvasDisplay(location.search,matchMedia('(max-width:700px)').matches,matchMedia('(pointer:coarse)').matches)==='mobile';
 if(mobile){try{applyNewUserDefaults(localStorage);}catch{/* Defaults remain usable when browser storage is unavailable. */}}
 try{applyAllLightDefaults(localStorage);}catch{}
}
