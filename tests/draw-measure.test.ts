/**
 * The temporary measure: Shift+click on empty chart space starts a ruler
 * whose far end follows the pointer, and the next click or Escape takes it
 * away. It is a preview, never a drawing: nothing saved, nothing to undo,
 * nothing a drawing link could carry to another chart.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Chart } from '../src/core/chart';
import { DrawingController, DrawingLayer, createDrawingLinkGroup, getDrawingTool } from '../src/draw/index';
import { RecordingContext } from './helpers/fake-ctx';
import { fakeDocument, pointer, type FakeElement } from './helpers/fake-dom';
import type { DrawContext, Drawing } from '../src/draw/types';

const cleanups: (() => void)[] = [];
afterEach(() => {
  cleanups
    .splice(0)
    .reverse()
    .forEach((fn) => fn());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** A seeded walk: wide enough bars that every anchor has room around it. */
const BARS = (() => {
  let price = 2400;
  let seed = 11;
  const next = (): number => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: 100 }, (_, i) => {
    const open = price;
    const close = open + (next() - 0.5) * 30;
    price = close;
    return { time: 1700000000 + i * 300, open, high: Math.max(open, close) + next() * 10, low: Math.min(open, close) - next() * 10, close };
  });
})();

function mount(options: ConstructorParameters<typeof DrawingController>[1] = {}) {
  vi.stubGlobal('window', {});
  const doc = fakeDocument();
  const el = doc.createElement('div') as unknown as FakeElement;
  const chart = new Chart(el as unknown as HTMLElement, { document: doc, raf: { schedule: () => 0 }, shortcuts: false, timeNavigator: false });
  chart.applySize(800, 600);
  chart.addSeries('candlestick').setData(BARS);
  chart.setVisibleLogicalRange({ from: 0, to: 100 });
  const draw = new DrawingController(chart, options);
  cleanups.push(
    () => draw.destroy(),
    () => chart.destroy(),
  );
  const events: { name: string; payload: unknown }[] = [];
  for (const name of ['draw:measure', 'draw:add', 'drawing:change', 'drawing:select']) {
    chart.on(name, (payload) => events.push({ name, payload }));
  }
  const keys = (shift: boolean) => ({ shiftKey: shift });
  const move = (x: number, y: number, shift = false) => el.dispatch('pointermove', pointer('move', x, y, { buttons: 0, ...keys(shift) }));
  const click = (x: number, y: number, shift = false) => {
    move(x, y, shift);
    el.dispatch('pointerdown', pointer('down', x, y, keys(shift)));
    el.dispatch('pointerup', pointer('up', x, y, keys(shift)));
  };
  return { chart, draw, el, move, click, events };
}

/** The drawing the top layer of pane 0 previews now, from its last `setPreview`. */
function previewOf(chart: Chart): () => Drawing | null {
  const spy = vi.spyOn(DrawingLayer.prototype, 'setPreview');
  return () => {
    const top = chart
      .panes()[0]
      .primitives()
      .find((p) => p instanceof DrawingLayer && p.zOrder() === 'top');
    for (let i = spy.mock.calls.length - 1; i >= 0; i--) {
      if (spy.mock.contexts[i] === top) return spy.mock.calls[i][0];
    }
    return null;
  };
}

const at = (chart: Chart, x: number, y: number) => ({ time: chart.coordinateToTime(x), price: chart.coordinateToPrice(y, 0) as number });

