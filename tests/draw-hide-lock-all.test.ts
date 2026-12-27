/**
 * `hidden` and `locked` act on every drawing at once and leave each one's own
 * switches alone: hidden, nothing paints and nothing can be picked or erased;
 * locked, nothing can be picked, dragged or erased. Off again, all is as it was.
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { Chart } from '../src/core/chart';
import { fakeDocument } from './helpers/fake-dom';
import { DrawingController } from '../src/draw/index';
import type { Bar } from '../src/model/bar';

beforeAll(() => {
  (globalThis as unknown as { window?: unknown }).window ??= {};
});

const BARS: Bar[] = Array.from({ length: 60 }, (_, i) => ({ time: 1700000000 + i * 60, open: 100, high: 102, low: 98, close: 101, volume: 1 }));
const charts: Chart[] = [];
afterEach(() => {
  for (const chart of charts.splice(0)) chart.destroy();
});

function make(): { chart: Chart; draw: DrawingController; id: string } {
  const doc = fakeDocument();
  const chart = new Chart(doc.createElement('div') as unknown as HTMLElement, {
    document: doc,
    pixelRatio: () => 1,
    shortcuts: false,
    raf: {
      schedule: (cb: (t: number) => void) => {
        cb(0);
        return 0;
      },
    },
  });
  chart.applySize(800, 600);
  chart.addSeries('candlestick').setData(BARS);
  charts.push(chart);
  const draw = new DrawingController(chart);
  const id = draw.add({
    tool: 'trend-line',
    paneIndex: 0,
    style: {},
    points: [
      { time: BARS[10]!.time, price: 100 },
      { time: BARS[30]!.time, price: 101 },
    ],
  }).id;
  return { chart, draw, id };
}

/** The ids the price pane's layers paint. */
function painted(draw: DrawingController): string[] {
  const l = (draw as unknown as { _layerSet: { _layers: Map<number, { bottom: unknown; top: unknown }> } })._layerSet._layers.get(0);
  if (l === undefined) return [];
  return [l.bottom, l.top].flatMap((layer) => (layer as { _drawings: { id: string }[] })._drawings.map((d) => d.id));
}

/** A body drag from the middle of the line, a minute and one price unit on. */
function drag(chart: Chart, id: string): void {
  const from = { time: BARS[20]!.time, price: 100.5 };
  chart.emit('drag', {
    id: `draw:${id}`,
    time: from.time + 60,
    price: from.price + 1,
    paneIndex: 0,
    fromTime: from.time,
    fromPrice: from.price,
    modifiers: {},
  });
  chart.emit('drag:end', {});
}

describe('hidden', () => {
  it('takes every drawing off the chart and out of the selection, and brings them back as they were', () => {
    const { draw, id } = make();
    draw.select(id);
    draw.setOptions({ hidden: true });
    expect(painted(draw)).toEqual([]);
    expect(draw.selection()).toEqual([]);
    expect(draw.get(id)?.visible).not.toBe(false);
    draw.setOptions({ hidden: false });
    expect(painted(draw)).toEqual([id]);
  });

  it('keeps a drawing added while hidden off the chart too', () => {
    const { draw } = make();
    draw.setOptions({ hidden: true });
    draw.add({ tool: 'horizontal-line', paneIndex: 0, style: {}, points: [{ time: BARS[5]!.time, price: 100 }] });
    expect(painted(draw)).toEqual([]);
  });
});

describe('locked', () => {
  it('lets no drag move a drawing, and lets one move it again once off', () => {
    const { chart, draw, id } = make();
    const before = JSON.stringify(draw.get(id)!.points);
    draw.setOptions({ locked: true });
    drag(chart, id);
    expect(JSON.stringify(draw.get(id)!.points)).toBe(before);
    expect(draw.get(id)?.locked).not.toBe(true);
    draw.setOptions({ locked: false });
    drag(chart, id);
    expect(JSON.stringify(draw.get(id)!.points)).not.toBe(before);
  });

  it('empties the selection and leaves the drawing painted', () => {
    const { draw, id } = make();
    draw.select(id);
    draw.setOptions({ locked: true });
    expect(draw.selection()).toEqual([]);
    expect(painted(draw)).toEqual([id]);
  });
});
