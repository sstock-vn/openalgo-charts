/** The buttons of the pane under the pointer, and of the price axis under it. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../src/indicators/index';
import { Chart } from '../src/core/chart';
import type { ChartOptions } from '../src/core/chart-types';
import { PaneControls } from '../src/primitives/pane-controls';
import { PaneLegend } from '../src/primitives/pane-legend';
import { fakeDocument, pointer, type FakeElement } from './helpers/fake-dom';

const W = 800;
const H = 600;
const charts: Chart[] = [];
// The chart listens for a pointer only where there is a window.
beforeEach(() => vi.stubGlobal('window', {}));
afterEach(() => {
  charts.splice(0).forEach((chart) => chart.destroy());
  vi.unstubAllGlobals();
});

/** Price, then an RSI and a volume pane under it. */
function mount(options: ChartOptions = {}): { chart: Chart; el: FakeElement } {
  const el = fakeDocument().createElement('div') as unknown as FakeElement;
  Object.assign(el, { clientWidth: W, clientHeight: H });
  const chart = new Chart(el as unknown as HTMLElement, {
    document: fakeDocument(),
    pixelRatio: () => 1,
    shortcuts: false,
    paneControls: 'corner',
    raf: {
      schedule: (cb) => {
        cb();
        return 1;
      },
      cancel: () => {},
    },
    ...options,
  });
  charts.push(chart);
  chart.applySize(W, H);
  chart.addSeries('candlestick').setData(
    Array.from({ length: 120 }, (_, i) => {
      const c = 100 + Math.sin(i / 4) * 5;
      return { time: 1_758_000_000 + i * 60, open: c, high: c + 1, low: c - 1, close: c, volume: 10 + i };
    }),
  );
  chart.addIndicator('rsi');
  chart.addIndicator('volume');
  return { chart, el };
}

/** Point at the middle of a pane's plot, or of its right price axis. */
function pointAt(chart: Chart, el: FakeElement, paneIndex: number, on: 'plot' | 'axis' = 'plot'): void {
  const rect = chart.plotRect(paneIndex)!;
  const x = on === 'plot' ? rect.left + rect.width / 2 : rect.left + rect.width + 20;
  el.dispatch('pointermove', pointer('move', x, rect.top + rect.height / 2, { buttons: 0 }));
}

/** Every button a pane answers for, with a point on each, in container px. */
function buttons(chart: Chart, paneIndex: number): Map<string, { x: number; y: number }> {
  const rect = chart.plotRect(paneIndex);
  const found = new Map<string, { x: number; y: number }>();
  if (rect === null) return found;
  const pane = chart.panes()[paneIndex]!;
  for (let y = 1; y < rect.height; y += 4)
    for (let x = rect.width / 2; x < W; x += 4)
      for (const primitive of pane.primitives()) {
        const id = primitive instanceof PaneControls ? primitive.hitTest(x, y)?.externalId : undefined;
        if (id !== undefined && !found.has(id)) found.set(id, { x: rect.left + x, y: rect.top + y });
      }
  return found;
}

function press(chart: Chart, el: FakeElement, paneIndex: number, id: string): void {
  const at = buttons(chart, paneIndex).get(id);
  if (at === undefined) throw new Error(`no ${id} on pane ${paneIndex}: ${[...buttons(chart, paneIndex).keys()].join(' ')}`);
  el.dispatch('pointermove', pointer('move', at.x, at.y, { buttons: 0 }));
  el.dispatch('pointerdown', pointer('down', at.x, at.y));
  el.dispatch('pointerup', pointer('up', at.x, at.y));
}

const rowActions = (chart: Chart, paneIndex: number): readonly string[] =>
  (
    chart
      .panes()
      [paneIndex]!.primitives()
      .find((p) => p instanceof PaneLegend) as PaneLegend
  ).options().actions ?? [];

