import type {AiDayFacts} from './ai';

type RecordValue=Record<string,unknown>;
type Path=string[];
const tableFields=['objects','elementRelations','outerByBranch'] as const;
type TableField=typeof tableFields[number];
type TableSchemas=Record<TableField,Path[][]>;
type PackedRow=unknown[];
type PackedPalace=RecordValue&{id:number};
type PackedChart=RecordValue&{palaces:PackedPalace[]};

/** All factual values remain present. Only repeated field names and identical
 * chart/palace definitions are shared; no interpretation or score is added. */
export interface CompactAiDayFacts {
 encoding:'qinglan-day-facts-tables-v1';date:string;start:string;end:string;
 dimensionSchemas:string[][];tableSchemas:TableSchemas;sharedChart:RecordValue;sharedPalaces:Record<string,RecordValue>;
 windows:{id:string;start:string;end:string;chart:PackedChart}[];
}
const clone=<T>(value:T):T=>JSON.parse(JSON.stringify(value));
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
function fields(record:RecordValue,prefix:Path=[]):{paths:Path[];values:unknown[]}{
 const paths:Path[]=[],values:unknown[]=[];
 for(const [key,value] of Object.entries(record)){
  const path=[...prefix,key];
  if(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length){
   const nested=fields(value as RecordValue,path);paths.push(...nested.paths);values.push(...nested.values);
  }else{paths.push(path);values.push(value);}
 }
 return {paths,values};
}
function fromFields(paths:Path[],values:unknown[]):RecordValue{
 const record:RecordValue={};
 paths.forEach((path,index)=>{let at=record;path.forEach((key,part)=>{if(part===path.length-1)at[key]=clone(values[index]);else at=(at[key]??={}) as RecordValue;});});
 return record;
}
function common(records:RecordValue[],omit:string[]=[]){
 return Object.fromEntries(Object.entries(records[0]).filter(([key,value])=>!omit.includes(key)&&records.every(record=>same(record[key],value))));
}
function withoutShared(record:RecordValue,shared:RecordValue){return Object.fromEntries(Object.entries(record).filter(([key])=>!(key in shared)));}

export function compactAiDayFacts(facts:AiDayFacts):CompactAiDayFacts{
 // Match the previous JSON boundary exactly, including omitted undefined keys.
 const input=clone(facts);if(!input.windows.length)throw new Error('日分析缺少实际盘面');
 const dimensionSchemas:string[][]=[],tableSchemas:TableSchemas={objects:[],elementRelations:[],outerByBranch:[]};
 const encodeRows=(kind:TableField,records:RecordValue[])=>records.map(record=>{
  const row=fields(record),schemas=tableSchemas[kind];let schema=schemas.findIndex(paths=>same(paths,row.paths));
  if(schema<0){schema=schemas.length;schemas.push(row.paths);}
  return [schema,...row.values];
 });
 const charts=input.windows.map(window=>{
  const chart=clone(window.chart) as unknown as PackedChart;
  chart.palaces=chart.palaces.map(palace=>{
   const packed={...palace},dimensions=palace.dimensions as {name:string;value:string}[],names=dimensions.map(row=>row.name);
   let schema=dimensionSchemas.findIndex(columns=>same(columns,names));if(schema<0){schema=dimensionSchemas.length;dimensionSchemas.push(names);}
   packed.dimensions=[schema,...dimensions.map(row=>row.value)];
   for(const kind of tableFields)packed[kind]=encodeRows(kind,packed[kind] as RecordValue[]);return packed;
  });return chart;
 });
 const sharedChart=common(charts,['palaces']),sharedPalaces:Record<string,RecordValue>={};
 for(const palace of charts[0].palaces)sharedPalaces[palace.id]=common(charts.map(chart=>chart.palaces.find(p=>p.id===palace.id)!),['id']);
 return {encoding:'qinglan-day-facts-tables-v1',date:input.date,start:input.start,end:input.end,dimensionSchemas,tableSchemas,sharedChart,sharedPalaces,
  windows:input.windows.map((window,index)=>({id:window.id,start:window.start,end:window.end,chart:{...withoutShared(charts[index],sharedChart),palaces:charts[index].palaces.map(palace=>({id:palace.id,...withoutShared(palace,sharedPalaces[palace.id])}))} as PackedChart}))};
}

/** Used by verification and diagnostics; it restores the same JSON fact data
 * as buildAiDayFacts, rather than re-running any calendar or Qimen rule. */
export function expandCompactAiDayFacts(packed:CompactAiDayFacts):AiDayFacts{
 const decodeRows=(kind:TableField,rows:PackedRow[])=>rows.map(([schema,...values])=>fromFields(packed.tableSchemas[kind][schema as number],values));
 return {date:packed.date,start:packed.start,end:packed.end,windows:packed.windows.map(window=>{
  const chart={...clone(packed.sharedChart),...clone(window.chart)};
  chart.palaces=window.chart.palaces.map(palace=>{
   const restored={...clone(packed.sharedPalaces[palace.id]),...clone(palace)};
   const [schema,...values]=restored.dimensions as unknown[];restored.dimensions=packed.dimensionSchemas[schema as number].map((name,index)=>({name,value:values[index]}));
   for(const kind of tableFields)restored[kind]=decodeRows(kind,restored[kind] as PackedRow[]);return restored;
  });return {id:window.id,start:window.start,end:window.end,chart};
 })} as AiDayFacts;
}
