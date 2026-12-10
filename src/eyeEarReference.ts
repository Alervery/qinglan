export const eyeEarTable=[
 {xun:'甲子',eye:'庚午',ear:'戊辰'},
 {xun:'甲戌',eye:'庚辰',ear:'戊寅'},
 {xun:'甲申',eye:'庚寅',ear:'戊子'},
 {xun:'甲午',eye:'庚子',ear:'戊戌'},
 {xun:'甲辰',eye:'庚戌',ear:'戊申'},
 {xun:'甲寅',eye:'庚申',ear:'戊午'},
];
export function eyeEarReference(xun:string){return eyeEarTable.find(r=>r.xun===xun)||null;}
