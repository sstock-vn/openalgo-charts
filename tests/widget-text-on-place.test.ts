/**
 * `editTextOnPlace`: placing a drawing whose text is its content (the text
 * tool, a note) opens the inline editor on it at once, empty, with a
 * placeholder, rather than leaving the tool's stand-in word on the chart for a
 * settings dialog to replace.
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Bar } from '../src/index';
import { createWidget, type Widget, type WidgetOptions } from '../src/widget/index';
import { ensureWindowGlobal, fakeContainer, fakeWidgetDocument, fire, fireKey, type FakeElement } from './helpers/fake-dom-widget';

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

/** Place a text drawing the way a click does, then let the follow-up run. */
async function placeText(w: Widget, tool = 'text'): Promise<string> {
  w.draw.setTool(tool);
  w.chart.emit('click', { id: null, time: bars[20]!.time, price: 120, paneIndex: 0, point: { x: 300, y: 200 } });
  await Promise.resolve();
  return w.draw.drawings()[w.draw.drawings().length - 1]!.id;
}

const editor = (root: FakeElement): FakeElement | null => root.querySelector('.oac-textedit');

describe('editTextOnPlace', () => {
  it('opens the editor on a fresh text drawing, empty, with the placeholder', async () => {
    const { w, root } = make({ editTextOnPlace: true });
    const id = await placeText(w);
    const box = editor(root)!;
    expect(box).not.toBeNull();
    expect(box.textContent).toBe('');
    expect(box.dataset.placeholder).toBe('Add text');
    expect(box.classList.contains('is-fresh')).toBe(true);
    box.textContent = 'Breakout';
    fire(box, 'blur');
    expect(w.draw.get(id)?.text?.value).toBe('Breakout');
    expect(editor(root)).toBeNull();
  });

  it('does not open after a paste, a duplicate or a host add', async () => {
    const { w, root } = make({ editTextOnPlace: true });
    const d = w.draw.add({ tool: 'text', points: [{ time: bars[5]!.time, price: 110 }], style: {}, paneIndex: 0 });
    w.draw.duplicate([d.id]);
    await w.draw.copy([d.id]);
    await w.draw.paste();
    await Promise.resolve();
    expect(editor(root)).toBeNull();
  });

  it('does not open for a shape whose text is a label', async () => {
    const { w, root } = make({ editTextOnPlace: true });
    w.draw.setTool('trend-line');
    w.chart.emit('click', { id: null, time: bars[10]!.time, price: 110, paneIndex: 0, point: { x: 200, y: 220 } });
    w.chart.emit('click', { id: null, time: bars[30]!.time, price: 130, paneIndex: 0, point: { x: 400, y: 160 } });
    await Promise.resolve();
    expect(w.draw.drawings()).toHaveLength(1);
    expect(editor(root)).toBeNull();
  });

  it("an empty commit removes the drawing with emptyCommit 'remove', and keeps it by default", async () => {
    const removing = make({ editTextOnPlace: { emptyCommit: 'remove' } });
    const gone = await placeText(removing.w);
    fire(editor(removing.root)!, 'blur');
    expect(removing.w.draw.get(gone)).toBeUndefined();

    const keeping = make({ editTextOnPlace: true });
    const kept = await placeText(keeping.w);
    fire(editor(keeping.root)!, 'blur');
    expect(keeping.w.draw.get(kept)).toBeDefined();
  });

  it("Escape on a fresh drawing removes it with emptyCommit 'remove'", async () => {
    const { w, root } = make({ editTextOnPlace: { emptyCommit: 'remove' } });
    const id = await placeText(w);
    const box = editor(root)!;
    box.textContent = 'not kept';
    fireKey(box, 'Escape');
    expect(w.draw.get(id)).toBeUndefined();
    expect(editor(root)).toBeNull();
  });

  it('off by default: placing text opens nothing', async () => {
    const { w, root } = make();
    await placeText(w);
    expect(editor(root)).toBeNull();
  });
});
