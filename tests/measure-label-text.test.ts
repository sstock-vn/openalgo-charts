import { expect, it } from 'vitest';
import { MEASURE, createMeasureTool, type MeasureFacts } from '../src/draw/measure-tools';
import { makeCtx } from './helpers/fake-ctx';
import { darkTheme } from '../src/theme';
import type { DrawContext, DrawingTool } from '../src/draw/types';

const DAY = 86_400;
const bars = Array.from({ length: 20 }, (_, i) => ({ time: i * DAY, volume: 100 }));
function texts(tool: DrawingTool): string[] {
  const { ctx, rec } = makeCtx();
  tool.draw({
    ctx,
    selected: false,
    pts: [
      { x: 10, y: 50 },
      { x: 100, y: 150 },
    ],
    drawing: {
      id: 'm',
      tool: 'measure',
      points: [
        { time: 2 * DAY, price: 10 },
        { time: 12 * DAY, price: 11 },
      ],
      style: {},
      paneIndex: 0,
      zIndex: 0,
    },
    style: { color: '#4f8cff', lineWidth: 1.5 },
    formatPrice: (p: number) => p.toFixed(2),
    rc: { dpr: 1, theme: darkTheme, bars: () => bars, dataLayer: { timeToIndexFloat: (t: number) => t / DAY } },
  } as unknown as DrawContext);
  return rec.ops.filter((o) => o.type === 'fillText').map((o) => o.text as string);
}

it('keeps the English label without host labels', () => {
  expect(texts(MEASURE)).toEqual(['+1.00 (+10.00%)', '10 bars, 10d 0h', 'Vol 1.10K']);
  expect(texts(createMeasureTool())).toEqual(texts(MEASURE));
});

it('routes the facts through the host labels', () => {
  const seen: MeasureFacts[] = [];
  const tool = createMeasureTool({
    labels: (facts, format) => {
      seen.push(facts);
      return [`${format(facts.change)} ${facts.bars} thanh`];
    },
  });
  expect(texts(tool)).toEqual(['1.00 10 thanh']);
  expect(seen[0]).toMatchObject({ change: 1, bars: 10, seconds: 10 * DAY, volume: 1100 });
  expect(seen[0]!.percent).toBeCloseTo(10);
});
