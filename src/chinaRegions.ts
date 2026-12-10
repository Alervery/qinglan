import type {Place} from './timeBasis';
export interface GeoRegion {code:string;name:string;longitude?:number;latitude?:number;source?:string}
export interface RegionCity extends GeoRegion {districts:GeoRegion[]}
export interface RegionProvince extends GeoRegion {cities:RegionCity[]}
export interface RegionData {version:string;sources:Record<string,{url:string;note:string}>;provinces:RegionProvince[]}
export interface RegionChoice {province:RegionProvince;city:RegionCity;district?:GeoRegion;node:GeoRegion;name:string}
export function regionName(parts:string[]){return parts.filter((part,i)=>i===0||part!==parts[i-1]).join(' / ');}
export function buildRegionIndex(data:RegionData){
 const choices:RegionChoice[]=[],byCode=new Map<string,RegionChoice>();
 for(const province of data.provinces)for(const city of province.cities){
  const add=(node:GeoRegion,district?:GeoRegion)=>{const choice={province,city,district,node,name:regionName([province.name,city.name,...district?[district.name]:[]])};byCode.set(node.code,choice);if(Number.isFinite(node.longitude))choices.push(choice);};
  add(city);for(const district of city.districts)add(district,district);
 }
 return {data,choices,byCode};
}
export type RegionIndex=ReturnType<typeof buildRegionIndex>;
let loading:Promise<RegionIndex>|undefined;
export function loadChinaRegions(){return loading||(loading=import('../data/geography/china-regions.json').then(v=>buildRegionIndex(v.default as RegionData)).catch(e=>{loading=undefined;throw e;}));}
export function selectedRegion(index:RegionIndex,value:Place|null){
 if(!value)return undefined;
 const legacy:Record<string,string>={'1815286':'510100','1796236':'31-direct','1808926':'330100'};
 return index.byCode.get(value.id.startsWith('cn:')?value.id.slice(3):legacy[value.id]||'');
}
export function regionPlace(index:RegionIndex,choice:RegionChoice):Place|null{
 const n=choice.node;if(!Number.isFinite(n.longitude)||!Number.isFinite(n.latitude)||!n.source)return null;
 const zone=choice.province.code==='710000'?'Asia/Taipei':choice.province.code==='810000'?'Asia/Hong_Kong':choice.province.code==='820000'?'Asia/Macau':'Asia/Shanghai';
 return {id:'cn:'+n.code,name:choice.name,longitude:n.longitude!,latitude:n.latitude,zone,source:index.data.sources[n.source].url,adminPath:[choice.province.code,choice.city.code,...choice.district?[choice.district.code]:[]],coordinateNote:['810000','820000'].includes(choice.province.code)?'港澳行政区代表点，沿用来源经纬度（近似）':index.data.sources[n.source].note,regionVersion:index.data.version};
}
const substitutions:Record<string,string>={臺:'台',縣:'县',區:'区',鄉:'乡',鎮:'镇',義:'义',園:'园',連:'连',東:'东',雲:'云',蘭:'兰',蓮:'莲',門:'门',灣:'湾',澤:'泽',龍:'龙',華:'华',莊:'庄',樹:'树',橋:'桥',頭:'头',線:'线',萬:'万',鹽:'盐',豐:'丰',陽:'阳',員:'员'};
export function regionSearch(text:string){return text.trim().replace(/[臺縣區鄉鎮義園連東雲蘭蓮門灣澤龍華莊樹橋頭線萬鹽豐陽員]/g,c=>substitutions[c]).replace(/[\s/]+/g,'').replace(/特别行政区|自治区|自治州|地区|省|市/g,'').toLowerCase();}
export function searchRegions(index:RegionIndex,query:string){const q=regionSearch(query);if(!q)return [];return index.choices.filter(c=>regionSearch(c.name).includes(q)).slice(0,50);}
