/**
 * Weighted time labels: a year outranks a month, a month a week, a week a day
 * and a day the clock, and no two labels sit closer than the spacing asked for.
 * The choice is made over the whole axis rather than the bars in view, so a pan
 * moves the labels and never swaps them.
 */
import { describe, it, expect } from 'vitest';
import { DataLayer } from '../src/model/data-layer';
import { TimeMarkPicker, timeLabelFrame, type TimeMark } from '../src/scale/time-marks';
import { TimeScale } from '../src/scale/time-scale';

const ZONE = 'Asia/Ho_Chi_Minh';
const DAY = 86_400;

/** Weekday sessions from `from` (a UTC date), stamped at local midnight. */
function sessions(from: string, count: number): number[] {
  const out: number[] = [];
  for (let t = Date.parse(`${from}T00:00:00Z`) / 1000 - 7 * 3600; out.length < count; t += DAY) {
    const weekday = new Date((t + 7 * 3600) * 1000).getUTCDay();
    if (weekday !== 0 && weekday !== 6) out.push(t);
  }
  return out;
}

function layerOf(times: readonly number[]): DataLayer {
  const layer = new DataLayer();
  layer.setSeriesData(
    layer.createSeries(),
    times.map((time) => ({ time, open: 1, high: 1, low: 1, close: 1 })),
  );
  return layer;
}

const local = (m: TimeMark): string => new Date((m.time + 7 * 3600) * 1000).toISOString();
const pick = (layer: DataLayer, barSpacing: number, to = layer.baseIndex, future = false): readonly TimeMark[] =>
  new TimeMarkPicker().marks(layer, { zone: ZONE, barSpacing, spacing: 80, to, future });

