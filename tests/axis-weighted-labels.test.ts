/**
 * The time axis with ranked labels, and the grid that stands on the axis ticks.
 * Both are asked for; a chart that sets neither keeps its evenly spaced grid
 * and its strided labels, which the older axis and grid suites pin.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { Chart, type ChartOptions } from '../src/core/chart';
import { priceTickCount } from '../src/render/axis';
import { darkTheme } from '../src/theme';
import { fakeDocument } from './helpers/fake-dom';
import type { Op, RecordingContext } from './helpers/fake-ctx';

const ZONE = 'Asia/Ho_Chi_Minh';
const DAY = 86_400;
const GRID = '#123456';
/** A bar's local date, short enough that no two labels touch at the default spacing. */
const ymd = (t: number): string => new Date((t + 7 * 3600) * 1000).toISOString().slice(0, 10).replace(/-/g, '');
const charts: Chart[] = [];
afterEach(() => {
  charts.splice(0).forEach((chart) => chart.destroy());
});

/** Weekday sessions stamped at local midnight, the first on 2025-07-01. */
const BARS = (() => {
  const out: { time: number; open: number; high: number; low: number; close: number }[] = [];
  for (let t = Date.UTC(2025, 6, 1) / 1000 - 7 * 3600; out.length < 200; t += DAY) {
    const weekday = new Date((t + 7 * 3600) * 1000).getUTCDay();
    const mid = 100 + 10 * Math.sin(out.length / 15);
    if (weekday !== 0 && weekday !== 6) out.push({ time: t, open: mid, high: mid + 2, low: mid - 2, close: mid + 1 });
  }
  return out;
})();

/** One frame recorded at `barSpacing`, `rightOffset` bars clear of the right edge: loading data fits the view to it first. */
function mount(options: Partial<ChartOptions> = {}, { ratio = 1, barSpacing = 9, rightOffset = 4 } = {}): Chart {
  const doc = fakeDocument();
  const el = doc.createElement('div') as unknown as HTMLElement;
  const chart = new Chart(el, {
    document: doc,
    pixelRatio: () => ratio,
    shortcuts: false,
    timeNavigator: false,
    theme: darkTheme,
    timezone: ZONE,
    raf: {
      schedule: (cb: () => void) => {
        cb();
        return 1;
      },
      cancel: () => {},
    },
    timeFormatter: (t, mark) => `${mark?.[0] ?? 'c'}:${ymd(t)}`,
    canvas: { grid: { placement: 'ticks', vertColor: GRID, horzColor: GRID } },
    axisChrome: { timeLabels: { mode: 'weighted' } },
    ...options,
  });
  charts.push(chart);
  chart.applySize(900, 600);
  chart.addSeries('candlestick').setData(BARS);
  chart.addSeries('line', { paneIndex: 1 }).setData(BARS.map((b) => ({ time: b.time, value: b.close })));
  chart.timeScale.setBarSpacing(barSpacing);
  chart.timeScale.setRightOffset(rightOffset);
  for (const pane of chart.panes()) (pane.base.ctx as unknown as RecordingContext).ops.length = 0;
  chart.invalidate((m) => m.invalidateGlobal(3));
  return chart;
}

/** What the one frame `mount` left recorded. */
const frame = (chart: Chart, pane: number): Op[] => (chart.panes()[pane]!.base.ctx as unknown as RecordingContext).ops;
/** The grid's strokes: every moveTo between a beginPath and the stroke made in the grid's colour. */
function gridLines(ops: Op[]): { xs: number[]; ys: number[] } {
  const xs: number[] = [],
    ys: number[] = [];
  let path: Op[] = [];
  for (const op of ops) {
    if (op.type === 'beginPath') path = [];
    else if (op.type === 'moveTo' || op.type === 'lineTo') path.push(op);
    else if (op.type === 'stroke' && op.strokeStyle === GRID)
      for (let i = 0; i + 1 < path.length; i += 2) {
        const [a, b] = [path[i]!.args, path[i + 1]!.args];
        if (a[0] === b[0]) xs.push(a[0]!);
        else ys.push(a[1]!);
      }
  }
  return { xs, ys };
}
const timeLabels = (ops: Op[]): Op[] => ops.filter((op) => op.type === 'fillText' && /^[ymdt]/.test(op.text ?? ''));

