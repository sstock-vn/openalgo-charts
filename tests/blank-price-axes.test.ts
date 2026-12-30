/** `axisChrome.blankWhenEmpty`: a chart with no bar quotes no price, whatever its axes held before. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../src/indicators/index';
import { Chart } from '../src/core/chart';
import type { ChartOptions } from '../src/core/chart-types';
import { DrawingController } from '../src/draw/index';
import type { RecordingContext } from './helpers/fake-ctx';
import { fakeDocument, pointer, type FakeElement } from './helpers/fake-dom';

const BARS = Array.from({ length: 60 }, (_, i) => ({ time: 60 * (i + 1), open: 15, high: 17, low: 14, close: 16, volume: 100 }));
const charts: Chart[] = [];
// The chart listens for a pointer only where there is a window.
beforeEach(() => vi.stubGlobal('window', {}));
afterEach(() => {
  charts.splice(0).forEach((chart) => chart.destroy());
  vi.unstubAllGlobals();
});

/** Bars, then an RSI pane whose axis holds a declared 0 to 100. */
function mount(blankWhenEmpty: boolean | undefined, options: ChartOptions = {}) {
  const el = fakeDocument().createElement('div') as unknown as FakeElement;
  Object.assign(el, { clientWidth: 800, clientHeight: 600 });
  const chart = new Chart(el as unknown as HTMLElement, {
    document: fakeDocument(),
    pixelRatio: () => 1,
    shortcuts: false,
    timeNavigator: false,
    raf: {
      schedule: (cb) => {
        cb();
        return 1;
      },
      cancel: () => {},
    },
    axisChrome: blankWhenEmpty === undefined ? {} : { blankWhenEmpty },
    ...options,
  });
  charts.push(chart);
  chart.applySize(800, 600);
  const series = chart.addSeries('candlestick');
  series.setData(BARS);
  chart.addIndicator('rsi');
  return { chart, series, el };
}

/** The numbers a fresh frame prints on both canvases of a pane, with the pointer on its plot. */
function numbers(chart: Chart, el: FakeElement, pane: number): string[] {
  const { base, top } = chart.panes()[pane]!;
  const logs = [base, top].map((layer) => layer.ctx as unknown as RecordingContext);
  for (const log of logs) log.ops.length = 0;
  chart.invalidate((mask) => mask.invalidateGlobal(3));
  const rect = chart.plotRect(pane)!;
  el.dispatch('pointermove', pointer('move', rect.left + 300, rect.top + 60, { buttons: 0 }));
  const printed = logs.flatMap((log) => log.ops.filter((op) => op.type === 'fillText' && op.args[0]! >= rect.width).map((op) => op.text!));
  return [...new Set(printed)];
}

describe('price axes of a chart with no bars', () => {
  it('go blank: a fitted one, one scaled by hand and a declared one', () => {
    const { chart, series, el } = mount(true);
    chart.panes()[0]!.priceScale.setPriceRange({ min: 10, max: 20 });
    chart.setPriceAxisAutoFit(0, 'right', false);
    expect(numbers(chart, el, 0).length).toBeGreaterThan(2);
    expect(numbers(chart, el, 1).length).toBeGreaterThan(2);
    series.setData([]);
    expect(numbers(chart, el, 0)).toEqual([]);
    expect(numbers(chart, el, 1)).toEqual([]);
  });

  it('come back with the range the user set', () => {
    const { chart, series, el } = mount(true);
    chart.setPriceAxisAutoFit(0, 'right', false);
    chart.panes()[0]!.priceScale.setPriceRange({ min: 10, max: 20 });
    const before = numbers(chart, el, 0);
    series.setData([]);
    series.setData(BARS);
    expect(chart.panes()[0]!.priceScale.priceRange()).toEqual({ min: 10, max: 20 });
    expect(numbers(chart, el, 0)).toEqual(before);
  });

  it('take the grid on their ticks with them', () => {
    const { chart, series } = mount(true, { canvas: { grid: { placement: 'ticks' } } });
    chart.setPriceAxisAutoFit(0, 'right', false);
    const strokes = (): number => {
      const log = chart.panes()[0]!.base.ctx as unknown as RecordingContext;
      log.ops.length = 0;
      chart.invalidate((mask) => mask.invalidateGlobal(3));
      return log.ops.filter((op) => op.type === 'lineTo').length;
    };
    series.setData([]);
    const blank = strokes();
    chart.setAxisChromeOptions({ blankWhenEmpty: false });
    expect(strokes()).toBeGreaterThan(blank);
  });

  it('give the pointer no price', () => {
    const { chart, series, el } = mount(true);
    const prices: (number | null)[] = [];
    chart.on('crosshair:move', (event) => prices.push(event.price));
    numbers(chart, el, 0);
    expect(prices[prices.length - 1]).toBeGreaterThan(0);
    series.setData([]);
    numbers(chart, el, 0);
    expect(prices[prices.length - 1]).toBeNull();
  });

  it('give a pick on a named scale no price', () => {
    const { chart, series, el } = mount(true);
    const picked: number[] = [];
    const pick = (): void => {
      chart.beginPick('price', (value) => picked.push(value), { priceScaleId: 'right' });
      el.dispatch('pointerdown', pointer('down', 300, 60));
      el.dispatch('pointerup', pointer('up', 300, 60));
    };
    pick();
    expect(picked).toHaveLength(1);
    chart.addSeries('line').setData(BARS); // the scale is still there to read
    series.setData([]);
    pick();
    expect(picked).toHaveLength(1);
  });

  it('leave the drawings another series keeps on screen their place, their moves and their alert value', () => {
    const { chart, series } = mount(true);
    const draw = new DrawingController(chart);
    chart.addSeries('line').setData(BARS);
    const points = [
      { time: 600, price: 15 },
      { time: 1200, price: 16 },
    ];
    const { id } = draw.add({ tool: 'trend-line', paneIndex: 0, points, style: {} });
    series.setData([]);
    expect(draw.valueAt(id, 900)?.price).toBeCloseTo(15.5, 6);
    expect(chart.coordinateToPrice(chart.priceToCoordinate(15)!)).toBeCloseTo(15, 6);
    draw.nudge([id], 0, 10);
    const moved = draw.get(id)!.points[0]!.price;
    expect(moved).toBeLessThan(15);
    expect(draw.duplicate([id])[0]!.points[0]!.price).toBeLessThan(moved);
  });

  it('keep what they held by default', () => {
    const { chart, series, el } = mount(undefined);
    chart.setPriceAxisAutoFit(0, 'right', false);
    series.setData([]);
    expect(numbers(chart, el, 0).length).toBeGreaterThan(2);
  });
});
