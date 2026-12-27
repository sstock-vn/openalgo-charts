/**
 * Editing a shape's label in place: a second click on a selected line or box
 * opens the inline editor where its label sits (turned along a line), and a
 * selected shape with no label can show a dimmed placeholder there.
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Bar } from '../src/index';
import { createWidget, type Widget, type WidgetOptions } from '../src/widget/index';
import { DrawingLayer, registerBuiltinDrawingTools } from '../src/draw/index';
import type { Drawing } from '../src/draw/types';
import type { PrimitiveRenderContext } from '../src/primitives/primitive';
import { darkTheme } from '../src/theme';
import { makeCtx } from './helpers/fake-ctx';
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
  for (const w of live.splice(0)) if (!w.isDestroyed) w.destroy();
});

function make(opts: WidgetOptions = {}): { w: Widget; root: FakeElement } {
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

const trend = (w: Widget): string =>
  w.draw.add({
    tool: 'trend-line',
    paneIndex: 0,
    style: {},
    points: [
      { time: bars[10]!.time, price: 110 },
      { time: bars[30]!.time, price: 130 },
    ],
  }).id;

const click = (w: Widget, id: string): void => {
  w.chart.emit('click', { id: `draw:${id}`, time: bars[20]!.time, price: 120, paneIndex: 0, point: { x: 300, y: 200 } });
};

const editor = (root: FakeElement): FakeElement | null => root.querySelector('.oac-textedit');

describe('clickSelectedEditsText', () => {
  it('second click on a selected trend line opens the editor along it', async () => {
    const { w, root } = make({ clickSelectedEditsText: true });
    const id = trend(w);
    click(w, id);
    await Promise.resolve();
    click(w, id);
    const box = editor(root)!;
    expect(box).not.toBeNull();
    expect(box.style.transform).toMatch(/^rotate\(-?[0-9.]+rad\)$/);
    expect(box.style.transform).not.toBe('rotate(0rad)');
    box.textContent = 'Support';
    fire(box, 'blur');
    expect(w.draw.get(id)?.text?.value).toBe('Support');
  });

  it('first click only selects', () => {
    const { w, root } = make({ clickSelectedEditsText: true });
    const id = trend(w);
    click(w, id);
    expect(w.draw.selection()).toEqual([id]);
    expect(editor(root)).toBeNull();
  });

  it('a drawing selected by the host opens on its first click', async () => {
    const { w, root } = make({ clickSelectedEditsText: true });
    const id = trend(w);
    w.draw.select(id);
    await Promise.resolve();
    click(w, id);
    expect(editor(root)).not.toBeNull();
  });

  it('a text drawing opens its content editor instead', async () => {
    const { w, root } = make({ clickSelectedEditsText: true });
    const id = w.draw.add({ tool: 'text', paneIndex: 0, style: {}, points: [{ time: bars[20]!.time, price: 120 }], text: { value: 'Note' } }).id;
    click(w, id);
    await Promise.resolve();
    click(w, id);
    expect(editor(root)?.textContent).toBe('Note');
    expect(editor(root)?.style.transform ?? '').toBe('');
  });

  it('off by default', async () => {
    const { w, root } = make();
    const id = trend(w);
    click(w, id);
    await Promise.resolve();
    click(w, id);
    expect(editor(root)).toBeNull();
  });
});

describe('labelPlaceholder', () => {
  const rc = {
    plotWidth: 800,
    plotHeight: 500,
    priceAxisWidth: 64,
    dpr: 1,
    theme: darkTheme,
    timeScale: { indexToX: (i: number) => i },
    priceScale: { priceToY: (p: number) => p, format: (p: number) => p.toFixed(2) },
    dataLayer: { timeToIndexFloat: (t: number) => t },
  } as unknown as PrimitiveRenderContext;
  const line = (text?: string): Drawing => ({
    id: 'l',
    tool: 'trend-line',
    paneIndex: 0,
    zIndex: 0,
    style: {},
    points: [
      { time: 100, price: 100 },
      { time: 300, price: 300 },
    ],
    ...(text === undefined ? {} : { text: { value: text } }),
  });
  const texts = (d: Drawing, selected: boolean, placeholder: string | undefined): string[] => {
    registerBuiltinDrawingTools();
    const layer = new DrawingLayer();
    layer.setDrawings([d]);
    layer.setLabelPlaceholder(placeholder);
    if (selected) layer.setSelected([d.id]);
    const { ctx, rec } = makeCtx();
    layer.draw(ctx, rc);
    return rec.ops.filter((o) => o.type === 'fillText').map((o) => o.text ?? '');
  };

  it('placeholder painted only while selected and empty', () => {
    expect(texts(line(), true, 'Add text')).toEqual(['Add text']);
    expect(texts(line(), false, 'Add text')).toEqual([]);
    expect(texts(line('Real'), true, 'Add text')).toEqual(['Real']);
    expect(texts(line(), true, undefined)).toEqual([]);
  });

  it('the controller hands labelPlaceholder to every layer, and setOptions changes it', () => {
    const { w } = make();
    trend(w);
    w.draw.setOptions({ labelPlaceholder: 'Add text' });
    const layers = (w.draw as unknown as { _layerSet: { _allLayers(): DrawingLayer[] } })._layerSet._allLayers();
    expect(layers.length).toBeGreaterThan(0);
    expect(layers.every((l) => (l as unknown as { _placeholder?: string })._placeholder === 'Add text')).toBe(true);
  });
});
