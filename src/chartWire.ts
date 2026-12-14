import type {Chart} from './domain';

/** The engine's flattened results include each palace's results in palace order. */
export type ChartWire = Omit<Chart,'results'> & {extraResults:Chart['results']};

export function packChart(chart:Chart):Chart | ChartWire {
  const {results,...fields}=chart;
  let index=0;
  for(const palace of chart.palaces){
    for(const item of palace.results){
      if(results[index]!==item)return chart;
      index++;
    }
  }
  return {...fields,extraResults:results.slice(index)};
}

export function unpackChart(value:Chart | ChartWire):Chart {
  if(!('extraResults' in value))return value;
  const {extraResults,...fields}=value;
  if('results' in value||!Array.isArray(extraResults)||!Array.isArray(fields.palaces)||
     !fields.palaces.every(p=>Array.isArray(p?.results)))throw Error('盘面事件记录不完整');
  return {...fields,results:[...fields.palaces.flatMap(p=>p.results),...extraResults]};
}
