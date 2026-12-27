/**
 * The shape being placed: its opacity, a ring on its first anchor, and its
 * axis marks while the selection look shows them.
 */
import { describe, expect, it } from 'vitest';
import { DrawingLayer, registerBuiltinDrawingTools } from '../src/draw/index';
import type { Drawing } from '../src/draw/types';
import type { DrawingPlacementStyle } from '../src/draw/controller-types';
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

const preview: Drawing = {
  id: '__preview',
  tool: 'trend-line',
  paneIndex: 0,
  zIndex: 0,
  style: {},
  points: [
    { time: 100, price: 100 },
    { time: 300, price: 200 },
  ],
};

function layer(placing: DrawingPlacementStyle, axisMarks = false): DrawingLayer {
  registerBuiltinDrawingTools();
  const l = new DrawingLayer('top');
  l.setPlacementStyle(placing);
  l.setSelectionStyle({ axisMarks });
  l.setPreview(preview);
  return l;
}

/** The alpha in force when the preview's stroke ran, read off the recorder's save stack. */
function strokeAlpha(l: DrawingLayer): number[] {
  const { ctx, rec } = makeCtx();
  const alphas: number[] = [];
  const stroke = rec.stroke.bind(rec);
  (rec as unknown as { stroke(): void }).stroke = () => {
    alphas.push((ctx as unknown as { globalAlpha?: number }).globalAlpha ?? 1);
    stroke();
  };
  l.draw(ctx, rc);
  return alphas;
}

describe('placement preview', () => {
  it('previewOpacity 1 paints at full alpha, and the default stays 0.7', () => {
    expect(strokeAlpha(layer({ previewOpacity: 1 }))[0]).toBe(1);
    expect(strokeAlpha(layer({}))[0]).toBe(0.7);
  });

  it('anchor ring on the first anchor', () => {
    const { ctx, rec } = makeCtx();
    layer({ anchorRing: true }).draw(ctx, rc);
    expect(rec.ops.some((o) => o.type === 'arc' && o.args[0] === 100 && o.args[1] === 100)).toBe(true);
    const plain = makeCtx();
    layer({}).draw(plain.ctx, rc);
    expect(plain.rec.count('arc')).toBe(0);
  });

  it('preview gives axis marks', () => {
    expect(
      layer({}, true)
        .axisMarks(rc)
        ?.prices?.map((p) => p.price),
    ).toEqual([100, 200]);
    expect(layer({}, false).axisMarks(rc)).toBeNull();
  });
});
