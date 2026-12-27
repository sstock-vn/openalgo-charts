/**
 * `RailOptions.favoritesBar`: the starred tools in a floating bar over the
 * chart, dragged by its grip and
 * shown or hidden by a rail control, both kept in the rail's preferences.
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Bar } from '../src/index';
import { createWidget, type Widget, type WidgetOptions } from '../src/widget/index';
import type { RailHandle } from '../src/widget/rail';
import { ensureWindowGlobal, fakeContainer, fakeWidgetDocument, fire, type FakeDocument, type FakeElement } from './helpers/fake-dom-widget';

beforeAll(ensureWindowGlobal);

const T0 = 1_700_000_000;
const bars: Bar[] = Array.from({ length: 30 }, (_, i) => ({ time: T0 + i * 86400, open: 99, high: 102, low: 98, close: 100 }));
const live: Widget[] = [];
afterEach(() => {
  for (const w of live.splice(0)) if (!w.isDestroyed) w.destroy();
});

function make(rail: WidgetOptions['rail'], extra: Partial<WidgetOptions> = {}) {
  const doc: FakeDocument = fakeWidgetDocument();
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
    ...extra,
  });
  w.chart.applySize(800, 600);
  w.series.setData(bars);
  live.push(w);
  const root = w.root as unknown as FakeElement;
  const handle = (w as unknown as { _rail: RailHandle })._rail;
  const favbar = (): FakeElement | null => root.querySelector('.oac-favbar') as FakeElement | null;
  return { w, doc, root, handle, favbar };
}

describe('favourites bar', () => {
  it('starring adds to the bar, not the rail', () => {
    const { root, handle, favbar } = make({ favoritesBar: true });
    expect(favbar()!.hidden).toBe(true); // nothing starred yet
    handle.toggleFavorite('trend-line', true);
    expect(favbar()!.hidden).toBe(false);
    expect(favbar()!.querySelector('[data-tools="trend-line"]')).not.toBeNull();
    expect(root.querySelector('.oac-rail .oac-rail__fav')).toBeNull();
    expect(favbar()!.parentElement).toBe(root.querySelector('.oac-chart'));
  });

  it('the star reads Add to favorites', () => {
    const { root, handle } = make({ favoritesBar: true });
    handle.openGroup('lines');
    const star = root.querySelector('.oac-fly__star') as FakeElement;
    expect(star.getAttribute('aria-label')).toBe('Add to favorites');
  });

  it('drag moves the bar and the spot persists', () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    };
    const first = make({ favoritesBar: true }, { persist: 'favbar-test', storage } as Partial<WidgetOptions>);
    first.handle.toggleFavorite('trend-line', true);
    const bar = first.favbar()!;
    const at = [parseFloat(String(bar.style.left)), parseFloat(String(bar.style.top))];
    const grip = bar.querySelector('.oac-favbar__grip') as FakeElement;
    fire(grip, 'pointerdown', { clientX: 100, clientY: 20, button: 0, buttons: 1 });
    fire(first.doc as never, 'pointermove', { clientX: 160, clientY: 70, buttons: 1 });
    fire(first.doc as never, 'pointerup', { clientX: 160, clientY: 70 });
    expect([parseFloat(String(bar.style.left)), parseFloat(String(bar.style.top))]).toEqual([at[0]! + 60, at[1]! + 50]);
    expect(first.handle.prefs().favoritesBarSpot).toEqual({ x: at[0]! + 60, y: at[1]! + 50 });
    first.w.destroy();
    const second = make({ favoritesBar: true }, { persist: 'favbar-test', storage } as Partial<WidgetOptions>);
    const again = second.favbar()!;
    expect(again.hidden).toBe(false);
    expect([parseFloat(String(again.style.left)), parseFloat(String(again.style.top))]).toEqual([at[0]! + 60, at[1]! + 50]);
  });

  it('rail control toggles it', () => {
    const { root, handle, favbar } = make({ favoritesBar: true, controls: ['favorites-bar', 'objects'] });
    handle.toggleFavorite('trend-line', true);
    const ctl = root.querySelector('.oac-rail [data-control="favorites-bar"]') as FakeElement;
    expect(ctl.getAttribute('aria-pressed')).toBe('true');
    fire(ctl, 'click');
    expect(favbar()!.hidden).toBe(true);
    expect(handle.prefs().favoritesBarHidden).toBe(true);
    fire(ctl, 'click');
    expect(favbar()!.hidden).toBe(false);
    expect(handle.prefs().favoritesBarHidden).toBeUndefined();
  });

  it('false keeps rail pins', () => {
    const { root, handle, favbar } = make({ controls: ['favorites-bar', 'objects'] });
    handle.toggleFavorite('trend-line', true);
    expect(favbar()).toBeNull();
    expect(root.querySelector('.oac-rail .oac-rail__fav')).not.toBeNull();
    expect(root.querySelector('.oac-rail [data-control="favorites-bar"]')).toBeNull();
  });
});