describe('weighted time marks', () => {
  const year = layerOf(sessions('2025-07-01', 260));

  it('labels a year of days by its months, and January by its year', () => {
    const marks = pick(year, 4.4); // 80px holds 18.2 bars, less than any month
    // The two ends of the data have no month start to yield to; everything between does.
    expect(marks.slice(1, -1).map((m) => m.type)).not.toContain('day');
    const jan = marks.find((m) => m.type === 'year');
    expect(jan && local(jan).slice(0, 10)).toBe('2026-01-01');
    // Every month start with room for it, which here is every one.
    expect(marks.filter((m) => m.type === 'month').length).toBeGreaterThanOrEqual(10);
  });

  it('labels every day once each has room, and says which start a month', () => {
    const marks = pick(year, 90);
    // The first bar has nothing before it to have turned over from.
    expect(marks.length).toBe(year.length);
    const august = marks.find((m) => local(m).startsWith('2025-08-01'));
    expect(august?.type).toBe('month');
    expect(marks.find((m) => local(m).startsWith('2025-08-04'))?.type).toBe('day');
  });

  it('prefers the first session of a week over a day beside it', () => {
    const marks = pick(year, 20); // room for one label every four sessions
    const days = marks.filter((m) => m.type === 'day' && m.index > 0);
    const mondays = days.filter((m) => new Date(local(m)).getUTCDay() === 1);
    expect(mondays.length / days.length).toBeGreaterThan(0.8);
  });

  it('never puts two labels closer than the spacing', () => {
    for (const barSpacing of [1.3, 4.4, 9, 20, 41, 90]) {
      const marks = pick(year, barSpacing);
      for (let i = 1; i < marks.length; i++) expect((marks[i]!.index - marks[i - 1]!.index) * barSpacing, `${barSpacing}`).toBeGreaterThanOrEqual(80);
    }
  });

  it('keeps its labels while the view pans', () => {
    const picker = new TimeMarkPicker();
    const at = (to: number): readonly TimeMark[] => picker.marks(year, { zone: ZONE, barSpacing: 9, spacing: 80, to, future: true });
    const inData = (marks: readonly TimeMark[]): number[] => marks.map((m) => m.index).filter((i) => i <= year.baseIndex);
    const settled = inData(at(year.baseIndex));
    for (const to of [40, 120, year.baseIndex + 3, year.baseIndex + 60, year.baseIndex + 200]) expect(inData(at(to)), `${to}`).toEqual(settled);
  });

  it('goes on past the last bar when asked, over the days the market opens', () => {
    expect(pick(year, 90, year.baseIndex + 10).slice(-1)[0]?.index).toBe(year.baseIndex);
    const future = pick(year, 90, year.baseIndex + 10, true).filter((m) => m.index > year.baseIndex);
    expect(future.length).toBeGreaterThanOrEqual(10);
    for (const m of future) expect([1, 2, 3, 4, 5]).toContain(new Date(local(m)).getUTCDay());
  });

  it('ranks round clock times on an intraday axis, and the day above them', () => {
    // Two sessions of five-minute bars, 09:00 to 14:55 local.
    const times = ['2026-04-01', '2026-04-02'].flatMap((d) => {
      const open = Date.parse(`${d}T02:00:00Z`) / 1000;
      return Array.from({ length: 72 }, (_, i) => open + i * 300);
    });
    const marks = pick(layerOf(times), 7); // twelve bars, one hour, per label
    expect(marks.find((m) => m.index === 72)?.type).toBe('day');
    for (const m of marks.filter((m) => m.type === 'time')) expect(local(m).slice(14, 16)).toBe('00');
  });

  it('marks seconds where the labelled bars fall inside a minute', () => {
    const open = Date.parse('2026-04-01T02:00:00Z') / 1000;
    const marks = pick(layerOf(Array.from({ length: 60 }, (_, i) => open + i * 5)), 90);
    expect(marks.find((m) => m.index === 1)?.type).toBe('timeWithSeconds');
    expect(marks.find((m) => m.index === 12)?.type).toBe('time');
  });

  it('turns the day over on the zone it is given', () => {
    // 16:00 and 18:00 UTC: one evening in London, two dates in Ho Chi Minh City.
    const layer = layerOf([Date.parse('2026-04-01T16:00:00Z') / 1000, Date.parse('2026-04-01T18:00:00Z') / 1000]);
    const type = (zone: string) =>
      new TimeMarkPicker().marks(layer, { zone, barSpacing: 90, spacing: 80, to: 1, future: false }).find((m) => m.index === 1)?.type;
    expect(type(ZONE)).toBe('day');
    expect(type('Europe/London')).toBe('time');
  });

  it('follows bars appended and history put in front', () => {
    const times = sessions('2025-07-01', 120);
    const picker = new TimeMarkPicker();
    const layer = new DataLayer();
    const id = layer.createSeries();
    const bar = (time: number) => ({ time, open: 1, high: 1, low: 1, close: 1 });
    const ask = (l: DataLayer, p: TimeMarkPicker) => p.marks(l, { zone: ZONE, barSpacing: 9, spacing: 80, to: l.baseIndex, future: false });
    layer.setSeriesData(id, times.slice(40, 100).map(bar));
    ask(layer, picker);
    for (const time of times.slice(100)) layer.update(id, bar(time));
    expect(ask(layer, picker)).toEqual(ask(layerOf(times.slice(40)), new TimeMarkPicker()));
    layer.setSeriesData(id, times.map(bar));
    expect(ask(layer, picker)).toEqual(ask(layerOf(times), new TimeMarkPicker()));
  });

  it('sees one bar in the middle replaced by another', () => {
    const times = sessions('2025-07-01', 60);
    const moved = times.filter((t) => t !== times[23]); // 2025-08-01 is not traded after all
    moved.push(times[times.length - 1]! + DAY);
    const picker = new TimeMarkPicker();
    const ask = (l: DataLayer, p: TimeMarkPicker) => p.marks(l, { zone: ZONE, barSpacing: 9, spacing: 80, to: l.baseIndex, future: false });
    const layer = new DataLayer();
    const id = layer.createSeries();
    const bar = (time: number) => ({ time, open: 1, high: 1, low: 1, close: 1 });
    layer.setSeriesData(id, times.map(bar));
    ask(layer, picker);
    layer.setSeriesData(id, moved.map(bar));
    expect(ask(layer, picker)).toEqual(ask(layerOf(moved), new TimeMarkPicker()));
  });

  it('answers nothing for an empty axis', () => {
    expect(pick(new DataLayer(), 9, 0)).toEqual([]);
  });

  it('reads the clock on both sides of a change of offset', () => {
    // New York moves from UTC-5 to UTC-4 on Sunday 2026-03-08: local midnight is 05:00 UTC, then 04:00.
    const from = Date.UTC(2026, 2, 6) / 1000;
    const hours = layerOf(Array.from({ length: 96 }, (_, i) => from + i * 3600));
    const days = new TimeMarkPicker()
      .marks(hours, { zone: 'America/New_York', barSpacing: 80, spacing: 80, to: hours.baseIndex, future: false })
      .filter((m, i) => i > 0 && m.type === 'day');
    expect(days.map((m) => new Date(m.time * 1000).toISOString().slice(5, 13))).toEqual(['03-06T05', '03-07T05', '03-08T05', '03-09T04']);
  });

  it('hands a frame the labels in view alone', () => {
    const long = layerOf(sessions('2006-01-02', 5000));
    const scale = new TimeScale();
    scale.setWidth(800);
    scale.setBaseIndex(long.baseIndex);
    scale.setBarSpacing(8);
    const { from, to } = scale.visibleRange();
    const all = pick(long, 8);
    const marks = timeLabelFrame({ mode: 'weighted' }, new TimeMarkPicker(), scale, long, ZONE)!.marks!;
    expect(marks.length).toBeLessThan(15);
    expect(marks.filter((m) => m.index >= from && m.index <= to)).toEqual(all.filter((m) => m.index >= from && m.index <= to));
  });
});