describe('grid on the axis ticks', () => {
  it('stands a vertical line over every time label, the same in every pane', () => {
    const chart = mount();
    const labels = timeLabels(frame(chart, 1)).map((op) => op.args[0]! + 0.5);
    expect(labels.length).toBeGreaterThan(3);
    expect(gridLines(frame(chart, 1)).xs).toEqual(labels);
    expect(gridLines(frame(chart, 0)).xs).toEqual(labels);
  });

  it('lays a horizontal line on every price of the ladder', () => {
    const chart = mount();
    const scale = chart.panes()[0]!.priceScale;
    const expected = scale.ticks(priceTickCount(scale.height)).map((p) => Math.round(scale.priceToY(p)) + 0.5);
    expect(gridLines(frame(chart, 0)).ys.sort((a, b) => a - b)).toEqual(expected.filter((y) => y > 0 && y < scale.height).sort((a, b) => a - b));
  });

  it('centres an odd device width on the pixel, and an even one between two', () => {
    const at = (ratio: number): number[] => gridLines(frame(mount({}, { ratio }), 0)).ys;
    expect(at(1).every((y) => y % 1 === 0.5)).toBe(true);
    expect(at(2).every((y) => y % 1 === 0)).toBe(true);
  });

  it('keeps the evenly spaced grid when the option is absent', () => {
    const chart = mount({ canvas: { grid: { vertColor: GRID, horzColor: GRID } } });
    expect(gridLines(frame(chart, 0)).xs.slice(0, 3)).toEqual([60, 120, 180]);
  });
});

describe('ranked time labels', () => {
  it('hands the formatter what each label marks', () => {
    const texts = timeLabels(frame(mount({}, { barSpacing: 4.4 }), 1)).map((op) => op.text);
    expect(texts).toContain('y:20260101');
    expect(texts).toContain('m:20251001');
  });

  it('says which year and which month begins, without a formatter of the host', () => {
    const ops = frame(mount({ timeFormatter: undefined }, { barSpacing: 4.4 }), 1);
    const texts = ops.filter((op) => op.type === 'fillText').map((op) => op.text);
    expect(texts).toContain('2026');
    expect(texts).toContain('Oct');
    expect(texts).not.toContain('01 Jan');
  });

  it('writes the year in bold when asked, and only the year', () => {
    const chart = mount({ axisChrome: { timeLabels: { mode: 'weighted', boldYear: true } } }, { barSpacing: 4.4 });
    for (const op of timeLabels(frame(chart, 1))) expect(op.font?.startsWith('600 '), op.text).toBe(op.text!.startsWith('y'));
  });

  it('labels the days to come only when asked', () => {
    const after = (future: boolean): number => {
      const chart = mount({ axisChrome: { timeLabels: { mode: 'weighted', future } } }, { barSpacing: 20, rightOffset: 20 });
      const last = ymd(BARS[BARS.length - 1]!.time);
      return timeLabels(frame(chart, 1)).filter((op) => op.text!.split(':')[1]! > last).length;
    };
    expect(after(false)).toBe(0);
    expect(after(true)).toBeGreaterThan(1);
  });

  it('drops the lesser of two labels whose text would touch', () => {
    const chart = mount(
      {
        axisChrome: { timeLabels: { mode: 'weighted', spacing: 30 } },
        timeFormatter: (_t, mark) => `${mark}`.padEnd(30, '.'),
      },
      { barSpacing: 4.4 },
    );
    const labels = timeLabels(frame(chart, 1)).map((op) => ({ x: op.args[0]!, text: op.text! }));
    expect(labels.some((l) => l.text.startsWith('y'))).toBe(true);
    const width = labels[0]!.text.length * 6;
    for (let i = 1; i < labels.length; i++) expect(labels[i]!.x - labels[i - 1]!.x).toBeGreaterThanOrEqual(width);
  });

  it('is chrome: a saved layout does not carry it', () => {
    const state = mount().getState();
    expect(JSON.stringify(state)).not.toContain('timeLabels');
  });
});
