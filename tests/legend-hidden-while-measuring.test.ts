/**
 * `ChartOptions.legendHiddenWhileMeasuring`: while a measure is live
 * (`draw:measure` active) no legend row paints, the studies' and a host's own
 * `PaneLegend` alike, and they come back when it ends. Off by default.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import '../src/indicators/index';
import { Chart, type ChartOptions } from '../src/core/chart';
import { InvalidationLevel } from '../src/core/invalidate-mask';
import { PaneLegend } from '../src/primitives/pane-legend';
import { fakeDocument } from './helpers/fake-dom';
import type { Bar } from '../src/model/bar';

beforeAll(() => {
  const g = globalThis as unknown as { window?: unknown };
  g.window ??= {};
});

const charts: Chart[] = [];
afterEach(() => {
  for (const chart of charts.splice(0)) chart.destroy();
  vi.restoreAllMocks();
});

const bars: Bar[] = Array.from({ length: 80 }, (_, i) => ({
  time: 1700000000 + i * 60,
  open: 100,
  high: 101 + (i % 3),
  low: 99,
  close: 100.5,
  volume: 10,
}));

function make(options: Partial<ChartOptions> = {}): { chart: Chart; host: PaneLegend } {
  const chart = new Chart(fakeDocument().createElement('div') as unknown as HTMLElement, {
    document: fakeDocument(),
    pixelRatio: () => 1,
    shortcuts: false,
    raf: {
      schedule: (cb: (t: number) => void) => {
        cb(0);
        return 1;
      },
      cancel: () => {},
    },
    ...options,
  });
  chart.applySize(800, 600);
  chart.addSeries('candlestick').setData(bars);
  chart.addIndicator('rsi');
  const host = new PaneLegend({ id: 'host', title: 'Host', actions: [] });
  chart.addPrimitive(host, 0);
  charts.push(chart);
  return { chart, host };
}

/** Which legends paint on one full frame. */
function painted(chart: Chart): Set<PaneLegend> {
  const seen = new Set<PaneLegend>();
  const spy = vi.spyOn(PaneLegend.prototype, 'draw').mockImplementation(function (this: PaneLegend) {
    seen.add(this);
  });
  chart.invalidate((m) => m.invalidateGlobal(InvalidationLevel.Full));
  spy.mockRestore();
  return seen;
}

describe('legendHiddenWhileMeasuring', () => {
  it('hides every legend row while a measure is live, and brings them back', () => {
    const { chart, host } = make({ legendHiddenWhileMeasuring: true });
    const before = painted(chart);
    expect(before.has(host)).toBe(true);
    expect(before.size).toBeGreaterThan(1);
    chart.emit('draw:measure', { active: true });
    expect(painted(chart).size).toBe(0);
    chart.emit('draw:measure', { active: false });
    expect(painted(chart)).toEqual(before);
  });

  it('is off by default', () => {
    const { chart, host } = make();
    chart.emit('draw:measure', { active: true });
    expect(painted(chart).has(host)).toBe(true);
  });
});
