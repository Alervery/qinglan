import {inclusiveRangeDays} from '../dayTimeline/dateRange';
import {SharedTasks} from '../sharedTask';
import {localDay} from '../dayTimeline/workerClient';
import {assertTimingRequest, timingRequestKey, type TimingRequest, type TimingDay} from './model';

const days = new SharedTasks<TimingDay>(2);
export function prepareTimingDay(date: string, request: TimingRequest, signal?: AbortSignal): Promise<TimingDay> {
  assertTimingRequest(request);
  inclusiveRangeDays(date, date);
  const key = JSON.stringify([date, timingRequestKey(request)]);
  return days.run(
    key,
    (shared) =>
      localDay({type: 'windows', request: {date, timeOptions: request.timeOptions, dayPolicy: request.dayPolicy}}, shared),
    signal
  );
}
