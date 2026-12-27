/**
 * The shape being placed is painted in the style it will land with: the
 * controller's default, then the tool's own default, as a placed drawing
 * composes them. A tool that brings its own colours or levels must not
 * preview in the controller's and change look on the last click.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Chart } from '../src/core/chart';
import { DrawingController, DrawingLayer, getDrawingTool, registerDrawingTool } from '../src/draw/index';
import { fakeDocument, pointer, type FakeElement } from './helpers/fake-dom';
import type { Drawing } from '../src/draw/types';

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
  const keys = (shift: boolean) => ({ shiftKey: shift });
  const move = (x: number, y: number, shift = false) => el.dispatch('pointermove', pointer('move', x, y, { buttons: 0, ...keys(shift) }));
  const click = (x: number, y: number, shift = false) => {
    move(x, y, shift);
    el.dispatch('pointerdown', pointer('down', x, y, keys(shift)));
    el.dispatch('pointerup', pointer('up', x, y, keys(shift)));
  };
  return { chart, draw, el, move, click };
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

describe('placement preview style', () => {
  it("paints the preview in the tool's default style over the controller's, as the placed drawing", () => {
    const { chart, draw, move, click } = mount({ defaultStyle: { color: '#111111', lineWidth: 2 } });
    draw.setTool('rectangle');
    const tool = getDrawingTool('rectangle');
    registerDrawingTool({ ...tool, defaultStyle: { ...tool.defaultStyle, color: '#9C27B0', fillOpacity: 1 } });
    const preview = previewOf(chart);
    click(300, 200);
    move(420, 300);
    expect(preview()?.style).toMatchObject({ color: '#9C27B0', fillOpacity: 1, lineWidth: 2 });
    click(420, 300);
    const all = draw.drawings();
    const placed = all[all.length - 1];
    expect(placed?.style).toMatchObject({ color: '#9C27B0', fillOpacity: 1, lineWidth: 2 });
    registerDrawingTool(tool);
  });

  it("a press-drag preview carries the tool's style too", () => {
    const { chart, draw, el, move } = mount({ defaultStyle: { color: '#111111' } });
    const tool = getDrawingTool('rectangle');
    registerDrawingTool({ ...tool, defaultStyle: { ...tool.defaultStyle, color: '#9C27B0' } });
    draw.setTool('rectangle');
    const preview = previewOf(chart);
    move(300, 200);
    el.dispatch('pointerdown', pointer('down', 300, 200));
    el.dispatch('pointermove', pointer('move', 420, 300, { buttons: 1 }));
    expect(preview()?.style?.color).toBe('#9C27B0');
    registerDrawingTool(tool);
  });
});
