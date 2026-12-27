/**
 * The rail controls that act on every drawing at once (`RailOptions.controls`
 * names `magnet-toggle`, `lock-all`, `hide-all`, `remove-all`): the face does
 * the common thing, the chevron or a right-click lists the rest.
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { registerIndicator, type Bar } from '../src/index';
import { createWidget, type Widget } from '../src/widget/index';
import { ensureWindowGlobal, fakeContainer, fakeWidgetDocument, fire, fireKey, type FakeElement } from './helpers/fake-dom-widget';

beforeAll(ensureWindowGlobal);
beforeAll(() => {
  registerIndicator({
    id: 'mode-osc',
    name: 'Mode oscillator',
    placement: 'pane',
    inputs: [],
    plots: [{ key: 'v', title: 'Value', type: 'line' }],
    calc: (b) => ({ v: b.map((x) => x.close - x.open) }),
  });
});

const T0 = 1_700_000_000;
const bars = (n = 40): Bar[] => Array.from({ length: n }, (_, i) => ({ time: T0 + i * 60, open: 99, high: 102, low: 98, close: 100 }));
const live: Widget[] = [];
afterEach(() => {
  for (const w of live.splice(0)) if (!w.isDestroyed) w.destroy();
});

function make(rail: Record<string, unknown> = {}) {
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
    rail: { controls: ['magnet-toggle', 'lock-all', 'hide-all', 'remove-all'], ...rail },
  });
  w.chart.applySize(800, 600);
  w.series.setData(bars());
  live.push(w);
  const root = w.root as unknown as FakeElement;
  const btn = (name: string): FakeElement => root.querySelector(`.oac-rail [data-control="${name}"]`)!;
  /** Open a control's list and press the row whose label starts with `label`. */
  const pick = (name: string, label: string): void => {
    fire(btn(name), 'contextmenu');
    const rows = root.querySelectorAll('.oac-menu__row');
    const row = rows.find((r) => (r.textContent ?? '').startsWith(label));
    if (row === undefined) throw new Error(`no row "${label}" in ${rows.map((r) => r.textContent).join(' | ')}`);
    fire(row, 'click');
  };
  const line = (price: number, locked = false): string =>
    w.draw.add({ tool: 'horizontal-line', paneIndex: 0, style: {}, points: [{ time: T0 + 600, price }], ...(locked ? { locked: true } : {}) }).id;
  const painted = (): string[] => {
    const l = (w.draw as unknown as { _layerSet: { _layers: Map<number, { bottom: unknown; top: unknown }> } })._layerSet._layers.get(0);
    return l === undefined ? [] : [l.bottom, l.top].flatMap((layer) => (layer as { _drawings: { id: string }[] })._drawings.map((d) => d.id));
  };
  return { w, root, btn, pick, line, painted };
}

describe('magnet-toggle', () => {
  it('switches the magnet on at the strength last picked, and off', () => {
    const { w, btn, pick } = make();
    expect(w.draw.magnetMode()).toBe('off');
    fire(btn('magnet-toggle'), 'click');
    expect(w.draw.magnetMode()).toBe('weak');
    pick('magnet-toggle', 'Strong magnet');
    expect(w.draw.magnetMode()).toBe('strong');
    fire(btn('magnet-toggle'), 'click');
    expect(w.draw.magnetMode()).toBe('off');
    fire(btn('magnet-toggle'), 'click');
    expect(w.draw.magnetMode()).toBe('strong');
    expect(btn('magnet-toggle').getAttribute('aria-pressed')).toBe('true');
  });
});

describe('lock-all', () => {
  it('holds every drawing and lets them go again, leaving each one unlocked', () => {
    const { w, btn, line } = make();
    const id = line(100);
    w.draw.select(id);
    fire(btn('lock-all'), 'click');
    expect(w.draw.selection()).toEqual([]);
    expect(btn('lock-all').getAttribute('aria-pressed')).toBe('true');
    expect((w.draw as unknown as { _layerSet: { _lockedAll: boolean } })._layerSet._lockedAll).toBe(true);
    expect(w.draw.get(id)?.locked).not.toBe(true);
    fire(btn('lock-all'), 'click');
    expect((w.draw as unknown as { _layerSet: { _lockedAll: boolean } })._layerSet._lockedAll).toBe(false);
  });
});

