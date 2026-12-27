/**
 * The look of a rail group's list is the host's to size (`rail.flyout`), and
 * shortcuts can read as key symbols (`chordStyle: 'symbols'`), as menus on a
 * Mac write them. Without either, nothing changes.
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Bar } from '../src/index';
import { WIDGET_CSS } from '../src/widget/styles';
import { createWidget, formatKeyCombo, type RailOptions, type Widget, type WidgetOptions } from '../src/widget/index';
import { ensureWindowGlobal, fakeContainer, fakeWidgetDocument, fire, type FakeElement } from './helpers/fake-dom-widget';

beforeAll(ensureWindowGlobal);

const T0 = 1_700_000_000;
const bars = (n = 30): Bar[] => Array.from({ length: n }, (_, i) => ({ time: T0 + i * 86400, open: 99, high: 102, low: 98, close: 100 }));
const live: Widget[] = [];
afterEach(() => {
  for (const w of live.splice(0)) if (!w.isDestroyed) w.destroy();
});

function openLines(rail: RailOptions | undefined, extra: WidgetOptions = {}): FakeElement {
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
    ...(rail === undefined ? {} : { rail }),
    ...extra,
  });
  w.chart.applySize(800, 600);
  w.series.setData(bars());
  live.push(w);
  const root = w.root as unknown as FakeElement;
  fire(root.querySelector('.oac-rail__group[data-group="lines"] .oac-rail__chev') ?? root.querySelector('.oac-rail__group')!, 'contextmenu');
  const fly = root.querySelector('.oac-fly');
  if (fly === null) throw new Error('no flyout');
  return fly;
}

const prop = (el: FakeElement, name: string): string => (el.style as unknown as { getPropertyValue(n: string): string }).getPropertyValue(name);

describe('rail flyout style', () => {
  it('sets nothing on the list by default', () => {
    const fly = openLines(undefined);
    expect(prop(fly, '--oac-fly-row-h')).toBe('');
    expect(fly.className).not.toContain('oac-fly--rules');
  });

  it('sizes the list and its rows from rail.flyout, and colours the armed row', () => {
    const fly = openLines({
      flyout: {
        rowHeight: 40,
        fontSize: 14,
        padding: 0,
        rowPadding: 12,
        rowRadius: 0,
        glyph: 28,
        maxWidth: 400,
        headRules: true,
        activeBackground: '#131722',
        activeColor: '#ffffff',
      },
    });
    expect(prop(fly, '--oac-fly-row-h')).toBe('40px');
    expect(prop(fly, '--oac-fly-font')).toBe('14px');
    expect(prop(fly, '--oac-fly-pad')).toBe('0px');
    expect(prop(fly, '--oac-fly-row-pad')).toBe('12px');
    expect(prop(fly, '--oac-fly-row-r')).toBe('0px');
    expect(prop(fly, '--oac-fly-glyph')).toBe('28px');
    expect(prop(fly, '--oac-fly-max-w')).toBe('400px');
    expect(prop(fly, '--oac-fly-on-bg')).toBe('#131722');
    expect(prop(fly, '--oac-fly-on-tx')).toBe('#ffffff');
    expect(fly.className).toContain('oac-fly--rules');
  });

  it('writes shortcuts as key symbols when asked, on a Mac and elsewhere', () => {
    expect(formatKeyCombo('Alt+T', true)).toBe('Opt+T');
    expect(formatKeyCombo('Alt+T', true, 'symbols')).toBe('⌥ T');
    expect(formatKeyCombo('Alt+Shift+R', true, 'symbols')).toBe('⌥ ⇧ R');
    expect(formatKeyCombo('Mod+Z', true, 'symbols')).toBe('⌘ Z');
    expect(formatKeyCombo('Alt+T', false, 'symbols')).toBe('Alt + T');
  });

  it('shows the chord a host names for a tool whose key does something else than arm it', () => {
    const fly = openLines({ chords: { ray: 'Alt+Shift+Y' } }, { chordStyle: 'symbols' });
    const row = fly.querySelector('.oac-fly__row[data-tool="ray"]')!;
    expect(row.querySelector('.oac-fly__chord')!.textContent).toMatch(/^(Alt \+ Shift \+ Y|⌥ ⇧ Y)$/);
  });

  it('shows the flyout chords in that style when the widget is built with it', () => {
    const fly = openLines(undefined, { chordStyle: 'symbols' });
    const chords = fly
      .querySelectorAll('.oac-fly__chord')
      .map((el) => el.textContent)
      .filter(Boolean);
    expect(chords.length).toBeGreaterThan(0);
    for (const c of chords) expect(c).not.toContain('+T');
  });

  it('a group width wins over maxWidth', () => {
    const fly = openLines({
      flyout: { maxWidth: 400 },
      groups: [{ id: 'lines', title: 'Lines', width: 292, items: [{ tool: 'trend-line' }, { tool: 'ray' }] }],
    });
    expect(prop(fly, '--oac-fly-w')).toBe('292px');
    expect(WIDGET_CSS).toMatch(/\.oac-fly \{[^}]*width: var\(--oac-fly-w, auto\)/);
  });

  it('dresses the list from rail.flyout: radius, shadow, border, background', () => {
    const fly = openLines({ flyout: { radius: 6, shadow: '0 2px 4px rgba(0,0,0,.2)', border: 'none', background: '#fff' } });
    expect(prop(fly, '--oac-fly-r')).toBe('6px');
    expect(prop(fly, '--oac-fly-shadow')).toBe('0 2px 4px rgba(0,0,0,.2)');
    expect(prop(fly, '--oac-fly-bd')).toBe('none');
    expect(prop(fly, '--oac-fly-bg')).toBe('#fff');
  });
});

describe('rail flyout offsets', () => {
  /** Opens the lines list beside its button, the rail 52 px wide and the button 300 px down. */
  function placed(flyout: RailOptions['flyout'], top = 300): FakeElement {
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
      ...(flyout === undefined ? {} : { rail: { flyout } }),
    });
    w.chart.applySize(800, 600);
    w.series.setData(bars());
    live.push(w);
    const root = w.root as unknown as FakeElement;
    root.rect = { left: 0, top: 0, width: 800, height: 600 };
    (root.querySelector('.oac-rail') as FakeElement).rect = { left: 0, top: 0, width: 52, height: 600 };
    const btn = root.querySelector('.oac-rail__group[data-group="lines"]') as FakeElement;
    btn.rect = { left: 7, top, width: 38, height: 38 };
    fire(btn, 'contextmenu');
    return root.querySelector('.oac-fly') as FakeElement;
  }
  const at = (fly: FakeElement): { left: number; top: number } => ({
    left: Number.parseFloat(fly.style.left as string),
    top: Number.parseFloat(fly.style.top as string),
  });

  it('sits 6 px off the rail, its top on the button, by default', () => {
    expect(at(placed(undefined))).toEqual({ left: 58, top: 300 });
  });

  it('offset 0 sits flush with the rail', () => {
    expect(at(placed({ offset: 0 })).left).toBe(52);
  });

  it('offsetY -6 lifts it, then the chart clamps it', () => {
    expect(at(placed({ offsetY: -6 })).top).toBe(294);
    expect(at(placed({ offsetY: -6 }, 4)).top).toBe(8);
  });
});
