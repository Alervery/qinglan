import {solarAt} from '../engine';
import {zoneWall} from '../timeBasis';

export interface CalendarLabel {
  lunar: string;
  abbreviation: string;
  term: string;
}
const day = 86_400_000;

/** Calendar labels are independent of the chart's day policy and true solar time.
 * Chinese lunar labels use the printed civil date. Solar terms are instants and
 * need the location's time zone, including when the term falls on a different day. */
export function monthAlmanac(dates: string[], zone: string) {
  const labels = new Map<string, CalendarLabel>();
  if (!dates.length) return labels;
  const first = Date.parse(dates[0] + 'T12:00:00+08:00');
  for (const [index, date] of dates.entries()) {
    const lunar = solarAt(first + index * day).getLunar();
    const dayName = lunar.getDayInChinese(),
      month = lunar.getMonthInChinese() + '月';
    labels.set(date, {lunar: month + dayName, abbreviation: dayName === '初一' ? month : dayName, term: ''});
  }
  {
    const end = first + (dates.length + 1) * day;
    let cursor = first - 2 * day;
    while (cursor < end) {
      const next = solarAt(cursor).getLunar().getNextJieQi(false);
      const instant = Date.parse(next.getSolar().toYmdHms().replace(' ', 'T') + '+08:00');
      if (!(instant > cursor) || instant >= end) break;
      const label = labels.get(zoneWall(instant, zone).slice(0, 10));
      if (label) label.term = next.getName();
      cursor = instant + 1000;
    }
  }
  return labels;
}
