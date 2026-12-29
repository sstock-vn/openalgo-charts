/** The way back to the newest bar after scrolling into history: the command, and the navigator's button for it. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Chart, type ChartOptions } from '../src/core/chart';
import { TimeNavigator } from '../src/primitives/time-navigator';
import { darkTheme } from '../src/theme';
import { fakeDocument, pointer, type FakeElement } from './helpers/fake-dom';
import type { Op, RecordingContext } from './helpers/fake-ctx';

const charts: Chart[] = [];
// The chart listens for a pointer only where there is a window.
beforeEach(() => vi.stubGlobal('window', {}));
afterEach(() => {
  charts.splice(0).forEach((chart) => chart.destroy());
  vi.unstubAllGlobals();
});

const PLATE = '#abcdef';

function mount(options: Partial<ChartOptions> = {}): { chart: Chart; el: FakeElement } {
  const doc = fakeDocument();
  const el = doc.createElement('div') as unknown as FakeElement;
  Object.assign(el, { clientWidth: 800, clientHeight: 600, ownerDocument: doc, contains: () => false, tabIndex: 0 });
  const chart = new Chart(el, {
    document: doc,
    pixelRatio: () => 1,
    shortcuts: false,
    theme: darkTheme,
    timeScale: { rightOffset: 6 },
    raf: {
      schedule: (cb: () => void) => {
        cb();
        return 1;
      },
      cancel: () => {},
    },
    ...options,
  });
  charts.push(chart);
  chart.applySize(800, 600);
  chart
    .addSeries('candlestick')
    .setData(Array.from({ length: 300 }, (_, i) => ({ time: 1_758_000_000 + i * 60, open: 100, high: 102, low: 99, close: 101 })));
  chart.timeScale.setBarSpacing(8);
  return { chart, el };
}

function plates(chart: Chart): Op[] {
  const pane = chart.panes()[0]!;
  const ops: Op[] = [];
  for (const layer of [pane.base, pane.top]) {
    const rec = layer.ctx as unknown as RecordingContext;
    rec.ops.length = 0;
  }
  chart.invalidate((m) => m.invalidateGlobal(3));
  for (const layer of [pane.base, pane.top]) ops.push(...(layer.ctx as unknown as RecordingContext).ops);
  return ops.filter((op) => op.type === 'fill' && op.fillStyle === PLATE);
}

/** The navigator strip of a one-pane chart. */
const navigator = (chart: Chart): TimeNavigator =>
  chart
    .panes()[0]!
    .primitives()
    .find((p) => p instanceof TimeNavigator) as TimeNavigator;

describe('scrolling to the latest bar', () => {
  it('comes back to the gap the chart opens with, at the zoom the reader has', () => {
    const { chart } = mount();
    chart.timeScale.setRightOffset(-120);
    const moves: unknown[] = [];
    chart.on('pan', (e) => moves.push(e));
    chart.scrollToLatest();
    expect(chart.timeScale.rightOffset).toBe(6);
    expect(chart.timeScale.barSpacing).toBe(8);
    expect(moves).toHaveLength(1);
  });

  it('paints the frame it moved to', () => {
    let frames = 0;
    const raf = {
      schedule: (cb: () => void) => {
        frames++;
        cb();
        return 1;
      },
      cancel: () => {},
    };
    const { chart } = mount({ raf });
    chart.timeScale.setRightOffset(-120);
    const before = frames;
    chart.scrollToLatest();
    expect(frames).toBeGreaterThan(before);
  });

  it('is a pan, so a chart that may not be panned stays put', () => {
    const { chart } = mount({ navigation: { panEnabled: false } });
    chart.timeScale.setRightOffset(-120);
    chart.scrollToLatest();
    expect(chart.timeScale.rightOffset).toBe(-120);
  });

  it('offers no button for it on such a chart', () => {
    const { chart } = mount({ timeNavigator: { latestButton: true } });
    expect(navigator(chart).options().latestButton).toBe(true);
    chart.setNavigationOptions({ panEnabled: false });
    expect(navigator(chart).options().latestButton).toBe(false);
    chart.setNavigationOptions({ panEnabled: true });
    expect(navigator(chart).options().latestButton).toBe(true);
  });
});

