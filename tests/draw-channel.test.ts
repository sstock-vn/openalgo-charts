/**
 * The parallel channel's midline: a line halfway between the two channel
 * lines, off by default, dashed by default when on.
 */
import { describe, expect, it } from 'vitest';
import { darkTheme } from '../src/theme';
import { drawingSettingsSchema, getDrawingTool, registerBuiltinDrawingTools, type DrawContext, type Drawing } from '../src/draw/index';
import { projectAnchors } from '../src/draw/layer';
import { RecordingContext } from './helpers/fake-ctx';

registerBuiltinDrawingTools();

const RC = {
  plotWidth: 800,
  plotHeight: 400,
  dpr: 1,
  priceAxisWidth: 60,
  theme: darkTheme,
  priceScale: { priceToY: (p: number) => 400 - p, format: (p: number) => p.toFixed(2) },
  timeScale: { indexToX: (i: number) => i },
  dataLayer: { timeToIndexFloat: (t: number) => t },
  bars: () => [],
};

function paint(style: Drawing['style']): RecordingContext {
  const d: Drawing = {
    id: 'c',
    tool: 'parallel-channel',
    paneIndex: 0,
    zIndex: 0,
    style,
    points: [
      { time: 100, price: 100 },
      { time: 300, price: 100 },
      { time: 200, price: 200 },
    ],
  };
  const rec = new RecordingContext();
  getDrawingTool(d.tool).draw({
    ctx: rec as unknown as CanvasRenderingContext2D,
    rc: RC as never,
    pts: projectAnchors(RC as never, d),
    drawing: d,
    style: { color: '#4f8cff', lineWidth: 1.5, ...style },
    selected: false,
    formatPrice: (p: number) => p.toFixed(2),
  } as DrawContext);
  return rec;
}
/** The y of every horizontal segment stroked from x 100 to 300. */
const segmentsAt = (rec: RecordingContext): number[] => {
  const out: number[] = [];
  rec.ops.forEach((op, i) => {
    const next = rec.ops[i + 1];
    if (op.type === 'moveTo' && op.args[0] === 100 && next?.type === 'lineTo' && next.args[0] === 300 && next.args[1] === op.args[1])
      out.push(op.args[1]!);
  });
  return out;
};

describe('parallel channel midline', () => {
  it('midline drawn halfway between the lines when on', () => {
    const rec = paint({ midline: true });
    // The base at y 300, the second line at y 200, the midline at y 250.
    expect(segmentsAt(rec)).toContain(250);
    const dashes = rec.ops.filter((o) => o.type === 'setLineDash').map((o) => o.args.length);
    expect(dashes.some((n) => n > 0)).toBe(true);
  });

  it('off by default', () => {
    expect(segmentsAt(paint({}))).not.toContain(250);
  });

  it('is a setting of the channel', () => {
    const paths = drawingSettingsSchema('parallel-channel').fields.map((f) => f.path);
    expect(paths).toEqual(expect.arrayContaining(['style.midline', 'style.midlineStyle', 'style.midlineWidth']));
  });
});
