export const defaultNav=['无限画布','日历择时','盘面','词典','知识库','历史','来源','设置'];

/** Add new entries beside their related feature without changing the saved order. */
export function mergeNavigationOrder(saved:unknown):string[]{
 if(!Array.isArray(saved)||saved.some(x=>typeof x!=='string'||!defaultNav.includes(x))||new Set(saved).size!==saved.length)return [...defaultNav];
 const next=[...saved] as string[];
 for(const name of defaultNav){
  if(next.includes(name))continue;
  const after=name==='知识库'?next.indexOf('词典'):name==='日历择时'?next.indexOf('无限画布'):-1;
  if(after>=0)next.splice(after+1,0,name);else next.push(name);
 }
 return next.length?[...next]:[...defaultNav];
}
export function initialLibraryPage(search:string,first=defaultNav[0],mobile=false){
 const section=new URLSearchParams(search).get('section');
  if(section==='knowledge')return '知识库';
 if(section==='dictionary')return '词典';
 if(mobile)return '无限画布';
 return section==='calendar'?'日历择时':first;
}
