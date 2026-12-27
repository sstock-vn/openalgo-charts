/**
 * `DrawingControllerOptions.placement`: whether a press-drag-release commits
 * a shape's next anchor, and whether anchors land on bar times, placed or
 * dragged. Every default is the placement before the option existed.
 */
import { describe, expect, it, beforeAll } from 'vitest';
import { Chart } from '../src/core/chart';
import { fakeDocument } from './helpers/fake-dom';
import { DrawingController, DrawingLayer } from '../src/draw/index';
import type { DrawingControllerOptions } from '../src/draw/controller-types';
import type { Bar } from '../src/model/bar';

beforeAll(() => {
  const g = globalThis as unknown as { window?: unknown };
  g.window ??= {};
});

const STEP = 3600;
const T0 = 1700000000;
const bars: Bar[] = Array.from({ length: 100 }, (_, i) => ({ time: T0 + i * STEP, open: 100, high: 102, low: 98, close: 100 }));

function rig(opts: DrawingControllerOptions = {}): { chart: Chart; draw: DrawingController } {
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
  return { chart, draw: new DrawingController(chart, opts) };
}

const click = (chart: Chart, time: number, price: number, extra: Record<string, unknown> = {}): void =>
  chart.emit('click', { id: null, time, price, paneIndex: 0, point: { x: 0, y: 0 }, ...extra });

describe('placement.dragCommits', () => {
  it('dragCommits true = today: the release of a drag places the second anchor', () => {
    const { chart, draw } = rig();
    draw.setTool('trend-line');
    click(chart, bars[10]!.time, 100);
    click(chart, bars[20]!.time, 101, { viaDrag: true });
    expect(draw.drawings()).toHaveLength(1);
  });

  it('press-drag-release does not commit with dragCommits false, the next click does', () => {
    const { chart, draw } = rig({ placement: { dragCommits: false } });
    draw.setTool('trend-line');
    click(chart, bars[10]!.time, 100);
    click(chart, bars[20]!.time, 101, { viaDrag: true });
    expect(draw.drawings()).toHaveLength(0);
    click(chart, bars[30]!.time, 102);
    expect(draw.drawings()).toHaveLength(1);
    expect(draw.drawings()[0]!.points[1]!.time).toBe(bars[30]!.time);
  });

  it('click-move-click commits on the 2nd click', () => {
    const { chart, draw } = rig({ placement: { dragCommits: false } });
    draw.setTool('trend-line');
    click(chart, bars[10]!.time, 100);
    click(chart, bars[20]!.time, 101);
    expect(draw.drawings()).toHaveLength(1);
  });

  it('single-anchor tools are unaffected', () => {
    const { chart, draw } = rig({ placement: { dragCommits: false } });
    draw.setTool('horizontal-line');
    click(chart, bars[10]!.time, 100);
    expect(draw.drawings()).toHaveLength(1);
  });

  it('Esc mid-placement still cancels', () => {
    const { chart, draw } = rig({ placement: { dragCommits: false } });
    draw.setTool('trend-line');
    click(chart, bars[10]!.time, 100);
    draw.cancel();
    click(chart, bars[20]!.time, 101);
    expect(draw.drawings()).toHaveLength(0);
  });
});

describe('placement.snapTimeToBars', () => {
  it('anchor snaps to the nearest bar', () => {
    const { chart, draw } = rig({ placement: { snapTimeToBars: true } });
    draw.setTool('trend-line');
    click(chart, bars[10]!.time + STEP * 0.4, 100);
    click(chart, bars[20]!.time + STEP * 0.6, 101);
    expect(draw.drawings()[0]!.points.map((p) => p.time)).toEqual([bars[10]!.time, bars[21]!.time]);
  });

  it('future area snaps to a slot', () => {
    const { chart, draw } = rig({ placement: { snapTimeToBars: true } });
    draw.setTool('horizontal-ray');
    const last = bars[bars.length - 1]!.time;
    click(chart, last + STEP * 3.3, 100);
    expect(draw.drawings()[0]!.points[0]!.time).toBe(last + STEP * 3);
  });

  it('off keeps fractional time', () => {
    const { chart, draw } = rig();
    draw.setTool('horizontal-ray');
    click(chart, bars[10]!.time + STEP * 0.4, 100);
    expect(draw.drawings()[0]!.points[0]!.time).toBe(bars[10]!.time + STEP * 0.4);
  });

  it('a body drag lands the anchors on bar times', () => {
    const { chart, draw } = rig({ placement: { snapTimeToBars: true } });
    const d = draw.add({
      tool: 'trend-line',
      paneIndex: 0,
      style: {},
      points: [
        { time: bars[10]!.time, price: 100 },
        { time: bars[20]!.time, price: 101 },
      ],
    });
    chart.emit('drag', {
      id: `draw:${d.id}`,
      time: bars[12]!.time + STEP * 0.5 + 10,
      price: 100,
      paneIndex: 0,
      fromTime: bars[10]!.time,
      fromPrice: 100,
    });
    chart.emit('drag:end', {});
    const times = draw.get(d.id)!.points.map((p) => p.time);
    expect(times.every((t) => (t - T0) % STEP === 0)).toBe(true);
    expect(times[1]! - times[0]!).toBe(10 * STEP);
  });

  it('a handle drag lands on a bar time', () => {
    const { chart, draw } = rig({ placement: { snapTimeToBars: true } });
    const d = draw.add({
      tool: 'trend-line',
      paneIndex: 0,
      style: {},
      points: [
        { time: bars[10]!.time, price: 100 },
        { time: bars[20]!.time, price: 101 },
      ],
    });
    chart.emit('drag', { id: `draw:${d.id}#1`, time: bars[30]!.time + STEP * 0.3, price: 101, paneIndex: 0 });
    chart.emit('drag:end', {});
    expect(draw.get(d.id)!.points[1]!.time).toBe(bars[30]!.time);
  });
});

