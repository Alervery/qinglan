export const yangStars=['天蓬','天任','天冲','天辅','天禽'];
export const yinStars=['天英','天芮','天柱','天心'];
export function starPolarity(name:string){return yangStars.includes(name)?'阳星':yinStars.includes(name)?'阴星':null;}
// Trigram nature only. Do not substitute another school's palace-number grouping.
export function palaceTrigramPolarity(id:number){return [1,3,6,8].includes(id)?'阳卦宫':[2,4,7,9].includes(id)?'阴卦宫':null;}
