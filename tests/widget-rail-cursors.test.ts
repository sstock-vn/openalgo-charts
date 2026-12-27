/**
 * The cursor as a group (`RailOptions.cursors`): a cross, a dot, a plain arrow
 * with no crosshair lines, the presenter's ring, and the eraser.
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Bar } from '../src/index';
import { createWidget, type Widget, type WidgetOptions } from '../src/widget/index';
import { ensureWindowGlobal, fakeContainer, fakeWidgetDocument, fire, type FakeDocument, type FakeElement } from './helpers/fake-dom-widget';

beforeAll(ensureWindowGlobal);

const T0 = 1_700_000_000;
const bars = (n = 40): Bar[] => Array.from({ length: n }, (_, i) => ({ time: T0 + i * 60, open: 99, high: 102, low: 98, close: 100 }));
const live: Widget[] = [];
afterEach(() => {
  for (const w of live.splice(0)) if (!w.isDestroyed) w.destroy();
});

function make(rail: WidgetOptions['rail'] = { cursors: true }): {
  w: Widget;
  doc: FakeDocument;
  root: FakeElement;
  chartEl: FakeElement;
  pick(label: string): void;
} {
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
    rail,
  });
  w.chart.applySize(800, 600);
  w.series.setData(bars());
  live.push(w);
  const root = w.root as unknown as FakeElement;
  const chartEl = root.querySelector('.oac-chart') as FakeElement;
  chartEl.rect = { left: 0, top: 0, width: 800, height: 600 };
  const pick = (label: string): void => {
    fire(root.querySelector('.oac-rail__btn--cursors')!, 'contextmenu');
    const row = root.querySelectorAll('.oac-menu__row').find((r) => (r.textContent ?? '').trim() === label);
    if (row === undefined) throw new Error(`no row ${label}`);
    fire(row, 'click');
  };
  return { w, doc, root, chartEl, pick };
}

const pointerCursor = (el: FakeElement, name = '--oac-pointer-cursor'): string =>
  (el.style as unknown as { getPropertyValue(n: string): string }).getPropertyValue(name);

describe('rail cursors', () => {
  it('keeps the single cursor button without the option', () => {
    const { root } = make({});
    expect(root.querySelector('.oac-rail__btn--cursors')).toBeNull();
  });

  it('lists the four pointers and the eraser', () => {
    const { root } = make();
    fire(root.querySelector('.oac-rail__btn--cursors')!, 'contextmenu');
    expect(root.querySelectorAll('.oac-menu__row').map((r) => (r.textContent ?? '').trim())).toEqual([
      'Cross',
      'Dot',
      'Arrow',
      'Demonstration',
      'Eraser',
    ]);
  });

  it('drops the crosshair lines for the arrow and brings them back for the dot', () => {
    const { w, chartEl, pick } = make();
    expect(w.chart.canvasOptions().crosshair?.lines).toBe(true);
    pick('Arrow');
    expect(w.chart.canvasOptions().crosshair?.lines).toBe(false);
    expect(pointerCursor(chartEl)).toBe('default');
    pick('Dot');
    expect(w.chart.canvasOptions().crosshair?.lines).toBe(true);
    expect(pointerCursor(chartEl)).toContain('data:image/svg+xml');
  });

  it('picks the eraser, shows it on the face, and the face goes back to the pointer', () => {
    const { w, root, chartEl, pick } = make();
    w.draw.setTool('trend-line');
    pick('Eraser');
    expect(w.draw.erasing()).toBe(true);
    expect(w.draw.activeTool()).toBeNull();
    const face = root.querySelector('.oac-rail__btn--cursors')!;
    expect(face.dataset.glyph).toBe('eraser');
    expect(pointerCursor(chartEl, '--oac-tool-cursor')).toContain('data:image/svg+xml');
    fire(face, 'click');
    expect(w.draw.erasing()).toBe(false);
    expect(face.dataset.glyph).toBe('crosshair');
  });

  it('rings the pointer while it is pressed in the presenter mode', () => {
    const { doc, chartEl, pick } = make();
    pick('Demonstration');
    fire(chartEl, 'pointerdown', { button: 0, clientX: 300, clientY: 200 });
    const ring = chartEl.querySelector('.oac-presenter');
    expect(ring).not.toBeNull();
    expect(ring!.style.left).toBe('300px');
    fire(doc, 'pointerup', { clientX: 300, clientY: 200 });
    expect(chartEl.querySelector('.oac-presenter')).toBeNull();
  });
});
