/**
 * Future slots without a calendar follow the data's own week (H17, the oac
 * demo's `d-future`): TradingView counts trading days past the last bar, so
 * three slots after a Friday are Wednesday, not Monday. A daily feed that
 * never trades on two days of the week leaves those days out of the future
 * too; intraday and weekly feeds keep the median spacing; a host calendar
 * still wins.
 */
import { describe, expect, it } from 'vitest';
import { DataLayer } from '../src/model/data-layer';
import { SessionCalendar } from '../src/feed/instrument';
import type { Bar } from '../src/model/bar';

const DAY = 86400;
const bar = (time: number): Bar => ({ time, open: 10, high: 11, low: 9, close: 10 });

/** Weekday bars stamped at Vietnam's midnight (17:00 UTC the day before), ending on `lastFriday`. */
function vnWeekdays(lastFriday: string, weeks: number): number[] {
  const end = Date.parse(`${lastFriday}T00:00:00+07:00`) / 1000;
  const out: number[] = [];
  for (let d = weeks * 7 - 1; d >= 0; d--) {
    const t = end - d * DAY;
    const weekday = new Date((t + 7 * 3600) * 1000).getUTCDay();
    if (weekday !== 0 && weekday !== 6) out.push(t);
  }
  return out;
}

function layer(times: readonly number[]): DataLayer {
  const dl = new DataLayer();
  dl.setSeriesData(dl.createSeries(), times.map(bar));
  return dl;
}

/** The Vietnam date of a UTC-seconds instant. */
const vnDate = (t: number): string => new Date((t + 7 * 3600) * 1000).toISOString().slice(0, 10);

describe('future slots follow the data week', () => {
  it('D bars: slot after Friday is Monday, 3 slots = Wednesday', () => {
    const times = vnWeekdays('2026-04-10', 12);
    const dl = layer(times);
    const last = times.length - 1;
    expect(vnDate(dl.indexToTimeFloat(last))).toBe('2026-04-10');
    expect(vnDate(dl.indexToTimeFloat(last + 1))).toBe('2026-04-13');
    expect(vnDate(dl.indexToTimeFloat(last + 3))).toBe('2026-04-15');
    expect(vnDate(dl.indexToTimeFloat(last + 6))).toBe('2026-04-20');
  });

  it('round-trips a future weekday time to its slot', () => {
    const times = vnWeekdays('2026-04-10', 12);
    const dl = layer(times);
    const wed = Date.parse('2026-04-15T00:00:00+07:00') / 1000;
    expect(dl.timeToIndexFloat(wed)).toBeCloseTo(times.length - 1 + 3, 9);
  });

  it('a seven-day feed keeps every day', () => {
    const end = Date.parse('2026-04-10T00:00:00Z') / 1000;
    const times = Array.from({ length: 60 }, (_, i) => end - (59 - i) * DAY);
    const dl = layer(times);
    expect(dl.indexToTimeFloat(times.length - 1 + 3)).toBe(end + 3 * DAY);
  });

  it('intraday unchanged', () => {
    const start = Date.parse('2026-04-10T02:00:00Z') / 1000;
    const times = Array.from({ length: 40 }, (_, i) => start + i * 300);
    const dl = layer(times);
    expect(dl.indexToTimeFloat(times.length - 1 + 2)).toBe(times[times.length - 1]! + 600);
  });

  it('W unchanged', () => {
    const end = Date.parse('2026-04-06T00:00:00+07:00') / 1000;
    const times = Array.from({ length: 30 }, (_, i) => end - (29 - i) * 7 * DAY);
    const dl = layer(times);
    expect(dl.indexToTimeFloat(times.length - 1 + 1)).toBe(end + 7 * DAY);
  });

  it('a host calendar still decides', () => {
    const times = vnWeekdays('2026-04-10', 12);
    const dl = layer(times);
    // Weekdays with Monday 13 April closed: the calendar's holiday, which the data week cannot know, moves the slot.
    dl.setSessionCalendar(new SessionCalendar({ timezone: 'Asia/Ho_Chi_Minh', sessions: ['0900-1500:23456'], exceptions: { '2026-04-13': [] } }));
    expect(vnDate(dl.indexToTimeFloat(times.length - 1 + 1))).toBe('2026-04-14');
  });
});