describe('the keys for a step and for the latest bar', () => {
  it('are free until a host binds them, and then the navigator names them', () => {
    const { chart } = mount({ shortcuts: { scope: 'global', isMac: false }, timeNavigator: true });
    expect(chart.shortcuts!.handleKey('ArrowLeft')).toBe('panLeft');
    const bound = mount({
      shortcuts: {
        scope: 'global',
        isMac: false,
        overrides: { panLeft: null, panLeftBar: 'ArrowLeft', scrollToLatest: 'Alt+Shift+ArrowRight' },
      },
      timeNavigator: true,
    }).chart;
    expect(bound.shortcuts!.handleKey('ArrowLeft')).toBe('panLeftBar');
    expect(bound.shortcuts!.handleKey('Alt+Shift+ArrowRight')).toBe('scrollToLatest');
    expect(navigator(bound).options().hints.panLeftBar).toBeTruthy();
  });
});

describe('a chart that may not be panned', () => {
  it('still runs a command of the host named like a pan', () => {
    const { chart, el } = mount({ shortcuts: { scope: 'global', isMac: false }, navigation: { panEnabled: false } });
    const ran: string[] = [];
    for (const [command, combos] of [
      ['panelToggle', 'KeyP'],
      ['scrollNews', 'KeyN'],
    ] as const)
      chart.shortcuts!.addCustom({ command, combos, onTrigger: () => ran.push(command) });
    const { rightOffset } = chart.timeScale;
    for (const code of ['KeyP', 'KeyN', 'ArrowLeft'])
      el.dispatch('keydown', {
        code,
        key: '',
        target: null,
        preventDefault: () => {},
        ctrlKey: false,
        metaKey: false,
        altKey: false,
        shiftKey: false,
      });
    expect(ran).toEqual(['panelToggle', 'scrollNews']);
    expect(chart.timeScale.rightOffset).toBe(rightOffset);
  });
});

describe('the button for it', () => {
  const styled = { latestButton: true, fadeSeconds: 0, buttonStyle: { background: PLATE } };

  it('shows only while the latest bar is off screen, without a pointer near, and only when asked', () => {
    const { chart } = mount({ timeNavigator: styled });
    chart.timeScale.setRightOffset(6);
    expect(plates(chart)).toHaveLength(0);
    chart.timeScale.setRightOffset(-20);
    expect(plates(chart)).toHaveLength(1);
    const plain = mount({ timeNavigator: { ...styled, latestButton: false } }).chart;
    plain.timeScale.setRightOffset(-20);
    expect(plates(plain)).toHaveLength(0);
  });

  it('brings the latest bar back when pressed', () => {
    const { chart, el } = mount({ timeNavigator: styled });
    chart.timeScale.setRightOffset(-20);
    plates(chart);
    const pane = chart.panes()[0]!;
    const nav = pane.primitives().find((p) => p instanceof TimeNavigator) as TimeNavigator;
    const plotWidth = chart.timeScale.width,
      plotHeight = pane.priceScale.height;
    let at: { x: number; y: number } | null = null;
    for (let x = plotWidth - 60; x < plotWidth && at === null; x += 4)
      for (let y = plotHeight - 60; y < plotHeight && at === null; y += 4) {
        if (nav.hitTest(x, y)?.externalId === 'timenav::scrollToLatest') at = { x, y };
      }
    expect(at).not.toBeNull();
    el.dispatch('pointermove', pointer('move', at!.x, at!.y, { buttons: 0 }));
    el.dispatch('pointerdown', pointer('down', at!.x, at!.y));
    el.dispatch('pointerup', pointer('up', at!.x, at!.y));
    expect(chart.timeScale.rightOffset).toBe(6);
  });
});
