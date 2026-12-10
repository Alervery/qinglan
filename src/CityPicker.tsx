import {useEffect,useRef,useState} from 'react';
import type {Place} from './timeBasis';
import {loadChinaRegions,selectedRegion,regionPlace,searchRegions,type RegionIndex,type RegionChoice} from './chinaRegions';
type SelectorPath={province:string;city:string;district:string};
const drafts=new Map<string,{path:SelectorPath;waiting:boolean}>();
export function clearRegionDraft(label:string){drafts.delete(label);}
export function CityPicker({label,value,onChange}:{label:string;value:Place|null;onChange:(p:Place|null)=>void}){
 const [catalog,setCatalog]=useState<RegionIndex|null>(null),[error,setError]=useState(''),[query,setQuery]=useState('');
 const [path,setPath]=useState<SelectorPath>(()=>drafts.get(label)?.waiting?drafts.get(label)!.path:{province:'',city:'',district:''});const emitted=useRef<string|null|undefined>(undefined);
 const load=()=>{setError('');loadChinaRegions().then(setCatalog).catch(()=>setError('地区数据加载失败，请重试；未替换已保存坐标'));};
 useEffect(()=>{let active=true;loadChinaRegions().then(v=>{if(active)setCatalog(v);}).catch(()=>{if(active)setError('地区数据加载失败，请重试；未替换已保存坐标');});return()=>{active=false;};},[]);
 useEffect(()=>{if(!catalog)return;if(!value&&drafts.get(label)?.waiting){setPath(drafts.get(label)!.path);return;}const id=value?.id||null;if(emitted.current===id){emitted.current=undefined;return;}const chosen=selectedRegion(catalog,value);setPath(chosen?{province:chosen.province.code,city:chosen.city.code,district:chosen.district?.code||(Number.isFinite(chosen.city.longitude)?'__city__':'')}:{province:'',city:'',district:''});},[catalog,value?.id]);
 const province=catalog?.data.provinces.find(p=>p.code===path.province),city=province?.cities.find(c=>c.code===path.city);
 const update=(next:typeof path,choice?:RegionChoice)=>{const place=choice&&catalog?regionPlace(catalog,choice):null;drafts.set(label,{path:next,waiting:!place&&!!next.province});emitted.current=place?.id||null;setPath(next);onChange(place);};
 const selectChoice=(choice:RegionChoice)=>{update({province:choice.province.code,city:choice.city.code,district:choice.district?.code||(Number.isFinite(choice.city.longitude)?'__city__':'')},choice);setQuery('');};
 const results=catalog?searchRegions(catalog,query):[];
 return <div className="city-picker" data-region-picker={label}>
  <span className="city-picker-title">{label}</span>
  {error?<div role="alert">{error}<button type="button" onClick={load}>重试地区数据</button></div>:!catalog?<p role="status">正在加载全国地区…</p>:<>
   <div className="city-cascade"><label>省／自治区／直辖市<select aria-label={label+'省份'} value={path.province} onChange={e=>update({province:e.target.value,city:'',district:''})}><option value="">请选择省级地区</option>{catalog.data.provinces.map(p=><option key={p.code} value={p.code}>{p.name}</option>)}</select></label>
    <label>市／州／地区<select aria-label={label+'城市'} value={path.city} disabled={!province} onChange={e=>{const choice=catalog.byCode.get(e.target.value);update({province:path.province,city:e.target.value,district:''},choice?.city.districts.length?undefined:choice);}}><option value="">请选择市级地区</option>{province?.cities.map(c=><option key={c.code} value={c.code}>{c.name}</option>)}</select></label>
    <label>区／县／旗<select aria-label={label+'区县'} value={path.district} disabled={!city||!city.districts.length} onChange={e=>{const choice=e.target.value?catalog.byCode.get(e.target.value==='__city__'?path.city:e.target.value):undefined;update({...path,district:e.target.value},choice);}}><option value="">{!city?'请先选择城市':!city.districts.length?'该市不设区县层级':'请选择区县'}</option>{city&&city.districts.length>0&&Number.isFinite(city.longitude)&&<option value="__city__">全市代表点（不细分区县）</option>}{city?.districts.map(d=><option key={d.code} value={d.code}>{d.name}</option>)}</select></label>
   </div>
   <details className="city-search"><summary>按名称搜索地区</summary><label>输入城市或区县<input aria-label={label+'搜索'} value={query} maxLength={80} placeholder="如：武侯区、上海浦东、台北中正" onChange={e=>setQuery(e.target.value)}/></label>{query.trim()&&<div className="city-search-results" aria-label={label+'搜索结果'}>{results.map(c=><button type="button" key={c.node.code} onClick={()=>selectChoice(c)}>{c.name}</button>)}{!results.length&&<span>本数据版本未找到匹配地区，请检查名称。</span>}{results.length===50&&<small>最多显示50项，请补充省市名缩小范围。</small>}</div>}</details>
  </>}
  {value&&<small className="city-coordinate" data-region-coordinate>{value.name} · 经度 {value.longitude.toFixed(6)}° · 时区 {value.zone}<br/>{value.coordinateNote||'沿用已保存地点坐标；重新选择地区才更新'} · {value.source.startsWith('https:')&&<a href={value.source} target="_blank" rel="noreferrer">坐标来源</a>}</small>}
  <small>按地区代表点自动校时，不是具体住址坐标。地区表随程序离线提供。</small>
 </div>;
}
