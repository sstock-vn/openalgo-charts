/**
 * A line's label: centred on the segment and turned to its angle, kept upright,
 * above, on or below it by `text.valign`. `labelFrame` reports the same box so
 * an editor can lie over the painted text.
 */
import { describe, expect, it } from 'vitest';
import { lineLabelFrame } from '../src/draw/line-label';
import { ARROW, RAY, TREND_LINE } from '../src/draw/tools';
import { DrawingLayer, registerBuiltinDrawingTools } from '../src/draw/index';
import { RECTANGLE } from '../src/draw/tools';
import { makeCtx } from './helpers/fake-ctx';
import { darkTheme } from '../src/theme';
import type { Drawing } from '../src/draw/types';
import type { PrimitiveRenderContext } from '../src/primitives/primitive';

const line = (text: Drawing['text'], style: Drawing['style'] = {}): Drawing => ({
  id: 'l',
  tool: 'trend-line',
  paneIndex: 0,
  zIndex: 0,
  style,
  points: [
    { time: 100, price: 100 },
    { time: 300, price: 300 },
  ],
  ...(text ? { text } : {}),
});

/** Frames are measured without a canvas here: no probe, so width is the length estimate. */
const frame = (a: { x: number; y: number }, b: { x: number; y: number }, d: Drawing) => lineLabelFrame(a, b, d, 1, null);

describe('line label frame', () => {
  it('label centred on the segment and rotated to its angle', () => {
    const f = frame({ x: 0, y: 100 }, { x: 100, y: 0 }, line({ value: 'Hi', valign: 'middle' }));
    expect(f.x).toBeCloseTo(50);
    expect(f.y).toBeCloseTo(50);
    expect(f.angle).toBeCloseTo(-Math.PI / 4);
    expect(f.width).toBeGreaterThan(0);
  });

  it('stays upright on a segment drawn right to left', () => {
    const f = frame({ x: 100, y: 0 }, { x: 0, y: 100 }, line({ value: 'Hi', valign: 'middle' }));
    expect(f.angle).toBeCloseTo(-Math.PI / 4);
  });

  it('valign below offsets by the line width, above by the same on the other side', () => {
    const flat = (valign: 'top' | 'bottom', lineWidth: number) =>
      frame({ x: 0, y: 50 }, { x: 100, y: 50 }, line({ value: 'Hi', valign, fontSize: 10 }, { lineWidth }));
    const below = flat('bottom', 1);
    const thick = flat('bottom', 9);
    const above = flat('top', 1);
    expect(below.y).toBeGreaterThan(50 + below.height / 2);
    expect(thick.y - below.y).toBeCloseTo(4);
    expect(50 - above.y).toBeCloseTo(below.y - 50);
    expect(above.y).toBeLessThan(50);
  });

  it('defaults to above the line', () => {
    const f = frame({ x: 0, y: 50 }, { x: 100, y: 50 }, line({ value: 'Hi' }));
    expect(f.y).toBeLessThan(50);
  });

  it('align moves the box toward an end of the segment', () => {
    const left = frame({ x: 0, y: 50 }, { x: 200, y: 50 }, line({ value: 'Hi', align: 'left' }));
    const right = frame({ x: 0, y: 50 }, { x: 200, y: 50 }, line({ value: 'Hi', align: 'right' }));
    expect(left.x - left.width / 2).toBeCloseTo(0);
    expect(right.x + right.width / 2).toBeCloseTo(200);
  });
});

describe('line label paint', () => {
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

  const paint = (d: Drawing) => {
    registerBuiltinDrawingTools();
    const layer = new DrawingLayer();
    layer.setDrawings([d]);
    const { ctx, rec } = makeCtx();
    layer.draw(ctx, rc);
    return rec;
  };

  it('paints the text turned along the line', () => {
    const rec = paint(line({ value: 'Breakout' }));
    const text = rec.ops.filter((o) => o.type === 'fillText');
    expect(text.map((o) => o.text)).toEqual(['Breakout']);
    expect(rec.count('rotate')).toBe(1);
  });

  it('no text paints nothing (render parity)', () => {
    const plain = paint(line(undefined));
    const empty = paint(line({ value: '' }));
    expect(empty.ops).toEqual(plain.ops);
    expect(plain.count('fillText')).toBe(0);
  });

  it('hit test unchanged: the label is not part of the line', () => {
    const pts = [
      { x: 0, y: 50 },
      { x: 100, y: 50 },
    ] as [{ x: number; y: number }, { x: number; y: number }];
    const h = { pts, drawing: line({ value: 'Label' }), rc } as never;
    const bare = { pts, drawing: line(undefined), rc } as never;
    expect(TREND_LINE.distance(50, 30, h)).toBe(TREND_LINE.distance(50, 30, bare));
  });

  it('the line family and the arrow offer the label fields and report a frame', () => {
    for (const tool of [TREND_LINE, RAY, ARROW]) {
      expect(tool.settings?.fields.some((f) => f.path === 'text.value')).toBe(true);
      expect(tool.settings?.fields.some((f) => f.path === 'text.valign')).toBe(true);
      expect(tool.labelFrame).toBeTypeOf('function');
    }
    expect(RECTANGLE.labelFrame).toBeTypeOf('function');
    const f = RECTANGLE.labelFrame!(
      [
        { x: 0, y: 0 },
        { x: 200, y: 100 },
      ],
      { ...line({ value: 'Box' }), tool: 'rectangle' },
    );
    expect(f.angle).toBe(0);
    expect(f.x - f.width / 2).toBeCloseTo(6);
  });
});
