/**
 * `createPositionTool`: a position box dropped with one click, sized the
 * host's way: reward to risk, stop distance in px or in ticks, width.
 */
import { describe, expect, it } from 'vitest';
import { createPositionTool, LONG_POSITION } from '../src/draw/index';
import type { DrawingPoint, ExpandContext, ScreenPoint } from '../src/draw/types';

/** A pane where 1 px is 1 price unit up the screen and 1 second along it. */
const ctx = (tickSize?: number): ExpandContext => ({
  barSeconds: 60,
  visibleBars: 100,
  toPixel: (p: DrawingPoint): ScreenPoint => ({ x: p.time, y: 1000 - p.price }),
  fromPixel: (at: ScreenPoint): DrawingPoint => ({ time: at.x, price: 1000 - at.y }),
  ...(tickSize === undefined ? {} : { tickSize }),
});
const entry: [DrawingPoint] = [{ time: 100, price: 500 }];

describe('createPositionTool', () => {
  it('defaults = today', () => {
    const made = createPositionTool('long-position', 'Long Position', true);
    expect(made.expand!(entry, ctx())).toEqual(LONG_POSITION.expand!(entry, ctx()));
    expect(made.expand!(entry, ctx())).toEqual([
      { time: 100, price: 500 },
      { time: 250, price: 628 },
      { time: 250, price: 436 },
    ]);
  });

  it('ratio 1 gives equal distances', () => {
    const [e, t, s] = createPositionTool('long-position', 'Long', true, { ratio: 1 }).expand!(entry, ctx()) as DrawingPoint[];
    expect(t!.price - e!.price).toBeCloseTo(e!.price - s!.price);
  });

  it('ticks sizes by tickSize', () => {
    const tool = createPositionTool('short-position', 'Short', false, { ratio: 1, ticks: 700, widthPx: 80 });
    const [e, t, s] = tool.expand!(entry, ctx(0.01)) as DrawingPoint[];
    expect(e!.price - t!.price).toBeCloseTo(7);
    expect(s!.price - e!.price).toBeCloseTo(7);
    expect(t!.time).toBe(180);
    // A pane with no price step falls back to px.
    const [, t2] = tool.expand!(entry, ctx()) as DrawingPoint[];
    expect(e!.price - t2!.price).toBeCloseTo(64);
  });
});
