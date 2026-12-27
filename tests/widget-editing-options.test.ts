/**
 * The widget options for placing, editing and offering drawings reach the
 * parts that read them, and leave the widget as it was when absent.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Bar, ContextMenuEvent } from '../src/index';
import { createWidget, type Widget, type WidgetOptions } from '../src/widget/index';
import { ensureWindowGlobal, fakeContainer, fakeWidgetDocument, fire, type FakeElement } from './helpers/fake-dom-widget';

beforeAll(ensureWindowGlobal);

const T0 = 1700000100;
const bars: Bar[] = Array.from({ length: 60 }, (_, i) => ({
  time: T0 + i * 300,
  open: 100 + i,
  high: 102 + i,
  low: 99 + i,
  close: 101 + i,
  volume: 1000,
}));

const live: Widget[] = [];
afterEach(() => {
  vi.unstubAllGlobals();
  for (const w of live.splice(0)) if (!w.isDestroyed) w.destroy();
});

function makeEditingWidget(opts: WidgetOptions = {}): { w: Widget; root: FakeElement } {
  const doc = fakeWidgetDocument();
  const w = createWidget(fakeContainer(doc, 1000, 640) as unknown as HTMLElement, {
    document: doc as unknown as Document,
    persist: false,
    mobile: 'never',
    pixelRatio: () => 1,
    raf: {
      schedule: (cb: () => void) => {
        cb();
        return 1;
      },
      cancel: () => {},
    },
    ...opts,
  });
  w.chart.applySize(900, 560);
  w.series.setData(bars);
  live.push(w);
  const root = w.root as unknown as FakeElement;
  fire(root, 'pointerenter');
  return { w, root };
}

const rightClick = (w: Widget): void => {
  const e: ContextMenuEvent = {
    paneIndex: 0,
    point: { x: 120, y: 120 },
    price: 110,
    time: bars[10]!.time,
    index: 10,
    target: { kind: 'empty', id: null },
    preventDefault: () => {},
  };
  w.chart.emit('contextmenu', e);
};
const acts = (root: FakeElement): string[] => root.querySelectorAll('.oac-ctx [data-act]').map((r) => r.dataset.act!);

describe('contextMenuArrange', () => {
  it('shapes the right-click menu the widget opens', () => {
    const { w, root } = makeEditingWidget({
      contextMenuItems: () => [{ id: 'host-x', label: 'X' }],
      contextMenuArrange: (entries) =>
        entries.filter((e) => (e.kind === 'item' || e.kind === undefined ? ['chart-settings', 'host-x'].includes(e.id ?? '') : false)).reverse(),
    });
    rightClick(w);
    expect(acts(root)).toEqual(['host-x', 'chart-settings']);
  });

  it('absent, the menu is the built one', () => {
    const { w, root } = makeEditingWidget();
    rightClick(w);
    expect(acts(root).slice(-1)[0]).toBe('chart-settings');
    expect(acts(root)).toContain('chart-fit');
  });
});

describe('drawing rows only an arrange hook takes (H7.1, H8.3)', () => {
  const onDrawing = (w: Widget, id: string): void => {
    const e: ContextMenuEvent = {
      paneIndex: 0,
      point: { x: 120, y: 120 },
      price: 110,
      time: bars[10]!.time,
      index: 10,
      target: { kind: 'drawing', id: `draw:${id}` },
      preventDefault: () => {},
    };
    w.chart.emit('contextmenu', e);
  };
  const place = (w: Widget) =>
    w.draw.add({
      tool: 'trend-line',
      paneIndex: 0,
      style: {},
      points: [
        { time: bars[5]!.time, price: 105 },
        { time: bars[20]!.time, price: 120 },
      ],
    });

  it('the default menu stays as it was', () => {
    const { w, root } = makeEditingWidget();
    const d = place(w);
    w.draw.select(d.id);
    onDrawing(w, d.id);
    expect(acts(root)).not.toContain('draw-visibility');
    expect(acts(root)).not.toContain('draw-objects');
  });

  it('a hook sees the visibility submenu and the objects row; a preset writes units in one step', () => {
    let seen: string[] = [];
    const { w, root } = makeEditingWidget({
      contextMenuArrange: (entries) => {
        seen = entries.flatMap((e) => ('id' in e && e.id ? [e.id] : []));
        return entries;
      },
    });
    w.chart.setDataContext({ symbol: 'X', interval: '15m' });
    const d = place(w);
    w.draw.select(d.id);
    onDrawing(w, d.id);
    expect(seen).toEqual(expect.arrayContaining(['draw-visibility', 'draw-objects']));
    (root.querySelector('.oac-ctx [data-act="draw-visibility"]') as FakeElement).click();
    (root.querySelector('.oac-ctx [data-act="draw-visibility-current-and-above"]') as FakeElement).click();
    expect(w.draw.get(d.id)!.intervals).toEqual({ units: { tick: false, second: false, minute: { from: 15 } } });
    w.history!.undo();
    expect(w.draw.get(d.id)!.intervals).toBeUndefined();
  });
});

describe('drawing', () => {
  it('drawing options reach the controller', () => {
    const { w } = makeEditingWidget({ drawing: { historyLimit: 7, labelPlaceholder: 'Add text' } });
    const opts = (w.draw as unknown as { _opts: { historyLimit: number; labelPlaceholder?: string } })._opts;
    expect(opts.historyLimit).toBe(7);
    expect(opts.labelPlaceholder).toBe('Add text');
  });

  it('absent leaves the controller at its defaults', () => {
    const { w } = makeEditingWidget();
    const opts = (w.draw as unknown as { _opts: { historyLimit: number; labelPlaceholder?: string } })._opts;
    expect(opts.historyLimit).toBe(50);
    expect(opts.labelPlaceholder).toBeUndefined();
  });
});

describe('doubleClickOpensProperties', () => {
  it('opens properties when enabled, and not by default', () => {
    for (const on of [true, false]) {
      const { w, root } = makeEditingWidget(on ? { doubleClickOpensProperties: true } : {});
      const d = w.draw.add({
        tool: 'trend-line',
        paneIndex: 0,
        style: {},
        points: [
          { time: bars[5]!.time, price: 105 },
          { time: bars[20]!.time, price: 120 },
        ],
      });
      w.chart.emit('click', { id: `draw:${d.id}`, time: bars[10]!.time, price: 110, paneIndex: 0, point: { x: 1, y: 1 } });
      w.chart.emit('dblclick', { paneIndex: 0, x: 1, y: 1, handled: false });
      expect(root.querySelector('.oac-props') !== null).toBe(on);
    }
  });
});

describe('rightClickCancelsPlacement', () => {
  it('right-click during placement cancels and shows no menu', () => {
    const { w, root } = makeEditingWidget({ rightClickCancelsPlacement: true });
    w.draw.setTool('trend-line');
    rightClick(w);
    expect(w.draw.activeTool()).toBeNull();
    expect(acts(root)).toEqual([]);
    rightClick(w);
    expect(acts(root).length).toBeGreaterThan(0);
  });

  it('default unchanged: the menu opens over a placement', () => {
    const { w, root } = makeEditingWidget();
    w.draw.setTool('trend-line');
    rightClick(w);
    expect(w.draw.activeTool()).toBe('trend-line');
    expect(acts(root).length).toBeGreaterThan(0);
  });
});

describe('colorPicker', () => {
  it('reaches the floating toolbar picker', () => {
    const { w, root } = makeEditingWidget({ colorPicker: { palette: ['#010203', '#040506'], custom: false } });
    const d = w.draw.add({
      tool: 'trend-line',
      paneIndex: 0,
      style: {},
      points: [
        { time: bars[5]!.time, price: 105 },
        { time: bars[20]!.time, price: 120 },
      ],
    });
    w.draw.select(d.id);
    const trigger = root.querySelector('.oac-drawbar__color .oac-color__trigger') as FakeElement;
    expect(trigger).not.toBeNull();
    trigger.click();
    expect(root.querySelectorAll('.oac-color__palette button').length).toBe(2);
    expect(root.querySelector('.oac-color__custom')).toBeNull();
  });
});

describe('drawingProperties layout', () => {
  const open = (opts: WidgetOptions) => {
    const made = makeEditingWidget(opts);
    const d = made.w.draw.add({
      tool: 'trend-line',
      paneIndex: 0,
      style: { color: '#111111' },
      points: [
        { time: bars[5]!.time, price: 105 },
        { time: bars[20]!.time, price: 120 },
      ],
    });
    made.w.draw.select(d.id);
    made.w.chart.emit('drawing:dblclick', { id: d.id });
    return { ...made, d };
  };
  const buttonLabelled = (root: FakeElement, text: string): FakeElement =>
    root.querySelectorAll('.oac-props button').find((b) => b.textContent === text) as FakeElement;

  it('default = today: Done, the action row, the Style tab', () => {
    const { root } = open({ doubleClickOpensProperties: true });
    expect(buttonLabelled(root, 'Done')).toBeDefined();
    expect((root.querySelector('.oac-props__tools') as FakeElement).hidden).toBe(false);
  });

  it('Cancel restores every edited field, and leaves no undo step', () => {
    const { w, root, d } = open({ doubleClickOpensProperties: true, drawingProperties: { footer: 'ok-cancel', actionsRow: false } });
    expect((root.querySelector('.oac-props__tools') as FakeElement).hidden).toBe(true);
    const canUndo = w.history?.canUndo() ?? false;
    w.draw.update(d.id, { style: { color: '#ff0000', lineWidth: 4 } });
    w.draw.update(d.id, { style: { lineStyle: 'dashed' } });
    buttonLabelled(root, 'Cancel').click();
    expect(w.draw.get(d.id)!.style.color).toBe('#111111');
    expect(w.draw.get(d.id)!.style.lineWidth).toBeUndefined();
    expect(w.draw.get(d.id)!.style.lineStyle).toBeUndefined();
    expect(w.draw.get(d.id)!.text).toBeUndefined();
    expect(w.history?.canUndo() ?? false).toBe(canUndo);
  });

  it('Cancel takes a label typed meanwhile away, and the drawing still paints', () => {
    const { w, root, d } = open({ doubleClickOpensProperties: true, drawingProperties: { footer: 'ok-cancel' } });
    const reported: unknown[] = [];
    vi.stubGlobal('reportError', (error: unknown) => reported.push(error));
    w.draw.update(d.id, { text: { value: 'Support' } });
    buttonLabelled(root, 'Cancel').click();
    expect(w.draw.get(d.id)!.text).toBeUndefined();
    // A primitive that throws while painting is reported, not thrown.
    expect(reported).toEqual([]);
  });

  it('Ok records one undo step', () => {
    const { w, root, d } = open({ doubleClickOpensProperties: true, drawingProperties: { footer: 'ok-cancel' } });
    w.draw.update(d.id, { style: { color: '#ff0000' } });
    w.draw.update(d.id, { style: { lineWidth: 4 } });
    buttonLabelled(root, 'OK').click();
    expect(w.draw.get(d.id)!.style.color).toBe('#ff0000');
    w.history!.undo();
    expect(w.draw.get(d.id)!.style.color).toBe('#111111');
    expect(w.draw.get(d.id)!.style.lineWidth).toBeUndefined();
  });

  it('last tab remembered', () => {
    const first = open({ doubleClickOpensProperties: true, drawingProperties: { rememberTab: true } });
    const coordTab = first.root.querySelectorAll('[role="tab"]').find((t) => t.textContent.includes('Coordinates')) as FakeElement;
    coordTab.click();
    buttonLabelled(first.root, 'Done').click();
    first.w.chart.emit('drawing:dblclick', { id: first.d.id });
    const selected = first.root.querySelectorAll('[role="tab"]').find((t) => t.getAttribute('aria-selected') === 'true') as FakeElement;
    expect(selected.textContent).toContain('Coordinates');
  });

  const tabNamed = (root: FakeElement, text: string): FakeElement =>
    root.querySelectorAll('.oac-props [role="tab"]').find((t) => t.textContent.includes(text)) as FakeElement;
  const shownKeys = (root: FakeElement): string[] =>
    root
      .querySelectorAll('.oac-props .oac-props__pane')
      .filter((p) => !p.hidden)
      .flatMap((p) => p.querySelectorAll('[data-key]').map((r) => r.dataset.key!));

  it('tabs split fields by group, a tab without groups taking the rest', () => {
    const { root } = open({
      doubleClickOpensProperties: true,
      drawingProperties: {
        tabs: [
          { id: 'style', label: 'Format', kind: 'fields', groups: ['line', 'behavior'] },
          { id: 'text', label: 'Text', kind: 'fields' },
          { id: 'coords', label: 'Points', kind: 'coordinates' },
        ],
      },
    });
    expect(root.querySelectorAll('.oac-props [role="tab"]').map((t) => t.textContent)).toEqual(['Format', 'Text', 'Points']);
    expect(shownKeys(root)).toContain('style.color');
    expect(shownKeys(root)).not.toContain('text.value');
    tabNamed(root, 'Text').click();
    expect(shownKeys(root)).toContain('text.value');
    expect(shownKeys(root)).not.toContain('style.color');
    tabNamed(root, 'Points').click();
    expect(shownKeys(root)).toEqual([]);
    expect((root.querySelector('.oac-props__anchors') as FakeElement).hidden).toBe(false);
  });

  it('a fields tab with no field for the selection is left out', () => {
    const { root } = open({
      doubleClickOpensProperties: true,
      drawingProperties: {
        tabs: [
          { id: 'style', label: 'Format', kind: 'fields', groups: ['line'] },
          { id: 'levels', label: 'Levels', kind: 'fields', groups: ['levels'] },
        ],
      },
    });
    expect(root.querySelectorAll('.oac-props [role="tab"]').map((t) => t.textContent)).toEqual(['Format']);
  });

  it('center placement is draggable by its title', () => {
    const { root } = open({ doubleClickOpensProperties: true, drawingProperties: { placement: 'center' } });
    const panel = root.querySelector('.oac-props') as FakeElement;
    const head = panel.querySelector('.oac-dialog__head') as FakeElement;
    root.rect = { left: 0, top: 0, width: 1000, height: 640 };
    fire(head, 'pointerdown', { clientX: 400, clientY: 100, button: 0, buttons: 1 });
    fire(head, 'pointermove', { clientX: 450, clientY: 140, buttons: 1 });
    fire(head, 'pointerup', { clientX: 450, clientY: 140 });
    // As every centred dialog moves: an offset on the spot it was placed at.
    expect(panel.style.translate).toBe('50px 40px');
  });

  it('rename writes props.name and the title follows', () => {
    const { w, root, d } = open({ doubleClickOpensProperties: true, drawingProperties: { rename: true } });
    const pencil = root.querySelector('.oac-props [data-act="rename"]') as FakeElement;
    expect(pencil).not.toBeNull();
    pencil.click();
    const input = root.querySelector('.oac-props input.oac-props__name') as FakeElement;
    input.value = 'Support';
    fire(input, 'keydown', { key: 'Enter' });
    expect((w.draw.get(d.id)!.props as { name?: string }).name).toBe('Support');
    expect((root.querySelector('.oac-props .oac-dialog__title') as FakeElement).textContent).toBe('Support');
    // Off by default.
    expect(open({ doubleClickOpensProperties: true }).root.querySelector('.oac-props [data-act="rename"]')).toBeNull();
  });
});
