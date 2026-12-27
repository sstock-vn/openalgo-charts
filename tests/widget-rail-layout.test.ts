/**
 * A host lays the rail out itself: its own groups (`rail.groups`), its own
 * order for the block under them (`rail.controls`, with tool buttons, a spacer
 * and the objects list), and its own sizes (`rail.metrics`). Without them the
 * rail is the built-in one, control for control.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Bar } from '../src/index';
import { WIDGET_CSS } from '../src/widget/styles';
import { createWidget, type RailOptions, type Widget, type WidgetOptions } from '../src/widget/index';
import { ensureWindowGlobal, fakeContainer, fakeWidgetDocument, fire, type FakeElement } from './helpers/fake-dom-widget';

beforeAll(ensureWindowGlobal);

const DAY = 86400;
const T0 = 1700000000;
const bars = (n: number): Bar[] =>
  Array.from({ length: n }, (_, i) => ({ time: T0 + i * DAY, open: 99, high: 102, low: 98, close: 100, volume: 1000 }));

const live: Widget[] = [];
afterEach(() => {
  for (const w of live.splice(0)) if (!w.isDestroyed) w.destroy();
});

function make(rail: RailOptions | undefined, extra: WidgetOptions = {}) {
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
  w.series.setData(bars(30));
  live.push(w);
  const el = (w.root as unknown as FakeElement).querySelector('.oac-rail') as FakeElement;
  return { w, rail: el };
}

/** The block under the groups, as names: a control's glyph, a tool's id, or the separator and spacer. */
function controls(rail: FakeElement): string[] {
  const box = rail.querySelector('.oac-rail__ctl') as FakeElement;
  return box.children.map((el) => {
    if (el.className.includes('oac-rail__sep')) return '|';
    if (el.className.includes('oac-rail__spacer')) return '~';
    if (el.dataset.tools) return `tool:${el.dataset.tools}`;
    return el.dataset.control ?? '?';
  });
}

describe('rail layout', () => {
  it('keeps the built-in groups and controls when the host passes none', () => {
    const { rail } = make(undefined);
    expect(controls(rail)).toEqual(['magnet', 'stay', '|', 'lock', 'hide', 'delete', '|', 'undo', 'redo', '|', 'collapse']);
    expect(rail.querySelector('.oac-rail__ctl')!.className).not.toContain('oac-rail__ctl--flow');
  });

  it('builds the host groups in the host order, each a button with its tools', () => {
    const { rail } = make({
      groups: [
        { id: 'b', title: 'B', items: [{ head: 'B' }, { tool: 'fib-retracement' }] },
        { id: 'a', title: 'A', items: [{ tool: 'trend-line' }, { tool: 'ray' }, { tool: 'no-such-tool' }] },
        { id: 'empty', title: 'Empty', items: [{ tool: 'no-such-tool' }] },
      ],
    });
    const groups = rail.querySelectorAll('.oac-rail__group');
    expect(groups.map((b) => b.dataset.group)).toEqual(['b', 'a']);
    expect(groups[1]!.dataset.tools).toBe('trend-line,ray');
  });

  it('lays the controls out in the host order, with tool buttons, a spacer and the objects list', () => {
    const onObjects = vi.fn();
    const { w, rail } = make({ controls: [{ tool: 'measure' }, '|', 'magnet', 'stay', 'lock', 'hide', '|', 'delete', '~', 'objects'], onObjects });
    expect(controls(rail)).toEqual(['tool:measure', '|', 'magnet', 'stay', 'lock', 'hide', '|', 'delete', '~', 'objects']);
    expect(rail.querySelector('.oac-rail__ctl')!.className).toContain('oac-rail__ctl--flow');
    fire(rail.querySelector('[data-control="objects"]')!, 'click');
    expect(onObjects).toHaveBeenCalledOnce();
    const measure = rail.querySelector('.oac-rail__ctl [data-tools="measure"]')!;
    fire(measure, 'click');
    expect(w.draw.activeTool()).toBe('measure');
    expect(measure.getAttribute('aria-pressed')).toBe('true');
  });

  it('names a tool button by its own label, leaving the tool list wording alone', () => {
    const { rail } = make({ controls: [{ tool: 'measure', label: 'Quick ruler' }, { tool: 'trend-line' }] });
    expect(rail.querySelector('.oac-rail__ctl [data-tools="measure"]')!.getAttribute('aria-label')).toBe('Quick ruler');
    expect(rail.querySelector('.oac-rail__ctl [data-tools="trend-line"]')!.getAttribute('aria-label')).toBe('Trend Line');
    // Only that one button takes the label: the group buttons keep the tool's own name.
    expect([...rail.querySelectorAll('button')].filter((b) => b.getAttribute('aria-label') === 'Quick ruler')).toHaveLength(1);
  });

  it('a ruler control arms the temporary ruler, not the measure shape', () => {
    const { w, rail } = make({ controls: [{ tool: 'measure', label: 'Quick ruler', ruler: true }] });
    const b = rail.querySelector('.oac-rail__ctl [data-ruler="measure"]')!;
    expect(b.getAttribute('aria-label')).toBe('Quick ruler');
    fire(b, 'click');
    expect(w.draw.ruling()).toBe(true);
    expect(w.draw.activeTool()).toBeNull();
    expect(b.getAttribute('aria-pressed')).toBe('true');
    w.draw.setRuler(false);
    expect(b.getAttribute('aria-pressed')).toBe('false');
  });

  it('leaves out a tool button the registry lacks', () => {
    const { rail } = make({ controls: ['magnet', { tool: 'no-such-tool' }] });
    expect(controls(rail)).toEqual(['magnet']);
  });

  it('opens the widget objects list from the button by default', () => {
    const { w, rail } = make({ controls: ['objects'] });
    const open = vi.spyOn(w, 'openObjects');
    fire(rail.querySelector('[data-control="objects"]')!, 'click');
    expect(open).toHaveBeenCalledOnce();
  });

  it('sizes the rail, its buttons and its glyphs from the host metrics', () => {
    const { rail } = make({ metrics: { width: 52, buttonWidth: 44, buttonHeight: 38, glyph: 28 } });
    const style = rail.style as unknown as { getPropertyValue(name: string): string };
    expect(style.getPropertyValue('--oac-rail-w')).toBe('52px');
    expect(style.getPropertyValue('--oac-rail-btn-w')).toBe('44px');
    expect(style.getPropertyValue('--oac-rail-btn-h')).toBe('38px');
    expect(style.getPropertyValue('--oac-rail-glyph')).toBe('28px');
  });
});

