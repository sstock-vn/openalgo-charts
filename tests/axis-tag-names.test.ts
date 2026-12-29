/**
 * What a value tag says besides its number: whose it is, in a second tag on the
 * plot's side of the axis, and whether it is the latest value or the one of the
 * bar on screen when the reader has scrolled back.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { Chart, type AxisChromeOptions } from '../src/core/chart';
import { registerIndicator } from '../src/model/indicator-registry';
import { darkTheme } from '../src/theme';
import { fakeDocument } from './helpers/fake-dom';
import type { Op, RecordingContext } from './helpers/fake-ctx';

const charts: Chart[] = [];
afterEach(() => {
  charts.splice(0).forEach((chart) => chart.destroy());
});

const LINE = '#1010c0';
const T0 = 1_758_000_000;
const times = Array.from({ length: 60 }, (_, i) => T0 + i * 86_400);

registerIndicator({
  id: 'test-named-tag',
  name: 'Named',
  category: 'Custom',
  placement: 'pane',
  inputs: [{ key: 'symbol', type: 'text', label: 'Symbol', default: 'INDEX' }],
  plots: [{ key: 'v', type: 'line', title: 'V', style: { color: LINE }, tagName: (settings) => String(settings.symbol) }],
  calc: (bars) => ({ v: bars.map((_, i) => 500 + i) }),
});

function mount(axisChrome: AxisChromeOptions, scrolledBack = false): Chart {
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
    axisChrome,
  });
  charts.push(chart);
  chart.applySize(900, 640);
  chart.setCanvasOptions({ scales: { valuesAt: 'visible' } });
  chart.setDataContext({ symbol: 'ACME', interval: '1D' });
  chart.addSeries('candlestick').setData(times.map((time, i) => ({ time, open: 100 + i, high: 102 + i, low: 99 + i, close: 101 + i })));
  if (scrolledBack) chart.timeScale.setRightOffset(-20);
  return chart;
}

const repaint = (chart: Chart, pane = 0): Op[] => {
  const rec = chart.panes()[pane]!.base.ctx as unknown as RecordingContext;
  rec.ops.length = 0;
  chart.invalidate((m) => m.invalidateGlobal(3));
  return rec.ops;
};
const textAt = (ops: Op[], text: string): Op | undefined => ops.find((op) => op.type === 'fillText' && op.text === text);

/** Outlined tags: candle borders are stroked too, but on the plot. */
const boxes = (chart: Chart, ops: Op[]): Op[] => ops.filter((op) => op.type === 'strokeRect' && op.args[0]! >= chart.timeScale.width);

describe('the instrument names its tag', () => {
  it('only when asked', () => {
    expect(textAt(repaint(mount({})), 'ACME')).toBeUndefined();
  });

  it('on the plot side of the axis, level with the price', () => {
    const chart = mount({ valueTags: { symbol: true } });
    const ops = repaint(chart);
    const name = textAt(ops, 'ACME')!,
      price = textAt(ops, '160.0')!;
    expect(name.args[0]).toBeLessThan(chart.timeScale.width);
    expect(name.args[1]).toBe(price.args[1]);
    expect(price.args[0]).toBeGreaterThan(chart.timeScale.width);
  });

  it('follows the symbol', () => {
    const chart = mount({ valueTags: { symbol: true } });
    chart.setDataContext({ symbol: 'OTHER', interval: '1D' });
    const ops = repaint(chart);
    expect(textAt(ops, 'OTHER')).toBeDefined();
    expect(textAt(ops, 'ACME')).toBeUndefined();
  });
});

describe('a study plot names its tag', () => {
  it('from its settings, and again when they change', () => {
    const chart = mount({});
    const study = chart.addIndicator('test-named-tag');
    expect(textAt(repaint(chart, 1), 'INDEX')).toBeDefined();
    study.setSettings({ symbol: 'SECTOR' });
    const ops = repaint(chart, 1);
    expect(textAt(ops, 'SECTOR')).toBeDefined();
    expect(textAt(ops, 'INDEX')).toBeUndefined();
  });
});

describe('a value of the bar on screen, not of the latest', () => {
  it('is filled like any other by default', () => {
    const chart = mount({}, true);
    expect(boxes(chart, repaint(chart))).toHaveLength(0);
  });

  it('is outlined when asked', () => {
    const chart = mount({ valueTags: { outlinePast: true } }, true);
    expect(boxes(chart, repaint(chart))).toHaveLength(1);
  });

  it('is filled again at the latest bar', () => {
    const chart = mount({ valueTags: { outlinePast: true } });
    chart.addIndicator('test-named-tag');
    expect(boxes(chart, repaint(chart, 1))).toHaveLength(0);
  });
});

describe('a series of bars with no line at its latest price', () => {
  it('tags the bar on screen, as a study does', () => {
    const chart = mount({ valueTags: { outlinePast: true } }, true);
    chart
      .addSeries('candlestick', { paneIndex: 1, style: { priceLineVisible: false } })
      .setData(times.map((time, i) => ({ time, open: 700 + i, high: 702 + i, low: 699 + i, close: 701 + i })));
    chart.timeScale.setRightOffset(-20);
    const ops = repaint(chart, 1);
    expect(textAt(ops, '760.0')).toBeUndefined();
    expect(boxes(chart, ops)).toHaveLength(1);
  });
});
