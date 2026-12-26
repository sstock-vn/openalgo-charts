/**
 * Virtual handles: a tool can offer handles beyond its anchors. The rectangle
 * offers its other two corners and its four mid-edges; a mid-edge drag moves
 * that side only, a corner drag keeps the opposite corner. A tool without the
 * hook keeps one handle per anchor.
 */
import { describe, expect, it, beforeAll } from 'vitest';
import { Chart } from '../src/core/chart';
import { fakeDocument } from './helpers/fake-dom';
import { DrawingController, DrawingLayer, registerBuiltinDrawingTools } from '../src/draw/index';
import { RECTANGLE } from '../src/draw/tools';
import type { Drawing } from '../src/draw/types';
import type { Bar } from '../src/model/bar';
import { darkTheme } from '../src/theme';
import { makeCtx } from './helpers/fake-ctx';

beforeAll(() => {
  const g = globalThis as unknown as { window?: unknown };
  g.window ??= {};
});

const identity = {
  timeScale: { indexToX: (i: number) => i },
  priceScale: { priceToY: (p: number) => p, format: (p: number) => String(p) },
  dataLayer: { timeToIndexFloat: (t: number) => t },
  plotWidth: 800, plotHeight: 600, priceAxisWidth: 60, dpr: 1, theme: darkTheme,
} as never;

const rect = (extra: Partial<Drawing> = {}): Drawing => ({
  id: 'r', tool: 'rectangle', paneIndex: 0, zIndex: 0, style: {},
  points: [{ time: 100, price: 100 }, { time: 300, price: 200 }], ...extra,
});

describe('virtual handles', () => {
  it('rectangle exposes 8 handles: its anchors, the other corners, then the mid-edges', () => {
    const hs = RECTANGLE.handles!([{ x: 100, y: 100 }, { x: 300, y: 200 }], rect());
    expect(hs.map(h => h.at)).toEqual([
      { x: 100, y: 100 }, { x: 300, y: 200 }, { x: 100, y: 200 }, { x: 300, y: 100 },
      { x: 200, y: 100 }, { x: 300, y: 150 }, { x: 200, y: 200 }, { x: 100, y: 150 },
    ]);
  });

  it('the layer paints and hits every handle of a selected rectangle', () => {
    registerBuiltinDrawingTools();
    const layer = new DrawingLayer('top');
    layer.setDrawings([rect()]);
    layer.setSelected(['r']);
    const { ctx, rec } = makeCtx();
    layer.draw(ctx, identity);
    expect(rec.count('arc')).toBe(8);
    expect(layer.hitTest(300, 150, identity)?.externalId).toBe('draw:r#5');
    expect(layer.hitTest(100, 200, identity)?.externalId).toBe('draw:r#2');
  });

  it('right mid-edge changes only the right side', () => {
    const next = RECTANGLE.dragHandle!(5, { time: 350, price: 999 }, rect().points, rect());
    expect(next).toEqual([{ time: 100, price: 100 }, { time: 350, price: 200 }]);
  });

  it('corner keeps the opposite corner', () => {
    // Handle 2 is (first time, second price); its opposite is (second time, first price).
    const next = RECTANGLE.dragHandle!(2, { time: 50, price: 250 }, rect().points, rect());
    expect(next).toEqual([{ time: 50, price: 100 }, { time: 300, price: 250 }]);
  });

  it('a pinned rectangle keeps its anchor handles', () => {
    registerBuiltinDrawingTools();
    const layer = new DrawingLayer('top');
    layer.setDrawings([rect({ space: 'viewport', points: [], viewportPoints: [{ x: 0.1, y: 0.1 }, { x: 0.3, y: 0.3 }] } as Partial<Drawing>)]);
    layer.setSelected(['r']);
    const { ctx, rec } = makeCtx();
    layer.draw(ctx, identity);
    expect(rec.count('arc')).toBe(2);
  });

  it('tool without the hook keeps anchor handles', () => {
    registerBuiltinDrawingTools();
    const layer = new DrawingLayer('top');
    layer.setDrawings([{ ...rect(), tool: 'trend-line' }]);
    layer.setSelected(['r']);
    const { ctx, rec } = makeCtx();
    layer.draw(ctx, identity);
    expect(rec.count('arc')).toBe(2);
  });

  it('dragging a mid-edge through the controller moves one side as one undo step', () => {
    const chart = new Chart(fakeDocument().createElement('div') as unknown as HTMLElement, {
      document: fakeDocument(), raf: { schedule: (cb: (t: number) => void) => { cb(0); return 0; } }, pixelRatio: () => 1, shortcuts: false,
    });
    chart.applySize(800, 600);
    const bars: Bar[] = Array.from({ length: 100 }, (_, i) => ({ time: 1700000000 + i * 60, open: 100, high: 102, low: 98, close: 100 }));
    chart.addSeries('candlestick').setData(bars);
    const draw = new DrawingController(chart);
    const d = draw.add({ tool: 'rectangle', paneIndex: 0, style: {}, points: [{ time: bars[10]!.time, price: 99 }, { time: bars[40]!.time, price: 101 }] });
    chart.emit('drag', { id: `draw:${d.id}#5`, time: bars[60]!.time, price: 150, paneIndex: 0 });
    chart.emit('drag:end', {});
    expect(draw.get(d.id)?.points).toEqual([{ time: bars[10]!.time, price: 99 }, { time: bars[60]!.time, price: 101 }]);
    draw.undo();
    expect(draw.get(d.id)?.points[1]?.time).toBe(bars[40]!.time);
  });
});
