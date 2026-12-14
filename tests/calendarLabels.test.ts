import {it,expect} from 'vitest';
import {monthAlmanac} from '../src/monthlyTiming/almanac';
import {monthDates} from '../src/monthlyTiming/model';

it('shows a calendar for each complete civil month without preparing charts',()=>{
 for(const [month,count] of [['1901-01',31],['2024-02',29],['2025-02',28],['2099-12',31]] as const){
  const labels=monthAlmanac(monthDates(month),'Asia/Shanghai');
  expect(labels.size).toBe(count);
  expect([...labels.values()].filter(day=>day.term)).toHaveLength(2);
  expect([...labels.values()].every(day=>day.lunar&&day.abbreviation)).toBe(true);
 }
});
it('maps term instants into the selected zone and keeps a lunar date independent of the chart',()=>{
 const dates=monthDates('2026-12');
 const cn=monthAlmanac(dates,'Asia/Shanghai'),us=monthAlmanac(dates,'America/New_York');
 expect(cn.get('2026-12-15')?.lunar).toBe('冬月初七');
 expect(cn.get('2026-12-09')?.abbreviation).toBe('冬月');
 expect(cn.get('2026-12-22')?.term).toBe('冬至');
 expect(us.get('2026-12-21')?.term).toBe('冬至');
 expect(us.get('2026-12-22')?.lunar).toBe(cn.get('2026-12-22')?.lunar);
});