describe('Shift+click starts a temporary measure', () => {
  it('draws a ruler from the click to the pointer, as a preview of the measure tool', () => {
    const { chart, draw, move, click, events } = mount();
    const preview = previewOf(chart);
    click(300, 200, true);
    expect(draw.measuring()).toBe(true);
    move(520, 330);
    const ruler = preview();
    expect(ruler?.tool).toBe('measure');
    expect(ruler?.points[0].price).toBeCloseTo(at(chart, 300, 200).price, 6);
    // The crosshair reads the bar under the pointer, so the far end sits on that bar's centre.
    expect(Math.abs(chart.timeToCoordinate(ruler!.points[1].time) - 520)).toBeLessThanOrEqual(chart.timeScale.barSpacing / 2);
    expect(ruler?.points[1].price).toBeCloseTo(at(chart, 520, 330).price, 6);
    expect(events.filter((e) => e.name === 'draw:measure').map((e) => e.payload)).toEqual([{ active: true }]);
  });

  it('is never saved, recorded, announced or linked', () => {
    const { chart, draw, move, click, events } = mount();
    const doc = fakeDocument();
    const peer = new Chart(doc.createElement('div') as unknown as HTMLElement, { document: doc, raf: { schedule: () => 0 }, shortcuts: false });
    peer.applySize(800, 600);
    peer.addSeries('candlestick').setData(BARS);
    const peerDraw = new DrawingController(peer);
    const link = createDrawingLinkGroup({ enabled: true });
    const context = { symbol: 'NIFTY', exchange: 'NSE' };
    link.add(chart, draw, () => context);
    link.add(peer, peerDraw, () => context);
    cleanups.push(
      () => link.destroy(),
      () => peerDraw.destroy(),
      () => peer.destroy(),
    );
    click(300, 200, true);
    move(520, 330);
    expect(draw.drawings()).toEqual([]);
    expect(draw.toJSON().drawings).toEqual([]);
    expect((chart.drawingState() as { drawings?: unknown[] } | null)?.drawings ?? []).toEqual([]);
    expect(draw.canUndo()).toBe(false);
    expect(events.filter((e) => e.name !== 'draw:measure')).toEqual([]);
    expect(peerDraw.drawings()).toEqual([]);
    // The link is live: a real drawing crosses it.
    draw.add({ tool: 'horizontal-line', paneIndex: 0, style: {}, points: [at(chart, 400, 250)] });
    expect(peerDraw.drawings()).toHaveLength(1);
  });

  it('goes on the next click, which does nothing else', () => {
    const { chart, draw, move, click, events } = mount();
    const preview = previewOf(chart);
    const line = draw.add({ tool: 'horizontal-line', paneIndex: 0, style: {}, points: [at(chart, 400, 250)] });
    click(300, 200, true);
    move(520, 330);
    click(400, 250); // right on the line
    expect(draw.measuring()).toBe(false);
    expect(preview()).toBeNull();
    expect(draw.selection()).toEqual([]); // the click that ended it selected nothing
    expect(events.filter((e) => e.name === 'draw:measure').map((e) => e.payload)).toEqual([{ active: true }, { active: false }]);
    click(400, 250);
    expect(draw.selection()).toEqual([line.id]);
  });

  it('goes on Escape, through cancel()', () => {
    const { chart, draw, move, click } = mount();
    const preview = previewOf(chart);
    click(300, 200, true);
    move(520, 330);
    expect(draw.cancel()).toBe(true);
    expect(draw.measuring()).toBe(false);
    expect(preview()).toBeNull();
    expect(draw.cancel()).toBe(false);
  });

  it('goes when a tool is armed, and a Shift+click while one is armed places an anchor instead', () => {
    const { chart, draw, move, click } = mount();
    click(300, 200, true);
    draw.setTool('trend-line');
    expect(draw.measuring()).toBe(false);
    click(300, 200, true);
    move(520, 330);
    click(520, 330, true);
    expect(draw.measuring()).toBe(false);
    expect(draw.drawings().map((d) => d.tool)).toEqual(['trend-line']);
    void chart;
  });

  it('leaves a Shift+click on a drawing to the selection', () => {
    const { chart, draw, click } = mount();
    const line = draw.add({ tool: 'horizontal-line', paneIndex: 0, style: {}, points: [at(chart, 400, 250)] });
    click(400, 250, true);
    expect(draw.measuring()).toBe(false);
    expect(draw.selection()).toEqual([line.id]);
  });

  it('does nothing when the host turns the gesture off', () => {
    const { draw, click } = mount({ gestures: { measure: false } });
    click(300, 200, true);
    expect(draw.measuring()).toBe(false);
    draw.setOptions({ gestures: { measure: true } });
    click(300, 200, true);
    expect(draw.measuring()).toBe(true);
  });

  it('keeps its far end where the pointer last was on its pane', () => {
    const { chart, draw, move, click } = mount();
    const preview = previewOf(chart);
    click(300, 200, true);
    move(520, 330);
    chart.emit('crosshair:move', { time: null, index: null, price: null, bar: null, point: null, paneIndex: null });
    expect(draw.measuring()).toBe(true);
    expect(preview()?.points[1].price).toBeCloseTo(at(chart, 520, 330).price, 6);
  });
});

