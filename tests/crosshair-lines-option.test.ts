/**
 * `setCanvasOptions({ crosshair: { lines: false } })` leaves the crosshair's
 * lines out, for a plain arrow pointer, while its axis tags still follow the
 * pointer; `true` (or unset) draws them as before.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { Chart } from '../src/core/chart';
import { fakeDocument, pointer, type FakeElement } from './helpers/fake-dom';
import type { RecordingContext } from './helpers/fake-ctx';
import type { Bar } from '../src/model/bar';

beforeAll(() => {
  (globalThis as unknown as { window?: unknown }).window ??= {};
});

const BARS: Bar[] = Array.from({ length: 90 }, (_, i) => ({ time: 1735699500 + i * 300, open: 100, high: 103, low: 97, close: 101, volume: 1 }));

function build(): { chart: Chart; el: FakeElement } {
  const doc = fakeDocument();
  const el = doc.createElement('div') as unknown as FakeElement;
  const chart = new Chart(el, {
    document: doc,
    pixelRatio: () => 1,
    shortcuts: false,
    raf: {
      schedule: (cb: () => void) => {
        cb();
        return 1;
      },
      cancel: () => {},
    },
  });
  chart.applySize(800, 600);
  chart.addSeries('candlestick').setData(BARS);
  return { chart, el };
}

/** The top layer's latest frame after a hover at (300, 200): its vertical line from the plot's top, and its text. */
function frame(chart: Chart, el: FakeElement): { line: boolean; texts: string[] } {
  el.dispatch('pointermove', pointer('move', 300, 200, { buttons: 0 }));
  const all = (chart.panes()[0]!.top.ctx as unknown as RecordingContext).ops;
  const ops = all.slice(all.map((o) => o.type).lastIndexOf('clearRect'));
  return {
    line: ops.some((o) => o.type === 'moveTo' && o.args[1] === 0),
    texts: ops.filter((o) => o.type === 'fillText').map((o) => String(o.text)),
  };
}

describe('crosshair lines', () => {
  it('draws them by default', () => {
    const { chart, el } = build();
    expect(frame(chart, el).line).toBe(true);
  });

  it('leaves them out with lines false, and keeps the price tag', () => {
    const { chart, el } = build();
    const before = frame(chart, el).texts;
    chart.setCanvasOptions({ crosshair: { lines: false } });
    const after = frame(chart, el);
    expect(after.line).toBe(false);
    expect(after.texts).toEqual(before);
    chart.setCanvasOptions({ crosshair: { lines: true } });
    expect(frame(chart, el).line).toBe(true);
  });
});
