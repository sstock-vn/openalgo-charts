/**
 * Value tags that would land on each other. By default the later one is
 * dropped, which on a volume pane loses the average the moment it meets the
 * bar; `axisChrome.valueTags.stack` moves them apart instead.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { Chart, type AxisChromeOptions } from '../src/core/chart';
import { seriesValueTags, type ValueTag } from '../src/core/pane-value-tags';
import { stackAxisLabels } from '../src/render/axis';
import { darkTheme } from '../src/theme';
import { fakeDocument } from './helpers/fake-dom';
import type { Op, RecordingContext } from './helpers/fake-ctx';

const bounds = { top: 0, bottom: 400 };

describe('stacking labels', () => {
  it('leaves labels that do not touch where they are', () => {
    expect(stackAxisLabels([100, 200, 300], 17, bounds)).toEqual([100, 200, 300]);
  });

  it('spreads two that meet evenly about where they met', () => {
    expect(stackAxisLabels([100, 101], 17, bounds)).toEqual([92, 109]);
  });

  it('keeps them in the order of their values, whatever order they came in', () => {
    const [low, high, mid] = stackAxisLabels([205, 195, 200], 17, bounds)!;
    expect(high).toBeLessThan(mid!);
    expect(mid).toBeLessThan(low!);
    expect([high, mid, low]).toEqual([183, 200, 217]);
  });

  it('pushes a second group on when the first grows into it', () => {
    const [a, b, c] = stackAxisLabels([100, 100, 115], 17, bounds)!;
    expect(b! - a!).toBe(17);
    expect(c! - b!).toBe(17);
    expect((a! + b! + c!) / 3).toBeCloseTo(105, 0);
  });

  it('holds the stack inside the strip', () => {
    expect(stackAxisLabels([2, 3], 17, bounds)).toEqual([8.5, 25.5]);
    expect(stackAxisLabels([398, 399], 17, bounds)).toEqual([374.5, 391.5]);
  });

  it('works round a label that may not move', () => {
    const fixed = { y: 200, height: 16 };
    const [above, below] = stackAxisLabels([198, 203], 17, bounds, fixed)!;
    expect(above).toBeLessThanOrEqual(200 - 16.5);
    expect(below).toBeGreaterThanOrEqual(200 + 16.5);
  });

  it('sends a label past a fixed one when its own side has no room', () => {
    const [y] = stackAxisLabels([5], 17, bounds, { y: 8, height: 16 })!;
    expect(y).toBeGreaterThanOrEqual(8 + 16.5);
  });

  it('gives up when the strip cannot hold them all', () => {
    expect(stackAxisLabels([10, 10, 10], 17, { top: 0, bottom: 40 })).toBeNull();
  });
});

const charts: Chart[] = [];
afterEach(() => {
  charts.splice(0).forEach((chart) => chart.destroy());
});

const RED = '#c01010',
  BLUE = '#1010c0',
  OWN = '#777777';
const T0 = 1_758_000_000;

/** Tag boxes in the axis strip, for two studies whose values meet in a pane of their own. */
function tags(axisChrome?: AxisChromeOptions): { y: number; fill: string | undefined }[] {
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
  // Reading the bar on screen, neither study is a last price: both are values.
  chart.setCanvasOptions({ scales: { valuesAt: 'visible' } });
  charts.push(chart);
  chart.applySize(900, 640);
  const times = Array.from({ length: 50 }, (_, i) => T0 + i * 300);
  chart.addSeries('candlestick').setData(times.map((time) => ({ time, open: 10, high: 12, low: 9, close: 11 })));
  chart.addSeries('histogram', { paneIndex: 1, style: { color: OWN } }).setData(times.map((time, i) => ({ time, value: 100 + (i % 7), color: RED })));
  chart.addSeries('line', { paneIndex: 1, style: { color: BLUE } }).setData(times.map((time) => ({ time, value: 100.5 })));
  const rec = chart.panes()[1]!.base.ctx as unknown as RecordingContext;
  rec.ops.length = 0;
  chart.invalidate((m) => m.invalidateGlobal(3));
  return rec.ops
    .filter((op: Op) => op.type === 'fillRect' && op.args[0]! >= chart.timeScale.width && op.args[3] === 16)
    .map((op) => ({ y: op.args[1]!, fill: op.fillStyle }));
}

describe('the colour of a series that has one per direction', () => {
  const bar = { time: 1, open: 5, high: 6, low: 3, close: 4 };
  const style = { color: BLUE, upColor: OWN, downColor: RED };
  const colorOf = (pointColor: boolean): string | undefined => {
    const out: ValueTag[] = [];
    seriesValueTags({ style, scaleId: 'right' }, false, { bar }, undefined, out, undefined, pointColor);
    return out[0]?.color;
  };

  it('is its one colour by default, and the direction it is painted in when tags take the bar', () => {
    expect(colorOf(false)).toBe(BLUE);
    expect(colorOf(true)).toBe(RED);
  });
});

describe('a pane whose value tags meet', () => {
  it('drops the later one by default', () => {
    expect(tags().map((t) => t.fill)).toEqual([OWN]);
  });

  it('keeps both, clear of each other, when they stack', () => {
    const [bar, average, ...rest] = tags({ valueTags: { stack: true } });
    expect(rest).toEqual([]);
    expect([bar?.fill, average?.fill]).toEqual([OWN, BLUE]);
    expect(Math.abs(bar!.y - average!.y)).toBeGreaterThanOrEqual(16);
  });

  it('colours a tag by its own bar when asked, and by the series otherwise', () => {
    expect(tags({ valueTags: { stack: true, pointColor: true } }).map((t) => t.fill)).toEqual(['rgba(192,16,16,1)', BLUE]);
  });
});