describe('press-drag placement previews while the pointer is held', () => {
  const move = (chart: Chart, time: number, price: number, pressed: boolean): void =>
    chart.emit('crosshair:move', { time, price, paneIndex: 0, point: { x: 0, y: 0 }, bar: null, pressed });
  const preview = (chart: Chart): { points: Array<{ time: number; price: number }> } | null => {
    const top = chart
      .panes()[0]!
      .primitives()
      .find((p) => p instanceof DrawingLayer && p.zOrder() === 'top') as unknown as {
      _preview: { points: Array<{ time: number; price: number }> } | null;
    };
    // No layer yet means nothing was ever previewed on the pane.
    return top === undefined ? null : top._preview;
  };

  it('a press-drag shows the preview following the pointer before release', () => {
    const { chart, draw } = rig();
    draw.setTool('trend-line');
    move(chart, bars[10]!.time, 100, false); // the pointer goes down here
    move(chart, bars[14]!.time, 101, true);
    expect(preview(chart)?.points).toEqual([
      { time: bars[10]!.time, price: 100 },
      { time: bars[14]!.time, price: 101 },
    ]);
    move(chart, bars[18]!.time, 102, true);
    expect(preview(chart)?.points[1]).toEqual({ time: bars[18]!.time, price: 102 });
    expect(draw.drawings()).toHaveLength(0);
  });

  it('drag release does not add a duplicate first anchor', () => {
    const { chart, draw } = rig({ placement: { snapTimeToBars: true } });
    draw.setTool('parallel-channel');
    move(chart, bars[10]!.time, 100, false);
    move(chart, bars[20]!.time, 101, true);
    // The release replays the gesture: the press point, then the release point.
    click(chart, bars[10]!.time + 30, 100);
    click(chart, bars[20]!.time, 101, { viaDrag: true });
    expect(draw.drawings()).toHaveLength(0); // a channel takes a third click
    expect(preview(chart)?.points.slice(0, 2)).toEqual([
      { time: bars[10]!.time, price: 100 },
      { time: bars[20]!.time, price: 101 },
    ]);
    const { draw: d2, chart: c2 } = rig();
    d2.setTool('trend-line');
    move(c2, bars[10]!.time, 100, false);
    move(c2, bars[20]!.time, 101, true);
    click(c2, bars[10]!.time, 100);
    click(c2, bars[20]!.time, 101, { viaDrag: true });
    expect(d2.drawings()).toHaveLength(1);
    expect(d2.drawings()[0]!.points.map((p) => p.time)).toEqual([bars[10]!.time, bars[20]!.time]);
  });

  it('press-release in place still starts click-move-click', () => {
    const { chart, draw } = rig();
    draw.setTool('trend-line');
    move(chart, bars[10]!.time, 100, false);
    move(chart, bars[10]!.time, 100, true); // a jitter under the click slop
    click(chart, bars[10]!.time, 100);
    expect(draw.drawings()).toHaveLength(0);
    move(chart, bars[20]!.time, 101, false);
    expect(preview(chart)?.points).toEqual([
      { time: bars[10]!.time, price: 100 },
      { time: bars[20]!.time, price: 101 },
    ]);
    click(chart, bars[20]!.time, 101);
    expect(draw.drawings()).toHaveLength(1);
    expect(draw.drawings()[0]!.points.map((p) => p.time)).toEqual([bars[10]!.time, bars[20]!.time]);
  });

  it('a single-anchor tool and dragCommits false are unchanged', () => {
    const { chart, draw } = rig();
    draw.setTool('horizontal-line');
    move(chart, bars[10]!.time, 100, false);
    move(chart, bars[14]!.time, 101, true);
    expect(preview(chart)).toBeNull();
    const off = rig({ placement: { dragCommits: false } });
    off.draw.setTool('trend-line');
    move(off.chart, bars[10]!.time, 100, false);
    move(off.chart, bars[14]!.time, 101, true);
    expect(preview(off.chart)).toBeNull();
  });
});
