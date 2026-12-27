/**
 * `draw:add` says when the drawing is one the user just placed with a tool, so
 * a host can follow up on the placement (open the text editor on a fresh note)
 * without mistaking a paste, a duplicate, an undo or its own `add` for one.
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { Chart } from '../src/core/chart';
import { fakeDocument } from './helpers/fake-dom';
import { DrawingController } from '../src/draw/index';
import type { DrawingEvent } from '../src/draw/controller-types';
import type { Bar } from '../src/model/bar';

beforeAll(() => {
  const g = globalThis as unknown as { window?: unknown };
  g.window ??= {};
});

const bars: Bar[] = Array.from({ length: 120 }, (_, i) => {
  const c = 100 + Math.sin(i / 4) * 5;
  return { time: 1700000000 + i * 60, open: c, high: c + 2, low: c - 2, close: c, volume: 10 };
});

function rig(): { chart: Chart; draw: DrawingController; adds: DrawingEvent[] } {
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
  const draw = new DrawingController(chart);
  const adds: DrawingEvent[] = [];
  chart.on('draw:add', (e) => {
    adds.push(e as DrawingEvent);
  });
  return { chart, draw, adds };
}

const click = (chart: Chart, i: number, price: number): void => {
  chart.emit('click', { id: null, time: bars[i]!.time, price, paneIndex: 0, point: { x: 100 + i, y: 200 } });
};

describe('draw:add placed', () => {
  it('a drawing completed with a tool carries placed', () => {
    const { chart, draw, adds } = rig();
    draw.setTool('text');
    click(chart, 40, 101);
    expect(adds).toHaveLength(1);
    expect(adds[0]!.placed).toBe(true);
    draw.setTool('trend-line');
    click(chart, 10, 100);
    click(chart, 30, 104);
    expect(adds).toHaveLength(2);
    expect(adds[1]!.placed).toBe(true);
  });

  it('a host add, a duplicate, a paste and an undo do not', async () => {
    const { draw, adds } = rig();
    const made = draw.add({ tool: 'text', points: [{ time: bars[5]!.time, price: 100 }], style: {}, paneIndex: 0 });
    draw.duplicate([made.id]);
    await draw.copy([made.id]);
    await draw.paste();
    draw.remove(made.id);
    draw.undo();
    expect(adds.length).toBeGreaterThanOrEqual(3);
    expect(adds.every((e) => e.placed === undefined)).toBe(true);
  });

  it('a placement after a host add still carries it, and the host add before does not inherit it', () => {
    const { chart, draw, adds } = rig();
    draw.setTool('text');
    draw.add({ tool: 'text', points: [{ time: bars[5]!.time, price: 100 }], style: {}, paneIndex: 0 });
    click(chart, 50, 102);
    expect(adds.map((e) => e.placed)).toEqual([undefined, true]);
  });
});

describe('drawing:dblclick', () => {
  it('dblclick on a drawing emits drawing:dblclick and keeps the view', () => {
    const { chart, draw } = rig();
    const d = draw.add({
      tool: 'trend-line',
      points: [
        { time: bars[5]!.time, price: 100 },
        { time: bars[30]!.time, price: 104 },
      ],
      style: {},
      paneIndex: 0,
    });
    const seen: unknown[] = [];
    chart.on('drawing:dblclick', (e) => {
      seen.push(e);
    });
    chart.emit('click', { id: `draw:${d.id}`, time: bars[10]!.time, price: 101, paneIndex: 0, point: { x: 1, y: 1 } });
    const ev = { paneIndex: 0, x: 1, y: 1, handled: false };
    chart.emit('dblclick', ev);
    expect(seen).toEqual([{ id: d.id }]);
    expect(ev.handled).toBe(true);
  });

  it('a dblclick on empty space or while placing emits nothing', () => {
    const { chart, draw } = rig();
    const seen: unknown[] = [];
    chart.on('drawing:dblclick', (e) => {
      seen.push(e);
    });
    chart.emit('click', { id: null, time: bars[10]!.time, price: 101, paneIndex: 0, point: { x: 1, y: 1 } });
    chart.emit('dblclick', { paneIndex: 0, x: 1, y: 1, handled: false });
    draw.setTool('polyline');
    chart.emit('dblclick', { paneIndex: 0, x: 1, y: 1, handled: false });
    expect(seen).toEqual([]);
  });
});
