/**
 * How the pointer finds drawings, as options: a fill as a target or not
 * (`hitInteriors`), the line tolerance (`hitTolerance`) and whether a locked
 * drawing still takes the click that selects it (`lockedSelectable`).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { Chart } from '../src/core/chart';
import { fakeDocument } from './helpers/fake-dom';
import { DrawingController, DrawingLayer, registerBuiltinDrawingTools, registerDrawingTool } from '../src/draw/index';
import { RECTANGLE } from '../src/draw/tools';
import type { Drawing } from '../src/draw/types';
import type { Bar } from '../src/model/bar';
import { darkTheme } from '../src/theme';

beforeAll(() => {
  const g = globalThis as unknown as { window?: unknown };
  g.window ??= {};
  registerBuiltinDrawingTools();
});

const identity = {
  timeScale: { indexToX: (i: number) => i },
  priceScale: { priceToY: (p: number) => p, format: (p: number) => String(p) },
  dataLayer: { timeToIndexFloat: (t: number) => t },
  plotWidth: 800,
  plotHeight: 600,
  priceAxisWidth: 60,
  dpr: 1,
  theme: darkTheme,
} as never;

const rect = (extra: Partial<Drawing> = {}): Drawing => ({
  id: 'r',
  tool: 'rectangle',
  paneIndex: 0,
  zIndex: 0,
  style: { fill: true },
  points: [
    { time: 100, price: 100 },
    { time: 300, price: 200 },
  ],
  ...extra,
});

const layerWith = (d: Drawing, interiors: boolean, tolerance?: number, lockedSelectable = false): DrawingLayer => {
  const layer = new DrawingLayer('top');
  layer.setDrawings([d]);
  layer.setHitOptions(interiors, tolerance, lockedSelectable);
  return layer;
};

describe('hitInteriors and hitTolerance', () => {
  it('defaults unchanged: a click inside a filled rectangle picks it', () => {
    expect(layerWith(rect(), true).hitTest(200, 150, identity)?.externalId).toBe('draw:r');
  });

  it('hitInteriors false ignores a click inside', () => {
    expect(layerWith(rect(), false).hitTest(200, 150, identity)).toBeNull();
  });

  it('edge still hits', () => {
    expect(layerWith(rect(), false).hitTest(200, 102, identity)?.externalId).toBe('draw:r');
  });

  it('a tool with hitInterior keeps its inside', () => {
    registerDrawingTool({ ...RECTANGLE, id: 'solid-box', hitInterior: true });
    expect(layerWith(rect({ tool: 'solid-box' }), false).hitTest(200, 150, identity)?.externalId).toBe('draw:r');
  });

  it('tolerance from options', () => {
    expect(layerWith(rect(), false).hitTest(200, 105, identity)?.externalId).toBe('draw:r');
    expect(layerWith(rect(), false, 4).hitTest(200, 105, identity)).toBeNull();
    expect(layerWith(rect(), false, 4).hitTest(200, 103.5, identity)?.externalId).toBe('draw:r');
  });
});

describe('lockedSelectable', () => {
  it('default unchanged: a locked drawing takes no click', () => {
    expect(layerWith(rect({ locked: true }), true).hitTest(200, 150, identity)).toBeNull();
  });

  it('a locked drawing answers, without a drag and without handles', () => {
    const layer = layerWith(rect({ locked: true }), true, undefined, true);
    const hit = layer.hitTest(200, 150, identity);
    expect(hit?.externalId).toBe('draw:r');
    expect(hit?.draggable).toBe(false);
    layer.setSelected(['r']);
    expect(layer.hitTest(100, 100, identity)?.externalId).toBe('draw:r');
  });

  const bars: Bar[] = Array.from({ length: 60 }, (_, i) => ({ time: 1700000000 + i * 60, open: 100, high: 101, low: 99, close: 100 }));
  const rig = (lockedSelectable: boolean) => {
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
    chart.addSeries('candlestick').setData(bars);
    const draw = new DrawingController(chart, { lockedSelectable });
    const d = draw.add({ tool: 'horizontal-line', paneIndex: 0, style: {}, locked: true, points: [{ time: bars[10]!.time, price: 100 }] });
    return { chart, draw, d };
  };

  it('locked selectable selects on a click; it still does not move or delete', () => {
    const { chart, draw, d } = rig(true);
    chart.emit('click', { id: `draw:${d.id}`, time: bars[10]!.time, price: 100, paneIndex: 0, point: { x: 1, y: 1 } });
    expect(draw.selection()).toEqual([d.id]);
    draw.nudge([d.id], 0, -5);
    expect(draw.get(d.id)!.points[0]!.price).toBe(100);
    chart.emit('drag', { id: `draw:${d.id}`, time: bars[20]!.time, price: 100.5, paneIndex: 0, fromTime: bars[10]!.time, fromPrice: 100 });
    chart.emit('drag:end', {});
    expect(draw.get(d.id)!.points[0]!.price).toBe(100);
  });
});

describe('cursors', () => {
  it('cursor map applies on hover, handle and drag', () => {
    const layer = layerWith(rect({ style: {} }), true);
    expect(layer.hitTest(200, 100, identity)?.cursor).toBe('move');
    expect(layer.hitTest(200, 100, identity)?.dragCursor).toBeUndefined();
    layer.setCursors({ body: 'pointer', handle: 'default', dragging: 'grabbing' });
    const body = layer.hitTest(200, 100, identity);
    expect(body?.cursor).toBe('pointer');
    expect(body?.dragCursor).toBe('grabbing');
    layer.setSelected(['r']);
    // A rectangle's handles keep their resize cursors; a line's anchors take the map's.
    expect(layer.hitTest(300, 150, identity)?.cursor).toBe('ew-resize');
    const line = layerWith(rect({ tool: 'trend-line', style: {} }), true);
    line.setCursors({ handle: 'default' });
    line.setSelected(['r']);
    expect(line.hitTest(100, 100, identity)?.cursor).toBe('default');
  });
});

describe('dragCursor on the chart', () => {
  it('a held primitive shows its dragCursor, and its cursor before the press', async () => {
    const { vi } = await import('vitest');
    const { fakeDocument: doc0, pointer } = await import('./helpers/fake-dom');
    vi.stubGlobal('window', {});
    const document = doc0();
    const el = document.createElement('div') as unknown as { style: { cursor: string }; dispatch(t: string, e: unknown): void };
    const chart = new Chart(el as unknown as HTMLElement, {
      document,
      shortcuts: false,
      timeNavigator: false,
      raf: {
        schedule: (cb) => {
          cb();
          return 1;
        },
        cancel() {},
      },
    });
    chart.applySize(800, 600);
    chart
      .addSeries('candlestick')
      .setData(Array.from({ length: 100 }, (_, i) => ({ time: 1700000000 + i * 60, open: 100, high: 101, low: 99, close: 100 })));
    chart.addPrimitive({
      zOrder: () => 'top',
      draw: () => {},
      hitTest: () => ({ externalId: 'x', zOrder: 'top', distance: 0, cursor: 'pointer', dragCursor: 'grabbing', draggable: true }),
    });
    el.dispatch('pointermove', pointer('move', 300, 200));
    expect(el.style.cursor).toBe('pointer');
    el.dispatch('pointerdown', pointer('down', 300, 200));
    expect(el.style.cursor).toBe('grabbing');
    el.dispatch('pointerup', pointer('up', 300, 200));
    chart.destroy();
    vi.unstubAllGlobals();
  });
});
