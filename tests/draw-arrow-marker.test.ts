/**
 * The arrow marker in one click: the click is the
 * tail and the head lands a fixed screen offset up and to the right, both
 * anchors still draggable.
 */
import { describe, expect, it, beforeAll } from 'vitest';
import { Chart } from '../src/core/chart';
import { fakeDocument } from './helpers/fake-dom';
import { DrawingController, getDrawingTool } from '../src/draw/index';
import type { DrawingPoint, ExpandContext, ScreenPoint } from '../src/draw/types';
import type { Bar } from '../src/model/bar';

beforeAll(() => {
  const g = globalThis as unknown as { window?: unknown };
  g.window ??= {};
});

const STEP = 3600;
const T0 = 1700000000;
const bars: Bar[] = Array.from({ length: 100 }, (_, i) => ({ time: T0 + i * STEP, open: 100, high: 102, low: 98, close: 100 }));

function rig(): { chart: Chart; draw: DrawingController } {
  const chart = new Chart(fakeDocument().createElement('div') as unknown as HTMLElement, {
    document: fakeDocument(),
    raf: {
      schedule: (cb: (t: number) => void) => {
        cb(0);
        return 0;
      },
    },
    pixelRatio: () => 1,
    shortcuts: false,
  });
  chart.applySize(800, 600);
  chart.addSeries('candlestick').setData(bars);
  return { chart, draw: new DrawingController(chart) };
}

describe('arrow marker', () => {
  it('arrow marker completes on one click', () => {
    const { chart, draw } = rig();
    draw.setTool('arrow-marker');
    chart.emit('click', { id: null, time: bars[40]!.time, price: 100, paneIndex: 0, point: { x: 0, y: 0 } });
    expect(draw.drawings()).toHaveLength(1);
    const [tail, head] = draw.drawings()[0]!.points;
    expect(tail).toEqual({ time: bars[40]!.time, price: 100 });
    expect(head!.time).toBeGreaterThan(tail!.time);
    expect(head!.price).toBeGreaterThan(tail!.price);
  });

  it('sizes the tail on screen when it can, in bars when it cannot', () => {
    const tool = getDrawingTool('arrow-marker');
    const at: DrawingPoint = { time: 1000, price: 500 };
    const px: ExpandContext = {
      barSeconds: 60,
      visibleBars: 100,
      toPixel: (p: DrawingPoint): ScreenPoint => ({ x: p.time, y: 1000 - p.price }),
      fromPixel: (s: ScreenPoint): DrawingPoint => ({ time: s.x, price: 1000 - s.y }),
    };
    expect(tool.expand!([at], px)).toEqual([at, { time: 1060, price: 560 }]);
    const [, head] = tool.expand!([at], { barSeconds: 60, visibleBars: 100 });
    expect(head!.time).toBeGreaterThan(1000);
    expect(head!.price).toBeGreaterThan(500);
  });

  it('its tail can still be dragged', () => {
    const { chart, draw } = rig();
    draw.setTool('arrow-marker');
    chart.emit('click', { id: null, time: bars[40]!.time, price: 100, paneIndex: 0, point: { x: 0, y: 0 } });
    const d = draw.drawings()[0]!;
    const head = d.points[1];
    draw.select(d.id);
    chart.emit('drag', { id: `draw:${d.id}#0`, time: bars[30]!.time, price: 95, paneIndex: 0 });
    chart.emit('drag:end', {});
    const moved = draw.get(d.id)!.points;
    expect(moved[0]).toEqual({ time: bars[30]!.time, price: 95 });
    expect(moved[1]).toEqual(head);
  });
});
