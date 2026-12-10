import {branchCells} from './extensionRings';
import {jiazi} from './knowledge';
export const lifeStages=['长生','沐浴','冠带','临官','帝旺','衰','病','死','墓','绝','胎','养'] as const;
export const lifeStarts:Record<string,{branch:string;forward:boolean}>={甲:{branch:'亥',forward:true},乙:{branch:'午',forward:false},丙:{branch:'寅',forward:true},丁:{branch:'酉',forward:false},戊:{branch:'寅',forward:true},己:{branch:'酉',forward:false},庚:{branch:'巳',forward:true},辛:{branch:'子',forward:false},壬:{branch:'申',forward:true},癸:{branch:'卯',forward:false}};
const mod=(n:number)=>(n%12+12)%12;
export function stageAt(stem:string,branch:string){const start=lifeStarts[stem],target=branchCells.indexOf(branch);if(!start||target<0)throw new Error('十二长生输入无效');return lifeStages[mod((target-branchCells.indexOf(start.branch))*(start.forward?1:-1))];}
export function stagesFor(stem:string){return branchCells.map(b=>stageAt(stem,b));}
export function hourTomb(pillar:string){if(!jiazi.includes(pillar))throw new Error('时柱必须是六十甲子之一');const stem=pillar[0],branch=pillar[1];return {stem,branch,matched:stageAt(stem,branch)==='墓',tombBranch:branchCells.find(b=>stageAt(stem,b)==='墓')!};}
export const tombBranches=['辰','戌','丑','未'];