// ── J2: the label kept in the pane, worded by the host, and axis bands ──────

describe('the measure label and bands (J2)', () => {
  const RC = {
    plotWidth: 800,
    plotHeight: 400,
    dpr: 1,
    priceAxisWidth: 60,
    theme: { background: '#0d0e12', lineColor: '#4f8cff', axisText: '#9aa0a6', upColor: '#26a69a', downColor: '#ef5350' },
    priceScale: { priceToY: (p: number) => 400 - p, format: (p: number) => p.toFixed(2), options: { minMove: 0.5 } },
    timeScale: { indexToX: (i: number) => i },
    dataLayer: { timeToIndexFloat: (t: number) => t / 6 },
  };
  const paintMeasure = (points: { time: number; price: number }[], text?: DrawContext['text']): RecordingContext => {
    const rec = new RecordingContext();
    const tool = getDrawingTool('measure');
    const d: Drawing = { id: 'm', tool: 'measure', paneIndex: 0, zIndex: 0, points, style: { ...tool.defaultStyle } };
    tool.draw({
      ctx: rec as unknown as CanvasRenderingContext2D,
      rc: RC as never,
      pts: points.map((p) => ({ x: p.time / 6, y: 400 - p.price })),
      drawing: d,
      style: { color: '#4f8cff', lineWidth: 1, ...d.style },
      selected: false,
      formatPrice: (p: number) => p.toFixed(2),
      ...(text === undefined ? {} : { text }),
    } as DrawContext);
    return rec;
  };
  const textYs = (rec: RecordingContext): number[] => rec.ops.filter((o) => o.type === 'fillText').map((o) => o.args[1] as number);

  it('label flips above when it would leave the pane', () => {
    // The box ends 10 px off the pane's foot: below it there is no room for three lines.
    const rec = paintMeasure([
      { time: 300, price: 40 },
      { time: 900, price: 10 },
    ]);
    const ys = textYs(rec);
    expect(ys.length).toBeGreaterThan(0);
    expect(Math.max(...ys)).toBeLessThan(400 - 40);
  });

  it('stays below the box with room', () => {
    const ys = textYs(
      paintMeasure([
        { time: 300, price: 300 },
        { time: 900, price: 200 },
      ]),
    );
    expect(Math.min(...ys)).toBeGreaterThan(400 - 200);
  });

  it('keeps the label inside the pane sideways', () => {
    const rec = paintMeasure([
      { time: 0, price: 300 },
      { time: 6, price: 200 },
    ]);
    const lefts = rec.ops.filter((o) => o.type === 'fillText').map((o) => o.args[0] as number);
    expect(Math.min(...lefts)).toBeGreaterThanOrEqual(0);
  });

  it('label lines use the text hook', () => {
    const seen: Record<string, Readonly<Record<string, string>>> = {};
    const rec = paintMeasure(
      [
        { time: 300, price: 300 },
        { time: 900, price: 200 },
      ],
      (key, vars) => {
        seen[key] = vars;
        return key === 'measure.change'
          ? `${vars.change} (${vars.percent}) ${vars.ticks}`
          : key === 'measure.span'
            ? `${vars.bars} thanh, ${vars.span}`
            : undefined;
      },
    );
    const lines = rec.ops.filter((o) => o.type === 'fillText').map((o) => String(o.text));
    expect(lines[0]).toBe('-100.00 (-33.33%) -200');
    expect(lines[1]).toBe('100 thanh, 10m');
    expect(seen['measure.span']).toMatchObject({ bars: '100', days: '0', hours: '0', minutes: '10' });
  });

  const marksOf = (chart: Chart) => {
    const top = chart
      .panes()[0]
      .primitives()
      .find((p) => p instanceof DrawingLayer && p.zOrder() === 'top') as DrawingLayer;
    return top.axisMarks({ theme: { lineColor: '#2962ff', lastPriceText: '#fff' } } as never);
  };

  it('bands drawn only with measureBands', () => {
    const off = mount();
    off.click(200, 300, true);
    off.move(400, 200);
    expect(marksOf(off.chart)).toBeNull();
    const on = mount({ measureBands: true });
    on.click(200, 300, true);
    on.move(400, 200);
    const marks = marksOf(on.chart)!;
    expect(marks.priceBand).toBeDefined();
    expect(marks.timeBand).toBeDefined();
  });

  it('ruler end removes bands', () => {
    const on = mount({ measureBands: true });
    on.click(200, 300, true);
    on.move(400, 200);
    expect(marksOf(on.chart)).not.toBeNull();
    on.click(420, 220);
    expect(marksOf(on.chart)).toBeNull();
  });
});

