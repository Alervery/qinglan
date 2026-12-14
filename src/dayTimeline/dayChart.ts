import type {Chart,ChartPalace,RuleResult} from '../domain';
import type {chartWindowsForDay} from './model';

type Prepared=ReturnType<typeof chartWindowsForDay>;
type DayPalace=Omit<ChartPalace,'results'>&{results:Pick<RuleResult,'name'|'status'|'conditions'>[]};
export type DayChart=Omit<Chart,'palaces'|'results'|'trace'|'warnings'>&{palaces:DayPalace[]};
export type PreparedDay=Omit<Prepared,'windows'>&{
 windows:(Omit<Prepared['windows'][number],'chart'>&{chart:DayChart})[];
};

/** Keep the complete chart fields consumed by daily facts and the nine-palace
 * inspector. Rule evaluation traces and duplicated event arrays stay in the engine. */
export function projectDay(day:Prepared):PreparedDay{
 return {...day,windows:day.windows.map(({chart,...window})=>{
  const {results,trace,warnings,palaces,...input}=chart;
  return {...window,chart:{...input,palaces:palaces.map(({results,...palace})=>({
   ...palace,results:results.filter(r=>r.status==='matched').map(({name,status,conditions})=>({name,status,conditions}))
  }))}};
 })};
}
