export const branchAnimals:Record<string,string>={子:'鼠',丑:'牛',寅:'虎',卯:'兔',辰:'龙',巳:'蛇',午:'马',未:'羊',申:'猴',酉:'鸡',戌:'狗',亥:'猪'};
export const stemTitles:Record<string,string>={甲:'六甲',乙:'日奇',丙:'月奇',丁:'玉女',戊:'天门',己:'地户',庚:'天刑',辛:'天庭',壬:'天牢',癸:'天藏'};
export const wonderAnimalReferences=[
 {wonder:'乙',animals:'犬、马',jia:'甲戌、甲午',instruments:'己、辛'},
 {wonder:'丙',animals:'鼠、猴',jia:'甲子、甲申',instruments:'戊、庚'},
 {wonder:'丁',animals:'龙、虎',jia:'甲辰、甲寅',instruments:'壬、癸'},
];
export function animalBranch(animal:string){return Object.keys(branchAnimals).find(b=>branchAnimals[b]===animal||animal==='犬'&&b==='戌')||null;}
