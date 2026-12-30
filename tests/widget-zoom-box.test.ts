/**
 * The rail's zoom (`RailOptions.controls` `'zoom'`, `'zoom-out'`): armed, a
 * drag across the chart fits that span to the plot and ends the mode; a zoom
 * out goes back one view and shows only while there is one to go back to.
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Bar } from '../src/index';
import { createWidget, type Widget } from '../src/widget/index';
import { ensureWindowGlobal, fakeContainer, fakeWidgetDocument, fire, fireKey, type FakeDocument, type FakeElement } from './helpers/fake-dom-widget';

beforeAll(ensureWindowGlobal);

const T0 = 1_700_000_000;
const bars = (n = 200): Bar[] => Array.from({ length: n }, (_, i) => ({ time: T0 + i * 60, open: 99, high: 102, low: 98, close: 100 }));
const live: Widget[] = [];
afterEach(() => {
  for (const w of live.splice(0)) if (!w.isDestroyed) w.destroy();
});

function make(rail: Record<string, unknown> = {}): { w: Widget; doc: FakeDocument; chartEl: FakeElement; btn(name: string): FakeElement } {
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
    rail: { controls: ['zoom', 'zoom-out'], ...rail },
  });
  w.chart.applySize(800, 600);
  w.series.setData(bars());
  live.push(w);
  const root = w.root as unknown as FakeElement;
  const chartEl = root.querySelector('.oac-chart') as FakeElement;
  chartEl.rect = { left: 0, top: 0, width: 800, height: 600 };
  return { w, doc, chartEl, btn: (name) => root.querySelector(`.oac-rail [data-control="${name}"]`)! };
}

/** A left-button drag on the chart from `x0` to `x1`, in client pixels. */
function drag(doc: FakeDocument, chartEl: FakeElement, x0: number, x1: number, y0 = 200, y1 = 200): void {
  fire(chartEl, 'pointerdown', { button: 0, clientX: x0, clientY: y0 });
  fire(doc, 'pointermove', { clientX: (x0 + x1) / 2, clientY: (y0 + y1) / 2 });
  fire(doc, 'pointerup', { clientX: x1, clientY: y1 });
}

describe('zoom box', () => {
  it('fits the dragged span to the plot, ends the mode, and zooms back out', () => {
    const { w, doc, chartEl, btn } = make();
    const before = w.chart.getVisibleLogicalRange();
    expect(btn('zoom-out').hidden).toBe(true);
    fire(btn('zoom'), 'click');
    expect(btn('zoom').getAttribute('aria-pressed')).toBe('true');
    expect(chartEl.className).toContain('oac-zoom-on');
    const left = w.chart.plotRect(0)!.left;
    const ts = w.chart.timeScale;
    const want = { from: Math.round(ts.xToIndex(200 - left)) - 0.5, to: Math.round(ts.xToIndex(400 - left)) + 0.5 };
    drag(doc, chartEl, 200, 400);
    const after = w.chart.getVisibleLogicalRange();
    expect(after.from).toBeCloseTo(want.from, 6);
    expect(after.to).toBeCloseTo(want.to, 6);
    expect(btn('zoom').getAttribute('aria-pressed')).toBe('false');
    expect(chartEl.className).not.toContain('oac-zoom-on');
    expect(btn('zoom-out').hidden).toBe(false);
    fire(btn('zoom-out'), 'click');
    expect(w.chart.getVisibleLogicalRange().from).toBeCloseTo(before.from, 6);
    expect(btn('zoom-out').hidden).toBe(true);
  });

  it('shows the bars at both ends of the box whole', () => {
    const { w, doc, chartEl, btn } = make();
    const left = w.chart.plotRect(0)!.left;
    const ts = w.chart.timeScale;
    // From one bar's centre to another's: both stay in view with half a bar to spare.
    const i0 = Math.round(ts.xToIndex(200 - left)),
      i1 = Math.round(ts.xToIndex(400 - left));
    fire(btn('zoom'), 'click');
    drag(doc, chartEl, ts.indexToX(i0) + left, ts.indexToX(i1) + left);
    const range = w.chart.getVisibleLogicalRange();
    expect(range.from).toBeCloseTo(i0 - 0.5, 6);
    expect(range.to).toBeCloseTo(i1 + 0.5, 6);
  });

  it('zooms nothing on a click, and stays armed for the drag', () => {
    const { w, doc, chartEl, btn } = make();
    const before = w.chart.getVisibleLogicalRange();
    fire(btn('zoom'), 'click');
    drag(doc, chartEl, 300, 302);
    expect(w.chart.getVisibleLogicalRange()).toEqual(before);
    expect(btn('zoom').getAttribute('aria-pressed')).toBe('true');
  });

  it('ends on Escape and when a drawing tool is picked', () => {
    const { w, doc, btn } = make();
    fire(btn('zoom'), 'click');
    fireKey(doc as unknown as FakeElement, 'Escape');
    expect(btn('zoom').getAttribute('aria-pressed')).toBe('false');
    fire(btn('zoom'), 'click');
    w.draw.setTool('trend-line');
    expect(btn('zoom').getAttribute('aria-pressed')).toBe('false');
  });

  it('with zoomPrice, fits the prices in the box to the plot too, and zooms back to auto-fit', () => {
    const { w, doc, chartEl, btn } = make({ zoomPrice: true });
    const top = w.chart.plotRect(0)!.top;
    const p0 = w.chart.coordinateToPrice(150)!,
      p1 = w.chart.coordinateToPrice(300)!;
    fire(btn('zoom'), 'click');
    drag(doc, chartEl, 200, 400, 150, 300);
    const scale = w.series.priceScale();
    expect(scale.autoScale).toBe(false);
    expect(scale.priceRange().max).toBeCloseTo(p0, 6);
    expect(scale.priceRange().min).toBeCloseTo(p1, 6);
    // The box's top edge now sits on the plot's top edge.
    expect(w.chart.priceToCoordinate(p0)!).toBeCloseTo(top, 3);
    fire(btn('zoom-out'), 'click');
    expect(scale.autoScale).toBe(true);
  });

  it('leaves the price axis on auto-fit while the chart has no bars', () => {
    const { w, doc, chartEl, btn } = make({ zoomPrice: true });
    w.chart.addSeries('line').setData(bars());
    w.series.setData([]);
    fire(btn('zoom'), 'click');
    drag(doc, chartEl, 200, 400, 150, 300);
    expect(btn('zoom-out').hidden).toBe(false);
    expect(w.series.priceScale().autoScale).toBe(true);
  });

  it('keeps the price range without zoomPrice', () => {
    const { w, doc, chartEl, btn } = make();
    const range = w.series.priceScale().priceRange();
    fire(btn('zoom'), 'click');
    drag(doc, chartEl, 200, 400, 150, 300);
    expect(w.series.priceScale().autoScale).toBe(true);
    expect(w.series.priceScale().priceRange()).toEqual(range);
  });
});
