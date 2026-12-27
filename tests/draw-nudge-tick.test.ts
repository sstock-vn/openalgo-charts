/**
 * `nudge: 'tick'`: an arrow key moves a selected drawing one price step up or
 * down, one bar left or right (across a gap in the data), Shift no further;
 * a pinned drawing still moves in pixels.
 */
import { describe, expect, it, beforeAll } from 'vitest';
import { Chart } from '../src/core/chart';
import { fakeDocument } from './helpers/fake-dom';
import { DrawingController } from '../src/draw/index';
import { keyToDrawingAction } from '../src/draw/keys';
import type { Bar } from '../src/model/bar';

beforeAll(() => {
  const g = globalThis as unknown as { window?: unknown };
  g.window ??= {};
});

const DAY = 86400;
// Weekdays only: Friday at index 4 is followed by Monday at index 5.
const MON = 1704067200; // 2024-01-01, a Monday
const bars: Bar[] = Array.from({ length: 60 }, (_, i) => {
  const week = Math.floor(i / 5),
    day = i % 5;
  return { time: MON + (week * 7 + day) * DAY, open: 100, high: 101, low: 99, close: 100 };
});

function rig(nudge?: 'pixel' | 'tick'): { chart: Chart; draw: DrawingController } {
  const chart = new Chart(fakeDocument().createElement('div') as unknown as HTMLElement, {
    document: fakeDocument(),
    raf: {
      schedule: (cb: (t: number) => void) => {
        cb(0);
        return 0;
      },
    },
    pixelRatio: () => 1,
    shortcuts: false,
  });
  chart.applySize(800, 600);
  chart.addSeries('candlestick').setData(bars);
  chart.panes()[0]!.priceScale.setOptions({ minMove: 0.05 });
  return { chart, draw: new DrawingController(chart, nudge === undefined ? {} : { nudge }) };
}

const key = (k: string, shift = false) =>
  keyToDrawingAction({ key: k, shiftKey: shift } as never, { hasSelection: true, hasTarget: true, editingText: false });

describe('nudge tick', () => {
  it('without a tick size, one step is the series precision', () => {
    // No minMove (so the axis infers its labels), the candles at precision 2: one step moves one hundredth;
    // one pixel would move whatever the zoom makes it (0.02 at that scale).
    const chart = new Chart(fakeDocument().createElement('div') as unknown as HTMLElement, {
      document: fakeDocument(),
      raf: {
        schedule: (cb: (t: number) => void) => {
          cb(0);
          return 0;
        },
      },
      pixelRatio: () => 1,
      shortcuts: false,
    });
    chart.applySize(800, 600);
    const series = chart.addSeries('candlestick');
    series.setData(bars);
    series.applyOptions({ precision: 2 });
    const draw = new DrawingController(chart, { nudge: 'tick' });
    const d = draw.add({ tool: 'horizontal-line', paneIndex: 0, style: {}, points: [{ time: bars[10]!.time, price: 100 }] });
    draw.nudge([d.id], 0, -1);
    expect(draw.get(d.id)!.points[0]!.price).toBeCloseTo(100.01, 10);
  });

  it('tick mode adds minMove', () => {
    const { chart, draw } = rig('tick');
    const step = chart.panes()[0]!.priceScale.options.minMove ?? 0;
    expect(step).toBeGreaterThan(0);
    const d = draw.add({ tool: 'horizontal-line', paneIndex: 0, style: {}, points: [{ time: bars[10]!.time, price: 100 }] });
    draw.nudge([d.id], 0, -1);
    expect(draw.get(d.id)!.points[0]!.price).toBeCloseTo(100 + step, 10);
    draw.nudge([d.id], 0, 1);
    expect(draw.get(d.id)!.points[0]!.price).toBeCloseTo(100, 10);
  });

  it('right moves one bar over a weekend gap', () => {
    const { draw } = rig('tick');
    const d = draw.add({ tool: 'vertical-line', paneIndex: 0, style: {}, points: [{ time: bars[4]!.time, price: 100 }] });
    draw.nudge([d.id], 1, 0);
    expect(draw.get(d.id)!.points[0]!.time).toBe(bars[5]!.time);
    draw.nudge([d.id], -1, 0);
    expect(draw.get(d.id)!.points[0]!.time).toBe(bars[4]!.time);
  });

  it('Shift moves one tick, as without it', () => {
    const { chart, draw } = rig('tick');
    const step = chart.panes()[0]!.priceScale.options.minMove ?? 0;
    const a = key('ArrowUp'),
      b = key('ArrowUp', true);
    const d = draw.add({ tool: 'horizontal-line', paneIndex: 0, style: {}, points: [{ time: bars[10]!.time, price: 100 }] });
    if (a?.type !== 'nudge' || b?.type !== 'nudge') throw new Error('arrow keys nudge');
    draw.nudge([d.id], b.dx, b.dy);
    expect(draw.get(d.id)!.points[0]!.price).toBeCloseTo(100 + step, 10);
  });

  it('pixel mode is unchanged', () => {
    const { draw } = rig();
    const d = draw.add({ tool: 'vertical-line', paneIndex: 0, style: {}, points: [{ time: bars[4]!.time, price: 100 }] });
    draw.nudge([d.id], 1, 0);
    const t = draw.get(d.id)!.points[0]!.time;
    expect(t).toBeGreaterThan(bars[4]!.time);
    expect(t).toBeLessThan(bars[5]!.time);
  });

  it('viewport still px', () => {
    const { draw } = rig('tick');
    const d = draw.add({
      tool: 'rectangle',
      paneIndex: 0,
      style: {},
      space: 'viewport',
      points: [],
      viewportPoints: [
        { x: 0.1, y: 0.1 },
        { x: 0.3, y: 0.3 },
      ],
    } as never);
    const before = draw.get(d.id)!.viewportPoints![0]!.x;
    draw.nudge([d.id], 1, 0);
    expect(draw.get(d.id)!.viewportPoints![0]!.x).toBeGreaterThan(before);
    expect(draw.get(d.id)!.viewportPoints![0]!.x - before).toBeLessThan(0.01);
  });
});
