/**
 * The selection look's handles: size, fill, outline and a halo behind the
 * handle under the pointer. Without a look they paint as they always did.
 */
import { describe, expect, it } from 'vitest';
import { DrawingLayer, registerBuiltinDrawingTools } from '../src/draw/index';
import type { Drawing, DrawingSelectionStyle } from '../src/draw/types';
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

const line: Drawing = {
  id: 'l',
  tool: 'trend-line',
  paneIndex: 0,
  zIndex: 0,
  style: {},
  points: [
    { time: 100, price: 100 },
    { time: 300, price: 300 },
  ],
};

function paint(look: DrawingSelectionStyle | null, hoverId?: string) {
  registerBuiltinDrawingTools();
  const layer = new DrawingLayer();
  layer.setDrawings([line]);
  if (look !== null) layer.setSelectionStyle(look);
  layer.setSelected(['l']);
  const { ctx, rec } = makeCtx();
  layer.draw(ctx, { ...rc, hoverId } as PrimitiveRenderContext);
  return rec;
}

describe('handle look', () => {
  it('default handle paint unchanged by an empty look', () => {
    expect(paint({}).ops).toEqual(paint(null).ops);
    const arcs = paint(null).ops.filter((o) => o.type === 'arc');
    expect(arcs.map((o) => o.args[2])).toEqual([5, 5]);
  });

  it('radius, fill and outline come from the look', () => {
    const rec = paint({ handleRadius: 7, handleFill: 'hf', handleStroke: 'hs' });
    expect(rec.ops.filter((o) => o.type === 'arc').map((o) => o.args[2])).toEqual([7, 7]);
    expect(rec.ops.some((o) => o.type === 'fill' && o.fillStyle === 'hf')).toBe(true);
    expect(rec.ops.some((o) => o.type === 'stroke' && o.strokeStyle === 'hs')).toBe(true);
  });

  it('hovered handle draws a halo when set', () => {
    const rec = paint({ hoverHalo: 'halo' }, 'draw:l#1');
    const halos = rec.ops.filter((o) => o.type === 'fill' && o.fillStyle === 'halo');
    expect(halos).toHaveLength(1);
    expect(paint({ hoverHalo: 'halo' }, 'draw:l').ops.some((o) => o.fillStyle === 'halo')).toBe(false);
    expect(paint({}, 'draw:l#1').ops.some((o) => o.fillStyle === 'halo')).toBe(false);
  });
});
