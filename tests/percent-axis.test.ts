/** The percent axis: the sign its ticks carry, the line at 0%, and the fit a change of mode keeps. */
import { afterEach, describe, expect, it } from 'vitest';
import { Chart } from '../src/core/chart';
import type { CanvasOptions } from '../src/render/grid';
import { darkTheme } from '../src/theme';
import { fakeDocument } from './helpers/fake-dom';
import type { Op, RecordingContext } from './helpers/fake-ctx';

const charts: Chart[] = [];
afterEach(() => {
  charts.splice(0).forEach((chart) => chart.destroy());
});

const ZERO = '#123456';

function mount(canvas: CanvasOptions = {}): Chart {
  const doc = fakeDocument();
  const chart = new Chart(doc.createElement('div') as unknown as HTMLElement, {
    document: doc,
    pixelRatio: () => 1,
    shortcuts: false,
    timeNavigator: false,
    theme: darkTheme,
    raf: {
      schedule: (cb: () => void) => {
        cb();
        return 1;
      },
      cancel: () => {},
    },
  });
  charts.push(chart);
  chart.applySize(900, 640);
  chart.setCanvasOptions(canvas);
  // Rises to +50% and falls to -20% of the first close.
  const closes = Array.from({ length: 40 }, (_, i) => 100 + (i < 20 ? i * 2.5 : 50 - (i - 19) * 3.5));
  chart.addSeries('line', { style: { priceLineVisible: false } }).setData(closes.map((value, i) => ({ time: 1_758_000_000 + i * 86_400, value })));
  return chart;
}

function repaint(chart: Chart): Op[] {
  const rec = chart.panes()[0]!.base.ctx as unknown as RecordingContext;
  rec.ops.length = 0;
  chart.invalidate((m) => m.invalidateGlobal(3));
  return rec.ops;
}
const percents = (ops: Op[]): string[] => ops.flatMap((op) => (op.type === 'fillText' && op.text?.endsWith('%') ? [op.text] : []));

describe('the sign of a percent tick', () => {
  it('is written on gains and losses by default', () => {
    const chart = mount();
    chart.setPriceAxisOptions(0, 'right', { mode: 'percentage' });
    expect(percents(repaint(chart))).toContain('+20.00%');
  });

  it('can be left off the gains, while the value tag keeps it', () => {
    const chart = mount({ scales: { percentSign: 'negative' } });
    chart.setPriceAxisOptions(0, 'right', { mode: 'percentage' });
    chart.addSeries('line', { style: { color: '#ff0000' } }).setData([
      { time: 1_758_000_000, value: 100 },
      { time: 1_758_000_000 + 39 * 86_400, value: 133 },
    ]);
    const labels = percents(repaint(chart));
    expect(labels).toContain('20.00%');
    expect(labels).toContain('-20.00%');
    expect(labels).not.toContain('+20.00%');
    expect(labels).toContain('+33.00%');
  });
});

describe('the line at 0%', () => {
  const lines = (chart: Chart): Op[] => repaint(chart).filter((op) => op.type === 'stroke' && op.strokeStyle === ZERO);

  it('is drawn only when it has a colour, and only on a percent axis', () => {
    const plain = mount();
    plain.setPriceAxisOptions(0, 'right', { mode: 'percentage' });
    expect(lines(plain)).toHaveLength(0);

    const chart = mount({ grid: { baselineColor: ZERO } });
    expect(lines(chart)).toHaveLength(0);
    chart.setPriceAxisOptions(0, 'right', { mode: 'percentage' });
    expect(lines(chart)).toHaveLength(1);
    chart.setPriceAxisOptions(0, 'right', { mode: 'linear' });
    expect(lines(chart)).toHaveLength(0);
  });
});

describe('a change of mode', () => {
  it('keeps an axis that fits its data fitting it', () => {
    const chart = mount();
    chart.setPriceAxisOptions(0, 'right', { mode: 'percentage' });
    repaint(chart);
    expect(chart.priceAxisState(0, 'right')?.autoFit).toBe(true);
  });
});
