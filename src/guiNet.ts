import type {Chart,ChartPalace} from './domain';
export function guiNetBand(id:number){return id===1||id===2?'一二网低〔歌诀〕':id===3||id===4?'网低〔演义〕·三四难回避〔歌诀〕':id===8||id===9?'网高〔演义〕·八九高张〔歌诀〕':id===6||id===7?'网高（《演义》）':'中五宫与寄宫的取数方法尚不明确';}
export function guiNetPosition(p:Partial<ChartPalace>){
 if(p.id===5||!p.id)return null;
 const resident=p.heaven!=='癸'&&p.residentStem==='癸';
 if(p.heaven!=='癸'&&!resident)return null;
 return {palaceId:p.id,name:p.name,direction:p.direction,resident,band:resident?'中五宫与寄宫的取数方法尚不明确':guiNetBand(p.id),label:resident?'寄癸·天网参考':'天盘癸·天网〔演义〕'};
}
export function guiNetPositions(c:Chart){return c.palaces.flatMap(p=>{const v=guiNetPosition(p);return v?[v]:[];});}