describe('ruler mode (setRuler): a measure that is not a drawing', () => {
  const drag = (el: FakeElement, move: (x: number, y: number) => void, from: [number, number], to: [number, number], during?: () => void) => {
    move(from[0], from[1]);
    el.dispatch('pointerdown', pointer('down', from[0], from[1]));
    el.dispatch('pointermove', pointer('move', (from[0] + to[0]) / 2, (from[1] + to[1]) / 2, { buttons: 1 }));
    el.dispatch('pointermove', pointer('move', to[0], to[1], { buttons: 1 }));
    during?.();
    el.dispatch('pointerup', pointer('up', to[0], to[1]));
  };

  it('click starts, the next click holds it, the click after takes it away and ends the mode', () => {
    const { chart, draw, move, click, events } = mount();
    const preview = previewOf(chart);
    const modes: unknown[] = [];
    chart.on('draw:ruler', (p) => modes.push(p));
    draw.setRuler(true);
    expect(draw.ruling()).toBe(true);
    click(300, 200);
    expect(draw.measuring()).toBe(true);
    move(500, 320);
    click(500, 320);
    const held = preview();
    move(650, 100);
    // Held: the far end no longer follows the pointer.
    expect(preview()?.points[1]).toEqual(held?.points[1]);
    expect(held?.tool).toBe('measure');
    click(650, 100);
    expect(draw.measuring()).toBe(false);
    expect(draw.ruling()).toBe(false);
    expect(draw.drawings()).toHaveLength(0);
    expect(events.some((e) => e.name === 'draw:add' || e.name === 'drawing:change')).toBe(false);
    expect(modes).toEqual([{ active: true }, { active: false }]);
  });

  it('a press-drag reads while held and the release holds it', () => {
    const { chart, draw, el, move } = mount();
    const preview = previewOf(chart);
    // Read before the drag: a conversion is what scales a pane no frame has painted.
    const start = at(chart, 300, 200),
      end = at(chart, 520, 330);
    draw.setRuler(true);
    let during: Drawing | null = null;
    drag(el, move, [300, 200], [520, 330], () => {
      during = preview();
    });
    expect(during).not.toBeNull();
    expect(during!.points[1].price).toBeCloseTo(end.price, 6);
    expect(draw.measuring()).toBe(true);
    const held = preview();
    expect(held?.points[0].price).toBeCloseTo(start.price, 6);
    move(100, 500);
    expect(preview()?.points[1]).toEqual(held?.points[1]);
    expect(draw.drawings()).toHaveLength(0);
  });

  it('Escape and arming a tool end it; it disarms a tool and the eraser', () => {
    const { draw, click } = mount();
    draw.setTool('trend-line');
    draw.setRuler(true);
    expect(draw.activeTool()).toBeNull();
    click(300, 200);
    expect(draw.cancel()).toBe(true);
    expect(draw.ruling()).toBe(false);
    expect(draw.measuring()).toBe(false);
    draw.setRuler(true);
    draw.setEraser(true);
    expect(draw.ruling()).toBe(false);
    draw.setRuler(true);
    expect(draw.erasing()).toBe(false);
    draw.setTool('trend-line');
    expect(draw.ruling()).toBe(false);
  });
});