describe('rail look', () => {
  const prop = (el: FakeElement, name: string): string => (el.style as unknown as { getPropertyValue(n: string): string }).getPropertyValue(name);

  it('sets nothing by default, and keeps the corner arrow and the rule under the cursor', () => {
    const { rail } = make(undefined);
    expect(prop(rail, '--oac-rail-bg')).toBe('');
    expect(rail.className).not.toContain('oac-rail--strip');
    expect(rail.className).not.toContain('oac-rail--flat');
    expect(rail.querySelector('.oac-rail__sep--cursor')).not.toBeNull();
  });

  it("look sets the rail's custom properties", () => {
    const { rail } = make({ look: { background: '#ffffff', activeBackground: '#f0f3fa', activeColor: '#131722', activeBorder: 'transparent' } });
    expect(prop(rail, '--oac-rail-bg')).toBe('#ffffff');
    expect(prop(rail, '--oac-rail-on-bg')).toBe('#f0f3fa');
    expect(prop(rail, '--oac-rail-on-tx')).toBe('#131722');
    expect(prop(rail, '--oac-rail-on-bd')).toBe('transparent');
    expect(WIDGET_CSS).toContain('background: var(--oac-rail-on-bg,');
  });

  it('look.hoverBackground colours a button under the pointer', () => {
    const { rail } = make({ look: { hoverBackground: '#f0f3fa' } });
    expect(prop(rail, '--oac-rail-hover-bg')).toBe('#f0f3fa');
    expect(WIDGET_CSS).toMatch(/\.oac-rail__btn:hover \{ background: var\(--oac-rail-hover-bg, /);
  });

  it('cursorSeparator false drops the rule', () => {
    const { rail } = make({ look: { cursorSeparator: false } });
    expect(rail.className).toContain('oac-rail--flat');
    expect(WIDGET_CSS).toMatch(/\.oac-rail--flat > \.oac-rail__sep--cursor \{ display: none; \}/);
  });

  it('hover-strip shows only on hover and flips while open', () => {
    const { rail } = make({ flyoutArrow: 'hover-strip' });
    expect(rail.className).toContain('oac-rail--strip');
    // No corner notch at rest; a strip down the right edge that shows on hover, its chevron turned while the list is open.
    expect(WIDGET_CSS).toMatch(/\.oac-rail--strip \.oac-rail__group::before \{ content: none; \}/);
    expect(WIDGET_CSS).toMatch(/\.oac-rail--strip \.oac-rail__chev \{[^}]*width: 11px; height: 34px;/);
    expect(WIDGET_CSS).toMatch(/\.oac-rail--strip \.oac-rail__btn\[aria-expanded="true"\] \.oac-rail__chev > svg \{ transform: rotate\(180deg\); \}/);
  });
});
