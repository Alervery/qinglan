/** The source octagon has south at the top. Bearings run clockwise from north. */
export function parseDeskHeading(value:string):number|null {
 if(!value.trim())return null;
 const degrees=Number(value);
 return Number.isFinite(degrees)&&degrees>=0&&degrees<=360?degrees%360:null;
}
export function deskRotation(heading:number){return 180-heading;}
export function deskDirection(heading:number){return ['北','东北','东','东南','南','西南','西','西北'][Math.floor((heading+22.5)/45)%8];}
