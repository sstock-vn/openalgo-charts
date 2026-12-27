/**
 * The parallel channel's third anchor: the parallel line goes through the
 * point clicked (or dragged to), whatever its x on a sloped base. The stored
 * meaning (an offset measured at the base's midpoint) is unchanged.
 */
import { describe, expect, it, beforeAll } from 'vitest';
import { Chart } from '../src/core/chart';
import { fakeDocument } from './helpers/fake-dom';
import { DrawingController } from '../src/draw/index';
import { PARALLEL_CHANNEL } from '../src/draw/tools';
import type { DrawingPoint } from '../src/draw/types';
import type { Bar } from '../src/model/bar';

beforeAll(() => {
  const g = globalThis as unknown as { window?: unknown };
  g.window ??= {};
});

const bars: Bar[] = Array.from({ length: 120 }, (_, i) => ({ time: 1700000000 + i * 60, open: 100, high: 110, low: 90, close: 100 }));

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
const at = (chart: Chart, x: number, y: number): DrawingPoint => ({
  time: chart.coordinateToTime(x),
  price: chart.coordinateToPrice(y, 0) as number,
});
const px = (chart: Chart, p: DrawingPoint) => ({ x: chart.timeToCoordinate(p.time), y: chart.priceToCoordinate(p.price, 0) as number });
const click = (chart: Chart, p: DrawingPoint): void =>
  chart.emit('click', { id: null, time: p.time, price: p.price, paneIndex: 0, point: { x: 0, y: 0 } });

/** The y of the parallel line at screen x, as the tool paints it from the stored anchors. */
function parallelY(chart: Chart, points: DrawingPoint[], x: number): number {
  const [a, b, t] = points.map((p) => px(chart, p)) as [{ x: number; y: number }, { x: number; y: number }, { x: number; y: number }];
  const dy = t.y - (a.y + (b.y - a.y) * 0.5);
  return a.y + dy + (b.y - a.y) * ((x - a.x) / (b.x - a.x));
}

describe('parallel channel third anchor', () => {
  it('3rd click on a sloped base puts the parallel through the cursor', () => {
    const { chart, draw } = rig();
    draw.setTool('parallel-channel');
    click(chart, at(chart, 100, 400));
    click(chart, at(chart, 500, 200));
    click(chart, at(chart, 150, 300));
    const d = draw.drawings()[0]!;
    expect(parallelY(chart, d.points, 150)).toBeCloseTo(300, 0);
  });

  it('flat base unchanged', () => {
    const { chart, draw } = rig();
    draw.setTool('parallel-channel');
    click(chart, at(chart, 100, 300));
    click(chart, at(chart, 500, 300));
    click(chart, at(chart, 150, 250));
    expect(px(chart, draw.drawings()[0]!.points[2]!).y).toBeCloseTo(250, 0);
  });

  it('dragging the 3rd handle keeps the parallel under the pointer', () => {
    const { chart, draw } = rig();
    const d = draw.add({
      tool: 'parallel-channel',
      paneIndex: 0,
      style: {},
      points: [at(chart, 100, 400), at(chart, 500, 200), at(chart, 300, 250)],
    });
    const to = at(chart, 450, 150);
    chart.emit('drag', { id: `draw:${d.id}#2`, ...to, paneIndex: 0 });
    chart.emit('drag:end', {});
    expect(parallelY(chart, draw.get(d.id)!.points, 450)).toBeCloseTo(150, 0);
  });

  it('the hook keeps the stored meaning: the anchor sits on the base midpoint column', () => {
    const landed = PARALLEL_CHANNEL.landAnchor!(2, { x: 150, y: 300 }, [
      { x: 100, y: 400 },
      { x: 500, y: 200 },
    ]);
    expect(landed.x).toBe(300);
    expect(landed.y).toBeCloseTo(300 - 375 + 300);
    expect(PARALLEL_CHANNEL.landAnchor!(1, { x: 10, y: 20 }, [{ x: 100, y: 400 }])).toEqual({ x: 10, y: 20 });
  });
});
