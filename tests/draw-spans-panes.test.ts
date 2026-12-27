/**
 * A tool placed by time alone (`spansPanes`, the vertical line) paints in
 * every pane, as a vertical line through the whole chart, and keeps the pane
 * it was placed in as its own: the price of its anchor is read there.
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { registerIndicator, type Bar } from '../src/index';
import { getDrawingTool, type DrawingInput } from '../src/draw/index';
import { createWidget, type Widget } from '../src/widget/index';
import { projectAnchors } from '../src/draw/layer';
import { darkTheme } from '../src/theme';
import { ensureWindowGlobal, fakeContainer, fakeWidgetDocument } from './helpers/fake-dom-widget';

beforeAll(ensureWindowGlobal);
beforeAll(() => {
  registerIndicator({
    id: 'spans-osc',
    name: 'Spans oscillator',
    placement: 'pane',
    inputs: [],
    plots: [{ key: 'v', title: 'Value', type: 'line' }],
    calc: (b) => ({ v: b.map((x) => x.close - x.open) }),
  });
});

const T0 = 1_700_000_000;
const bars = (n = 40): Bar[] => Array.from({ length: n }, (_, i) => ({ time: T0 + i * 60, open: 99, high: 102, low: 98, close: 100 }));
const at = (tool: string, paneIndex: number, price = 100): DrawingInput => ({ tool, paneIndex, style: {}, points: [{ time: T0 + 10 * 60, price }] });

const live: Widget[] = [];
afterEach(() => {
  for (const w of live.splice(0)) if (!w.isDestroyed) w.destroy();
});

function make(): Widget {
  const doc = fakeWidgetDocument();
  const w = createWidget(fakeContainer(doc) as unknown as HTMLElement, {
    document: doc as unknown as Document,
    pixelRatio: () => 1,
    raf: {
      schedule: (cb: () => void) => {
        cb();
        return 1;
      },
      cancel: () => {},
    },
  });
  w.chart.applySize(800, 600);
  w.series.setData(bars());
  w.chart.addIndicator('spans-osc');
  w.chart.addIndicator('spans-osc');
  live.push(w);
  return w;
}

/** The ids each pane's layers paint, by pane. */
function painted(w: Widget): Record<number, string[]> {
  const layers = (w.draw as unknown as { _layerSet: { _layers: Map<number, { bottom: unknown; top: unknown }> } })._layerSet._layers;
  const out: Record<number, string[]> = {};
  for (const [pane, l] of layers) {
    const ids = [l.bottom, l.top].flatMap((layer) => (layer as { _drawings: { id: string }[] })._drawings.map((d) => d.id));
    out[pane] = ids.sort();
  }
  return out;
}

describe('drawings that span panes', () => {
  it('marks the vertical line, and only line tools placed by time alone', () => {
    expect(getDrawingTool('vertical-line').spansPanes).toBe(true);
    expect(getDrawingTool('horizontal-line').spansPanes).not.toBe(true);
    expect(getDrawingTool('trend-line').spansPanes).not.toBe(true);
  });

  it('paints a vertical line placed in a study pane on every pane, and a horizontal one on its own', () => {
    const w = make();
    expect(w.chart.panes()).toHaveLength(3);
    w.draw.add({ ...at('vertical-line', 2), id: 'v' });
    w.draw.add({ ...at('horizontal-line', 2, 0), id: 'h' });
    expect(painted(w)).toEqual({ 0: ['v'], 1: ['v'], 2: ['h', 'v'] });
    expect(w.draw.get('v')?.paneIndex).toBe(2);
  });

  it('follows the line when it moves, and leaves no copy behind when it goes', () => {
    const w = make();
    w.draw.add({ ...at('vertical-line', 0), id: 'v' });
    w.draw.update('v', { points: [{ time: T0 + 20 * 60, price: 100 }] });
    for (const ids of Object.values(painted(w))) expect(ids).toEqual(['v']);
    w.draw.remove('v');
    for (const ids of Object.values(painted(w))) expect(ids).toEqual([]);
  });

  it('puts the handle in the middle of every pane, whatever the anchor price reads there', () => {
    const rc = (height: number) =>
      ({
        plotWidth: 800,
        plotHeight: height,
        dpr: 1,
        priceAxisWidth: 60,
        theme: darkTheme,
        priceScale: { priceToY: (p: number) => 400 - p },
        timeScale: { indexToX: (i: number) => i * 10 },
        dataLayer: { timeToIndexFloat: () => 12 },
        bars: () => [],
      }) as never;
    const line = { id: 'v', tool: 'vertical-line', paneIndex: 0, zIndex: 0, style: {}, points: [{ time: T0, price: 380 }] };
    expect(projectAnchors(rc(400), line)).toEqual([expect.objectContaining({ x: 120, y: 200 })]);
    // Another pane, whose scale would put the price far off its plot.
    expect(projectAnchors(rc(120), line)).toEqual([expect.objectContaining({ x: 120, y: 60 })]);
    // A tool that reads its anchor's height keeps it.
    expect(projectAnchors(rc(400), { ...line, tool: 'horizontal-line' })[0]!.y).toBe(20);
  });
});
