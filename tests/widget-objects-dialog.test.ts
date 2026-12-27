/**
 * `WidgetOptions.objectsList`: the objects list as a floating dialog with
 * compact rows, or the panel with card rows as
 * before.
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Bar } from '../src/index';
import { createWidget, type Widget, type WidgetOptions } from '../src/widget/index';
import { WIDGET_CSS } from '../src/widget/styles';
import { OBJECTS_PANEL_CSS } from '../src/widget/objects-panel';
import { ensureWindowGlobal, fakeContainer, fakeWidgetDocument, fire, type FakeElement } from './helpers/fake-dom-widget';

beforeAll(ensureWindowGlobal);

const T0 = 1_700_000_000;
const bars: Bar[] = Array.from({ length: 30 }, (_, i) => ({ time: T0 + i * 86400, open: 99, high: 102, low: 98, close: 100 }));
const live: Widget[] = [];
afterEach(() => {
  for (const w of live.splice(0)) if (!w.isDestroyed) w.destroy();
});

function make(extra: Partial<WidgetOptions> = {}) {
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
    ...extra,
  });
  w.chart.applySize(800, 600);
  w.series.setData(bars);
  live.push(w);
  const root = w.root as unknown as FakeElement;
  const id = w.draw.add({
    tool: 'trend-line',
    paneIndex: 0,
    style: {},
    props: { name: 'Breakout' },
    points: [
      { time: T0 + 2 * 86400, price: 99 },
      { time: T0 + 9 * 86400, price: 101 },
    ],
  }).id;
  w.draw.select(null);
  const row = (): FakeElement => root.querySelector(`[data-object-id="drawing:${id}"]`) as FakeElement;
  return { w, root, id, row };
}

describe('objects list dialog', () => {
  it('dialog form opens centred', () => {
    const { w, root } = make({ objectsList: { form: 'dialog', rows: 'compact' } });
    expect(w.openObjects()).toBe(true);
    const dlg = root.querySelector('.oac-objects--dialog') as FakeElement;
    expect(dlg).not.toBeNull();
    expect(dlg.classList.contains('oac-dialog')).toBe(true);
    expect(dlg.hasAttribute('aria-modal')).toBe(false);
    expect(root.querySelector('.oac-scrim')).toBeNull();
    const head = dlg.querySelector('.oac-dialog__head') as FakeElement;
    expect(head.querySelector('[data-action="create-group"]')).not.toBeNull();
    expect((dlg.querySelector('.oac-dialog__foot') as FakeElement).hidden).toBe(true);
  });

  it('compact row shows actions on hover only', () => {
    const { w, row } = make({ objectsList: { form: 'dialog', rows: 'compact' } });
    w.openObjects();
    const r = row();
    expect(r.querySelector('.oac-objects__name')!.textContent).toBe('Breakout');
    expect((r.querySelector('.oac-objects__glyph') as FakeElement).innerHTML).toContain('<svg');
    const actions = r.querySelectorAll('.oac-objects__actions [data-action]').map((b) => (b as FakeElement).dataset.action);
    expect(actions).toEqual(['lock', 'visibility', 'remove']);
    // Hidden until the row is hovered or holds focus.
    const css = WIDGET_CSS + OBJECTS_PANEL_CSS;
    expect(css).toContain('.oac-objects-content--compact .oac-objects__actions { flex-wrap: nowrap; visibility: hidden; }');
    expect(css).toContain(
      '.oac-objects-content--compact .oac-objects__row:is(:hover, :focus-within) > .oac-objects__actions { visibility: visible; }',
    );
  });

  it('click selects the drawing', () => {
    const { w, id, row } = make({ objectsList: { form: 'dialog', rows: 'compact' } });
    w.openObjects();
    fire(row().querySelector('.oac-objects__summary') as FakeElement, 'click');
    expect(w.draw.selection()).toEqual([id]);
  });

  it('create group in the head groups the selection', () => {
    const { w, root, id } = make({ objectsList: { form: 'dialog', rows: 'compact' } });
    w.openObjects();
    w.draw.select(id);
    fire(root.querySelector('.oac-objects--dialog [data-action="create-group"]') as FakeElement, 'click');
    expect(w.objects.list().some((o) => o.kind === 'group')).toBe(true);
  });

  it('defaults unchanged', () => {
    const { w, root, row } = make({ panels: false });
    w.openObjects();
    expect(root.querySelector('.oac-objects--dialog')).toBeNull();
    expect(root.querySelector('.oac-objects-content--compact')).toBeNull();
    expect(row().querySelector('.oac-objects__meta')!.textContent).toContain('Drawing');
    expect(row().querySelector('[data-action="settings"]')).not.toBeNull();
  });
});
