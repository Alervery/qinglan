import type {Chart} from './domain';
import type {CanvasRing} from './canvasModel';
import {centerScene} from './canvasScene';

export function centerRingValue(r:CanvasRing,chart:Chart,base:boolean){
 const center=chart.palaces.find(p=>p.id===5),resident=chart.palaces.find(p=>p.residentStem);
 if(r.binding==='earth')return center?.earth?`地盘 ${center.earth}${!base&&centerScene(chart).hourLocated?' · 时干定位':''}`:'中宫干待取';
 if(r.binding==='heaven')return resident?`寄${resident.residentStem} → ${resident.name}`:'无独立天盘干';
 if(r.binding==='star')return base?'天禽 · 土 · 阳星':resident?`天禽随芮 → ${resident.name}`:'天禽寄宫待取';
 if(r.binding==='door')return '无本位门';
 if(r.binding==='deity')return '无本位八神';
 if(r.binding==='palace'||r.name==='宫名'||r.name==='后天八卦')return '中五 · 土 · 无卦';
 if(r.binding==='patterns')return '中宫格局未接入';
 if(r.name==='四季')return '四时参照 · 无专属季';
 if(r.name==='八方位')return '中央 · 不属八方';
 if(r.name.includes('节气'))return `${chart.term} · ${chart.yuan}`;
 if(r.system)return '按外圈方位查阅';
 if(r.fixedKind==='fourSymbols')return '四象分属四方';
 return '未配置中宫对应';
}
export function CanvasCenter({rings,chart,base,radius,note}:{rings:CanvasRing[];chart:Chart;base:boolean;radius:number;note:string}){
 const c=chart.palaces.find(p=>p.id===5),resident=chart.palaces.find(p=>p.residentStem),centralHour=!base&&centerScene(chart).hourLocated;
 return <g data-center-information transform={`scale(${radius/800})`} fontFamily="Microsoft YaHei, sans-serif" fill="#344537">
  <text textAnchor="middle" y={-320} fontSize={150} fontFamily="KaiTi, serif">中五</text>
  <g transform="translate(-245 -450)"><rect x={-52} y={-60} width={104} height={104} rx={18} fill="#ece2bc"/><text textAnchor="middle" fontSize={72} y={18}>土</text></g>
  <text textAnchor="middle" y={-170} fontSize={46} fill="#738063">中央 · 无卦</text>
  <text data-center-star-role="reference" data-term-name="天禽" textAnchor="middle" y={40} fontSize={160} fontFamily="KaiTi, serif">天禽</text>
  <text textAnchor="middle" x={240} y={-70} fontSize={68}>🦅</text>
  <text textAnchor="middle" x={-240} y={-70} fontSize={62}>土</text>
  <text textAnchor="middle" y={135} fontSize={48}>本位参考 · 阳星 · 上吉星</text>
  <g data-ring-state="dynamic" data-motion-id="center-values">
  <text textAnchor="middle" y={245} fontSize={46}>{base?'本位在中五':resident?`随天芮寄 ${resident.name}`:'寄宫待取'}</text>
  <text textAnchor="middle" y={365} fontSize={66}>地盘 <tspan data-center-earth-stem data-term-name={c?.earth||''}>{c?.earth||'待取'}</tspan></text>
  {centralHour&&<g data-hour-marker="earth" data-hour-palace={5} data-center-hour-marker><text data-term-name="时干·定位" textAnchor="middle" y={410} fontSize={28} fill="#688b85">时干 · 地盘定位</text></g>}
  <text textAnchor="middle" y={455} fontSize={40}>{resident?`寄干 ${resident.residentStem} → ${resident.name}`:'无独立天盘干'}</text>
  </g>
  <text textAnchor="middle" y={545} fontSize={34}>无本位门 · 无本位八神</text>
  <title>{rings.map(r=>r.name+'：'+centerRingValue(r,chart,base)).join('；')}{note?'。笔记：'+note:''}</title>
 </g>;
}
