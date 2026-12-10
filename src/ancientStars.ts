export const ancientStars=[
 {name:'岁星',planet:'木星',element:'木',aliases:['歲星'],note:'古代用于岁星纪年等天文记录；不等于奇门时干或太岁。'},
 {name:'荧惑',planet:'火星',element:'火',aliases:['熒惑','荧惑星'],note:'烟波歌诀借荧惑称丙火；不是九星天英，也不是心宿二。'},
 {name:'镇星',planet:'土星',element:'土',aliases:['填星','鎮星'],note:'古籍亦写填星；不等于奇门土宫或天禽天芮天任。'},
 {name:'太白',planet:'金星',element:'金',aliases:['太白星'],note:'烟波歌诀借太白称庚金；不是八神白虎，也不是实际金星方位。'},
 {name:'辰星',planet:'水星',element:'水',aliases:[],note:'辰是古代星名用字；不是地支辰、时辰或九星天蓬。'},
] as const;
export function ancientStemName(stem:string){return ({庚:'太白',丙:'荧惑'} as Record<string,string>)[stem.replace(/^寄/,'')]||'';}
