/**
 * Selection on the axes: a selected drawing marks each anchor's price and
 * time, with a band between them, when `selection.axisMarks` is on; a
 * horizontal line with `priceTag: 'axis'` and a vertical line with `showTime`
 * mark the axis whether selected or not.
 */
import { describe, expect, it } from 'vitest';
import { DrawingLayer, registerBuiltinDrawingTools } from '../src/draw/index';
import type { Drawing } from '../src/draw/types';
import type { PrimitiveRenderContext } from '../src/primitives/primitive';
import { darkTheme } from '../src/theme';
import { makeCtx } from './helpers/fake-ctx';

const rc = {
  plotWidth: 800,
  plotHeight: 500,
  priceAxisWidth: 64,
  dpr: 1,
  theme: darkTheme,
  timeScale: { indexToX: (i: number) => i },
  priceScale: { priceToY: (p: number) => p, format: (p: number) => p.toFixed(2) },
  dataLayer: { timeToIndexFloat: (t: number) => t },
} as unknown as PrimitiveRenderContext;

const drawing = (tool: string, points: Array<[number, number]>, extra: Partial<Drawing> = {}): Drawing => ({
  id: tool,
  tool,
  paneIndex: 0,
  zIndex: 0,
  style: {},
  points: points.map(([time, price]) => ({ time, price })),
  ...extra,
});

function layerWith(d: Drawing, selected: boolean, axisMarks = true): DrawingLayer {
  registerBuiltinDrawingTools();
  const layer = new DrawingLayer();
  layer.setDrawings([d]);
  layer.setSelectionStyle(axisMarks ? { axisMarks: true, markFill: '#2962ff', markInk: '#fff' } : {});
  if (selected) layer.setSelected([d.id]);
  return layer;
}

describe('drawing axis marks', () => {
  it('trend line gives 2 prices, 2 times and both bands', () => {
    const marks = layerWith(
      drawing('trend-line', [
        [100, 110],
        [300, 130],
      ]),
      true,
    ).axisMarks(rc)!;
    expect(marks.prices?.map((p) => p.price)).toEqual([110, 130]);
    expect(marks.times?.map((t) => t.time)).toEqual([100, 300]);
    expect(marks.priceBand).toMatchObject({ from: 110, to: 130 });
    expect(marks.timeBand).toMatchObject({ from: 100, to: 300 });
    expect(marks.prices?.[0]).toMatchObject({ fill: '#2962ff', ink: '#fff' });
    expect(marks.priceBand?.fill).not.toBe('#2962ff');
  });

  it('a selected position tags its target, entry and stop in their zone colours', () => {
    const long = drawing(
      'long-position',
      [
        [100, 120],
        [300, 130],
        [300, 115],
      ],
      { style: { color: '#787b86' } },
    );
    const marks = layerWith(long, true).axisMarks(rc)!;
    expect(marks.prices?.map((p) => [p.price, p.fill])).toEqual([
      [130, darkTheme.upColor],
      [120, '#787b86'],
      [115, darkTheme.downColor],
    ]);
    for (const p of marks.prices ?? []) expect(p.ink).not.toBe('#fff');
    // The host's own zone colours win, and a short's target sits below.
    const short = drawing(
      'short-position',
      [
        [100, 120],
        [300, 110],
        [300, 125],
      ],
      { props: { profitColor: '#00ff00', lossColor: '#ff0000' } },
    );
    const fills = layerWith(short, true)
      .axisMarks(rc)!
      .prices?.map((p) => [p.price, p.fill]);
    expect(fills).toEqual([
      [110, '#00ff00'],
      [120, '#2962ff'],
      [125, '#ff0000'],
    ]);
  });

  it('horizontal line 1 price, no time', () => {
    const marks = layerWith(drawing('horizontal-line', [[100, 120]]), true).axisMarks(rc)!;
    expect(marks.prices?.map((p) => p.price)).toEqual([120]);
    expect(marks.times ?? []).toEqual([]);
    expect(marks.priceBand).toBeUndefined();
  });

  it('vertical line 1 time, no price', () => {
    const marks = layerWith(drawing('vertical-line', [[150, 120]]), true).axisMarks(rc)!;
    expect(marks.prices ?? []).toEqual([]);
    expect(marks.times?.map((t) => t.time)).toEqual([150]);
  });

  it('viewport drawing none', () => {
    const d = drawing('rectangle', [], {
      space: 'viewport',
      viewportPoints: [
        { x: 0.1, y: 0.1 },
        { x: 0.3, y: 0.3 },
      ],
    } as Partial<Drawing>);
    expect(layerWith(d, true).axisMarks(rc)).toBeNull();
  });

  it('off by default, and nothing for an unselected drawing', () => {
    expect(
      layerWith(
        drawing('trend-line', [
          [100, 110],
          [300, 130],
        ]),
        true,
        false,
      ).axisMarks(rc),
    ).toBeNull();
    expect(
      layerWith(
        drawing('trend-line', [
          [100, 110],
          [300, 130],
        ]),
        false,
      ).axisMarks(rc),
    ).toBeNull();
  });

  it('priceTag axis marks without selection, and moves the label off the pane', () => {
    const d = drawing('horizontal-line', [[100, 120]], { style: { priceTag: 'axis', color: '#f00' } });
    const marks = layerWith(d, false, false).axisMarks(rc)!;
    expect(marks.prices).toEqual([{ price: 120, fill: '#f00', ink: expect.any(String) }]);
    const { ctx, rec } = makeCtx();
    layerWith(d, false, false).draw(ctx, rc);
    expect(rec.count('fillText')).toBe(0);
  });

  it('priceTag none paints no label and no mark', () => {
    const d = drawing('horizontal-ray', [[100, 120]], { style: { priceTag: 'none' } });
    expect(layerWith(d, false, false).axisMarks(rc)).toBeNull();
    const { ctx, rec } = makeCtx();
    layerWith(d, false, false).draw(ctx, rc);
    expect(rec.count('fillText')).toBe(0);
  });

  it('showTime marks the date', () => {
    const d = drawing('vertical-line', [[150, 120]], { style: { showTime: true } });
    const marks = layerWith(d, false, false).axisMarks(rc)!;
    expect(marks.times?.map((t) => t.time)).toEqual([150]);
  });
});
