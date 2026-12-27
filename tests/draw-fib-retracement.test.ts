/**
 * The fib retracement's options: levels from either end,
 * ratio or percent labels, the price after, in parentheses or not at all,
 * labels left of the ladder, and a styled trend leg. The defaults paint as
 * before.
 */
import { describe, expect, it } from 'vitest';
import { darkTheme } from '../src/theme';
import { getDrawingTool, registerBuiltinDrawingTools, type DrawContext, type Drawing } from '../src/draw/index';
import { projectAnchors } from '../src/draw/layer';
import { RecordingContext } from './helpers/fake-ctx';

registerBuiltinDrawingTools();

const RC = {
  plotWidth: 800,
  plotHeight: 400,
  dpr: 1,
  priceAxisWidth: 60,
  theme: darkTheme,
  priceScale: { priceToY: (p: number) => 400 - p, yToPrice: (y: number) => 400 - y, format: (p: number) => p.toFixed(2) },
  timeScale: { indexToX: (i: number) => i },
  dataLayer: { timeToIndexFloat: (t: number) => t },
  bars: () => [],
};

const fib = (style: Drawing['style'] = {}): Drawing => ({
  id: 'f',
  tool: 'fib-retracement',
  paneIndex: 0,
  zIndex: 0,
  style: { ...getDrawingTool('fib-retracement').defaultStyle, levels: [{ ratio: 0 }, { ratio: 0.236 }, { ratio: 1 }], ...style },
  points: [
    { time: 200, price: 100 },
    { time: 400, price: 200 },
  ],
});

function paint(d: Drawing): RecordingContext {
  const rec = new RecordingContext();
  getDrawingTool(d.tool).draw({
    ctx: rec as unknown as CanvasRenderingContext2D,
    rc: RC as never,
    pts: projectAnchors(RC as never, d),
    drawing: d,
    style: { color: '#4f8cff', lineWidth: 1.5, ...d.style },
    selected: false,
    formatPrice: (p: number) => p.toFixed(2),
  } as DrawContext);
  return rec;
}
const texts = (rec: RecordingContext) => rec.ops.filter((o) => o.type === 'fillText');

describe('fib retracement options', () => {
  it('defaults paint as today', () => {
    const labels = texts(paint(fib()));
    expect(labels.map((o) => o.text)).toEqual(['0.0%  100.00', '23.6%  123.60', '100.0%  200.00']);
    expect(labels[0]!.args[0]).toBeGreaterThan(200);
  });

  it('levelsFrom end puts 0 at the second anchor', () => {
    const labels = texts(paint(fib({ levelsFrom: 'end' })));
    expect(labels.map((o) => o.text)).toEqual(['0.0%  200.00', '23.6%  176.40', '100.0%  100.00']);
  });

  it('ratio + parens reads 0.236 (27.75)', () => {
    const labels = texts(paint(fib({ levelLabel: 'ratio', levelPrice: 'parens' })));
    expect(labels[1]!.text).toBe('0.236 (123.60)');
    expect(texts(paint(fib({ levelPrice: 'none' })))[1]!.text).toBe('23.6%');
  });

  it('left labels end before x0', () => {
    const rec = paint(fib({ levelLabelSide: 'left' }));
    for (const o of texts(rec)) expect(o.args[0]).toBeLessThan(200);
  });

  it('leg dashed grey when set', () => {
    const rec = paint(fib({ legStyle: 'dashed', legColor: '#808080' }));
    // The leg is the first stroke, from the first anchor to the second.
    const firstStroke = rec.ops.findIndex((o) => o.type === 'stroke');
    const before = rec.ops.slice(0, firstStroke);
    expect(before.some((o) => o.type === 'setLineDash' && o.args.length > 0)).toBe(true);
    expect(rec.ops[firstStroke]!.strokeStyle).toBe('#808080');
    const legDash = paint(fib());
    expect(
      legDash.ops
        .slice(
          0,
          legDash.ops.findIndex((o) => o.type === 'stroke'),
        )
        .some((o) => o.type === 'setLineDash' && o.args.length > 0),
    ).toBe(false);
  });

  it('alert value follows levelsFrom', () => {
    const tool = getDrawingTool('fib-retracement');
    const d = fib({ levelsFrom: 'end' });
    const value = tool.alertValue!({ drawing: d, pts: projectAnchors(RC as never, d), time: 300, x: 300, fromY: (y) => 400 - y }, 'ratio:0.236');
    expect(value).toEqual({ price: 176.4 });
  });
});