describe('hide-all', () => {
  it('hides the drawings by default, and the studies too in the all mode, bringing back only what it hid', () => {
    const { w, btn, pick, line, painted } = make();
    const id = line(100);
    const shown = w.chart.addIndicator('mode-osc');
    const kept = w.chart.addIndicator('mode-osc');
    kept.setVisible(false);
    fire(btn('hide-all'), 'click');
    expect(painted()).toEqual([]);
    expect(shown.visible()).toBe(true);
    fire(btn('hide-all'), 'click');
    expect(painted()).toEqual([id]);
    pick('hide-all', 'Hide all');
    expect(painted()).toEqual([]);
    expect(shown.visible()).toBe(false);
    fire(btn('hide-all'), 'click');
    expect(painted()).toEqual([id]);
    expect(shown.visible()).toBe(true);
    expect(kept.visible()).toBe(false);
  });

  it('toggles from the keyboard too', () => {
    const { root, line, painted } = make();
    line(100);
    fire(root, 'pointerenter');
    // Mod is Ctrl off a Mac, which the fake document is.
    fireKey(root, 'h', { code: 'KeyH', ctrlKey: true, altKey: true });
    expect(painted()).toEqual([]);
    fireKey(root, 'h', { code: 'KeyH', ctrlKey: true, altKey: true });
    expect(painted()).toHaveLength(1);
  });
});

describe('remove-all', () => {
  it('takes the unlocked drawings, and the locked ones once asked to', () => {
    const { w, btn, pick, line } = make();
    line(100);
    const held = line(101, true);
    fire(btn('remove-all'), 'click');
    expect(w.draw.drawings().map((d) => d.id)).toEqual([held]);
    pick('remove-all', 'Always remove locked drawings');
    fire(btn('remove-all'), 'click');
    expect(w.draw.drawings()).toEqual([]);
  });

  it('removes the studies from its list', () => {
    const { w, pick } = make();
    w.chart.addIndicator('mode-osc');
    w.chart.addIndicator('mode-osc');
    pick('remove-all', 'Remove 2 indicators');
    expect(w.chart.indicators()).toHaveLength(0);
  });
});

describe('switch rows and mode marks (I5.5, I5.6)', () => {
  it('remove-all ends with a switch row', () => {
    const { root, btn } = make();
    fire(btn('remove-all'), 'contextmenu');
    const body = root.querySelector('.oac-menu__body')!;
    const kids = body.children as FakeElement[];
    const last = kids[kids.length - 1]!;
    expect(kids[kids.length - 2]!.classList.contains('oac-menu__sep')).toBe(true);
    expect(last.getAttribute('role')).toBe('menuitemcheckbox');
    expect(last.getAttribute('aria-checked')).toBe('false');
    expect(last.querySelector('.oac-menu__switch')).not.toBeNull();
    // A switch flips in place and leaves the list open.
    fire(last, 'click');
    expect(last.getAttribute('aria-checked')).toBe('true');
    expect(root.querySelector('.oac-menu')).not.toBeNull();
  });

  it('the magnet list switches snapping to indicators, and the choice is kept', () => {
    const { w, root, btn } = make();
    fire(btn('magnet-toggle'), 'contextmenu');
    const row = root.querySelectorAll('.oac-menu__row').find((r) => (r.textContent ?? '').startsWith('Snap to indicators'))!;
    expect(row.getAttribute('role')).toBe('menuitemcheckbox');
    expect(w.draw.magnetIndicators()).toBe(false);
    fire(row, 'click');
    expect(w.draw.magnetIndicators()).toBe(true);
    expect(row.getAttribute('aria-checked')).toBe('true');
  });

  it('modeMarks false shows no dot', () => {
    const on = make();
    expect((on.root.querySelector('.oac-rail') as FakeElement).classList.contains('oac-rail--plain-modes')).toBe(false);
    const off = make({ modeMarks: false });
    expect((off.root.querySelector('.oac-rail') as FakeElement).classList.contains('oac-rail--plain-modes')).toBe(true);
  });
});
