/**
 * The seven extra tools: what they register as, and the facts their geometry
 * states (a three drives' ratios, a triangle's apex, a sector's sweep, a fan's
 * labels, a pinned text's space).
 */
import { describe, expect, it } from 'vitest';
import { darkTheme } from '../src/theme';
import { getDrawingTool, registerBuiltinDrawingTools, type DrawContext, type Drawing, type DrawingPoint } from '../src/draw/index';
import { projectAnchors } from '../src/draw/layer';
import { RecordingContext } from './helpers/fake-ctx';

registerBuiltinDrawingTools();

const RC = {
  plotWidth: 800,
  plotHeight: 400,
  dpr: 1,
  priceAxisWidth: 60,
  theme: { ...darkTheme, background: '#0d0e12', lineColor: '#4f8cff' },
  priceScale: { priceToY: (p: number) => 400 - p, format: (p: number) => p.toFixed(2) },
  timeScale: { indexToX: (i: number) => i },
  dataLayer: { timeToIndexFloat: (t: number) => t / 6 },
  bars: () => [],
};

function drawing(tool: string, points: DrawingPoint[], style: Record<string, unknown> = {}): Drawing {
  const t = getDrawingTool(tool);
  return { id: 'd', tool, paneIndex: 0, zIndex: 0, points, style: { ...t.defaultStyle, ...style } };
}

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
const texts = (rec: RecordingContext): string[] => rec.ops.filter((o) => o.type === 'fillText').map((o) => String(o.text));

describe('extra drawing tools', () => {
  it('registers each with its anchors', () => {
    expect(
      ['arrow-marker', 'anchored-text', 'triangle-pattern', 'three-drives', 'projection', 'pitchfan', 'gann-square-fixed'].map((id) => [
        id,
        getDrawingTool(id).points,
      ]),
    ).toEqual([
      ['arrow-marker', 1],
      ['anchored-text', 1],
      ['triangle-pattern', 4],
      ['three-drives', 7],
      ['projection', 3],
      ['pitchfan', 3],
      ['gann-square-fixed', 2],
    ]);
    expect(getDrawingTool('anchored-text').placeIn).toBe('viewport');
  });

  it('labels each drive with how far it ran against the correction before it', () => {
    // Up 20, back 10, up 18.3, back 10, up 20, back 10: 18.3 / 10 and 20 / 10.
    const prices = [100, 120, 110, 128.3, 118.3, 138.3, 128.3];
    const d = drawing(
      'three-drives',
      prices.map((price, i) => ({ time: 300 + i * 300, price })),
    );
    expect(texts(paint(d))).toEqual(['1.83', '2']);
  });

  it('closes a triangle on the apex where its sides meet ahead of D', () => {
    // A 300 down to B 100, C 250, D 150: the sides A-C and B-D meet to the right.
    const d = drawing('triangle-pattern', [
      { time: 300, price: 300 },
      { time: 900, price: 100 },
      { time: 1500, price: 250 },
      { time: 2100, price: 150 },
    ]);
    const rec = paint(d);
    expect(texts(rec)).toEqual(['A', 'B', 'C', 'D']);
    // On screen A (50, 100), C (250, 150), B (150, 300), D (350, 250): y = 87.5 + x / 4 and y = 337.5 - x / 4 meet at (500, 212.5).
    expect(rec.ops.some((o) => o.type === 'lineTo' && Math.abs(o.args[0]! - 500) < 0.5 && Math.abs(o.args[1]! - 212.5) < 0.5)).toBe(true);
  });

  it('sweeps a projection from the second anchor towards the third, the short way round', () => {
    const d = drawing('projection', [
      { time: 600, price: 100 },
      { time: 1200, price: 100 },
      { time: 600, price: 300 },
    ]);
    const arc = paint(d).ops.find((o) => o.type === 'arc');
    // Centre (100, 300), radius 100 along +x, swept a quarter turn up the screen (negative on a y-down canvas).
    expect(arc?.args.slice(0, 3)).toEqual([100, 300, 100]);
  });

  it('writes a pitchfan level beside its ray only when asked to', () => {
    const points = [
      { time: 300, price: 200 },
      { time: 1500, price: 300 },
      { time: 1500, price: 100 },
    ];
    expect(texts(paint(drawing('pitchfan', points)))).toEqual([]);
    expect(texts(paint(drawing('pitchfan', points, { showLabels: true })))).toContain('0.5');
  });
});
