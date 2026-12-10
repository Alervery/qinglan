/** Limited name/classification adapter, not a replacement of complete authors' systems. */
export function deityBookIdentity(name:string){
 if(name==='白虎')return {name,reference:'勾陈',source:'费秉勋《奇门遁甲新述》印17页神盘同位、印29页用途；笔记N-I093',note:'费书明列勾陈（下有白虎）；只适配该八神同位分类，保留白虎原名、用途和本局落点。'};
 if(name==='玄武')return {name,reference:'朱雀',source:'费秉勋《奇门遁甲新述》印17页神盘同位、印29页用途；笔记N-I093',note:'费书明列朱雀（下有玄武）；不把十二天将同名成员或朱雀的全部象意移植过来。'};
 return {name,reference:name.replace('值符','直符').replace('腾蛇','螣蛇'),source:'余胜唐《奇门遁甲开运实务》印88—91页',note:'沿用本局八神名称与作者对应。'};
}
