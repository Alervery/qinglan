import {useCallback,useEffect,useRef,useState} from 'react';
import type {Assessment} from './engine';
import {isChartSnapshot} from './chartSnapshot';
import {packChart,unpackChart,type ChartWire} from './chartWire';
import {commitRecords,readRecords} from './recordStore';

const legacyKey='qinglan-history';
const channelName='qinglan-history-changed';
type SavedAssessment=Omit<Assessment,'chart'> & {chart:Assessment['chart']|ChartWire};
function summary({id,question,createdAt,chart}:Assessment){
  const {chartId,inputTime,timeBasis,rulesVersion,yang,ju,pillars}=chart;
  return {id,question,createdAt,chart:{chartId,inputTime,timeBasis,rulesVersion,yang,ju,pillars}};
}
type Entry=ReturnType<typeof summary>;

export function parseLegacyHistory(raw:string){
  let rows:unknown;
  try{rows=JSON.parse(raw);}catch{return {items:[],skipped:1};}
  if(!Array.isArray(rows))return {items:[],skipped:1};
  const items:Assessment[]=[],seen=new Set<string>();
  for(const value of rows){
    if(!value||typeof value.id!=='string'||!value.id||seen.has(value.id)||
       (value.createdAt!==undefined&&typeof value.createdAt!=='string')||typeof value.question!=='string'||!Array.isArray(value.notes)||
       !value.notes.every((n:unknown)=>typeof n==='string')||!isChartSnapshot(value.chart))continue;
    items.push(value);
    seen.add(value.id);
  }
  return {items,skipped:rows.length-items.length};
}

function put(tx:IDBTransaction,value:Assessment){
  tx.objectStore('history').put({...value,chart:packChart(value.chart)},value.id);
  tx.objectStore('historyIndex').put(summary(value),value.id);
}

async function migrate(){
  const done=await readRecords<number|undefined>('migration',s=>s.get('history-v1'));
  if(done!==undefined)return done;
  const raw=localStorage.getItem(legacyKey);
  const {items,skipped}=parseLegacyHistory(raw??'[]');
  await commitRecords(['history','historyIndex','migration'],tx=>{
    const meta=tx.objectStore('migration');
    const previous=meta.get('history-v1');
    previous.onsuccess=()=>{
      if(previous.result!==undefined)return;
      if(raw!==null)meta.put(raw,'history-original');
      for(const item of items)put(tx,item);
      meta.put(skipped,'history-v1');
    };
  });
  return skipped;
}

async function getHistory(id:string){
  const value=await readRecords<SavedAssessment|undefined>('history',s=>s.get(id));
  if(!value)throw Error('记录已在其他窗口更新，请刷新历史列表。');
  const chart=unpackChart(value.chart);
  if(!isChartSnapshot(chart))throw Error('这条历史盘不完整，请从原始备份恢复。');
  return {...value,chart};
}

export function useChartHistory(notify:(message:string)=>void){
  const [entries,setEntries]=useState<Entry[]>([]);
  const [notice,setNotice]=useState('');
  const revision=useRef(0);
  const channel=useRef<BroadcastChannel|null>(null);
  const ready=useRef<Promise<number>|null>(null);
  const initialize=()=>ready.current??=migrate().catch(error=>{ready.current=null;throw error;});
  const refresh=useCallback(async()=>{
    const id=++revision.current;
    try{
      const skipped=await initialize();
      const rows=await readRecords<Entry[]>('historyIndex',s=>s.getAll());
      if(id!==revision.current)return;
      setEntries(rows.sort((a,b)=>(b.createdAt||b.chart.inputTime).localeCompare(a.createdAt||a.chart.inputTime)));
      setNotice(skipped?'另有 '+skipped+' 条旧记录需要核对，可导出原始备份。':'');
    }catch{
      if(id===revision.current)setNotice('本机历史暂时无法读取，原始备份仍可导出。');
    }
  },[]);
  useEffect(()=>{
    void refresh();
    const changes=typeof BroadcastChannel==='function'?new BroadcastChannel(channelName):null;
    channel.current=changes;
    if(changes)changes.onmessage=refresh;
    window.addEventListener('focus',refresh);
    return()=>{revision.current++;changes?.close();channel.current=null;window.removeEventListener('focus',refresh);};
  },[refresh]);

  async function change(value:Assessment|string){
    try{
      await initialize();
      await commitRecords(['history','historyIndex'],tx=>{
        if(typeof value==='string'){
          tx.objectStore('history').delete(value);
          tx.objectStore('historyIndex').delete(value);
        }else put(tx,value);
      });
      channel.current?.postMessage('refresh');
      await refresh();
      notify(typeof value==='string'?'已删除此盘':'盘面已保存到本机');
    }catch{notify('本机历史写入失败，请检查可用空间后重试。');}
  }
  async function read(id:string,action:(value:Assessment)=>void){
    try{action(await getHistory(id));}
    catch(error){notify(error instanceof Error?error.message:'无法读取这条历史盘。');void refresh();}
  }
  async function exportAll(save:(records:Assessment[])=>void){
    try{
      await initialize();
      const records=await readRecords<SavedAssessment[]>('history',s=>s.getAll());
      save(records.map(row=>({...row,chart:unpackChart(row.chart)})));
    }catch{notify('导出未完成，请检查本机存储后重试。');}
  }
  async function original(){
    const raw=await readRecords<string|undefined>('migration',s=>s.get('history-original')).catch(()=>undefined);
    return raw??localStorage.getItem(legacyKey);
  }
  return {entries,notice,read,change,exportAll,original};
}