describe('pane buttons in the corner', () => {
  it('are on the pane under the pointer only, and go with it', () => {
    const { chart, el } = mount();
    expect([0, 1, 2].map((i) => buttons(chart, i).size)).toEqual([0, 0, 0]);
    pointAt(chart, el, 1);
    expect([...buttons(chart, 1).keys()].sort()).toEqual(['pane:1::close', 'pane:1::collapse', 'pane:1::down', 'pane:1::maximize']);
    pointAt(chart, el, 2);
    expect(buttons(chart, 1).size).toBe(0);
    expect(buttons(chart, 2).size).toBe(4);
    el.dispatch('pointerleave', pointer('move', -10, -10));
    expect(buttons(chart, 2).size).toBe(0);
  });

  it('leave the study rows with what acts on their study', () => {
    expect(rowActions(mount().chart, 1)).not.toContain('maximize');
    expect(rowActions(mount({ paneControls: 'legend' }).chart, 1)).toContain('maximize');
    const { chart, el } = mount({ paneControls: 'legend' });
    pointAt(chart, el, 1);
    expect(buttons(chart, 1).size).toBe(0);
  });

  it('offer the price pane what can be done to it: neither removed nor folded', () => {
    const { chart, el } = mount();
    pointAt(chart, el, 0);
    expect([...buttons(chart, 0).keys()]).toEqual(['pane:0::maximize']);
    const free = mount({ movablePrimaryPane: true });
    pointAt(free.chart, free.el, 0);
    expect([...buttons(free.chart, 0).keys()].sort()).toEqual(['pane:0::down', 'pane:0::maximize']);
  });

  it('move, fold and open, maximize and restore, and remove the pane', () => {
    const { chart, el } = mount();
    const ids = (): string[] => chart.indicators().map((study) => `${study.indicatorId}@${study.paneIndex}`);
    pointAt(chart, el, 1);
    press(chart, el, 1, 'pane:1::down');
    expect(ids().sort()).toEqual(['rsi@2', 'volume@1']);

    pointAt(chart, el, 2);
    press(chart, el, 2, 'pane:2::maximize');
    expect(chart.plotRect(0)).toBeNull();
    press(chart, el, 2, 'pane:2::maximize');
    expect(chart.plotRect(0)).not.toBeNull();

    pointAt(chart, el, 1);
    press(chart, el, 1, 'pane:1::collapse');
    expect(chart.paneCollapsed(1)).toBe(true);

    pointAt(chart, el, 2);
    press(chart, el, 2, 'pane:2::close');
    expect(ids()).toEqual(['volume@1']);
    expect(chart.panes()).toHaveLength(2);
  });

  it('keep the way back on a folded pane', () => {
    const { chart, el } = mount();
    chart.setPaneCollapsed(1, true);
    const pane = chart.panes()[1]!;
    // The strip has no plot to measure: it sits right under the price pane.
    const y = chart.plotRect(0)!.height + 8;
    el.dispatch('pointermove', pointer('move', 300, y, { buttons: 0 }));
    let at: number | null = null;
    for (let x = 300; x < W && at === null; x += 3)
      if (pane.primitives().some((p) => p instanceof PaneControls && p.hitTest(x, 8)?.externalId === 'pane:1::collapse')) at = x;
    expect(at).not.toBeNull();
    el.dispatch('pointermove', pointer('move', at!, y, { buttons: 0 }));
    el.dispatch('pointerdown', pointer('down', at!, y));
    el.dispatch('pointerup', pointer('up', at!, y));
    expect(chart.paneCollapsed(1)).toBe(false);
  });

  it('do not offer to remove a pane holding a study the user may not remove', () => {
    const { chart, el } = mount();
    chart.addIndicator('rsi', {}, { policy: { removable: false } });
    pointAt(chart, el, 3);
    expect([...buttons(chart, 3).keys()]).not.toContain('pane:3::close');
    expect([...buttons(chart, 3).keys()]).toContain('pane:3::collapse');
  });

  it('do not keep a pane alive once its study has moved out', () => {
    const { chart, el } = mount();
    pointAt(chart, el, 1);
    const rsi = chart.indicators().find((study) => study.indicatorId === 'rsi')!;
    chart.moveIndicator(rsi.id, 2);
    expect(chart.panes()).toHaveLength(2);
  });
});

describe('price axis buttons', () => {
  const on: ChartOptions = { axisChrome: { priceButtons: true } };

  it('are shown on the axis under the pointer, when asked', () => {
    const plain = mount();
    pointAt(plain.chart, plain.el, 1, 'axis');
    expect(buttons(plain.chart, 1).size).toBe(0);
    const { chart, el } = mount(on);
    pointAt(chart, el, 1, 'axis');
    expect([...buttons(chart, 1).keys()].sort()).toEqual(['axis:1::autoFit', 'axis:1::log']);
    pointAt(chart, el, 1);
    expect([...buttons(chart, 1).keys()].some((id) => id.startsWith('axis:'))).toBe(false);
  });

  it('switch fitting and the log scale of that axis alone, without dragging it', () => {
    const { chart, el } = mount(on);
    const scales = chart.panes().map((pane) => pane.priceScale);
    pointAt(chart, el, 2, 'axis');
    const before = scales[2]!.priceRange();
    press(chart, el, 2, 'axis:2::autoFit');
    expect([scales[0]!.autoScale, scales[2]!.autoScale]).toEqual([true, false]);
    expect(scales[2]!.priceRange()).toEqual(before);
    press(chart, el, 2, 'axis:2::autoFit');
    expect(scales[2]!.autoScale).toBe(true);
    press(chart, el, 2, 'axis:2::log');
    expect(scales.map((scale) => scale.options.mode === 'logarithmic')).toEqual([false, false, true]);
    press(chart, el, 2, 'axis:2::log');
    expect(scales[2]!.options.mode).toBe('linear');
  });

  it('put an oscillator scaled by hand back on its own range', () => {
    const { chart, el } = mount(on);
    const rsi = chart.panes()[1]!.priceScale;
    const declared = rsi.priceRange();
    rsi.scaleAroundCenter(2);
    expect(rsi.priceRange()).not.toEqual(declared);
    pointAt(chart, el, 1, 'axis');
    press(chart, el, 1, 'axis:1::autoFit');
    expect(rsi.priceRange()).toEqual(declared);
  });

  it('name themselves to a host while pointed at, once', () => {
    const { chart, el } = mount(on);
    pointAt(chart, el, 0, 'axis');
    const at = buttons(chart, 0).get('axis:0::log')!;
    const said: unknown[] = [];
    chart.on('hover', (e) => said.push((e as { id: string | null }).id));
    el.dispatch('pointermove', pointer('move', at.x, at.y, { buttons: 0 }));
    el.dispatch('pointermove', pointer('move', at.x + 1, at.y, { buttons: 0 }));
    expect(said).toEqual(['axis:0::log']);
  });
});
