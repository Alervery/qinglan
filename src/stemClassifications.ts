const stems='甲乙丙丁戊己庚辛壬癸';
export function stemPolarityLabel(stem:string){const n=stems.indexOf(stem);return stem.length===1&&n>=0?(n%2?'阴干':'阳干'):null;}
export function qimenHourGroup(stem:string){const n=stems.indexOf(stem);if(stem.length!==1||n<0)throw new Error('奇门阴阳时须使用原始时干');return n<5?'五阳时':'五阴时';}
export function threeWonderReadingPlate(stem:string){return qimenHourGroup(stem)==='五阳时'?'heaven':'earth';}
