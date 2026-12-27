/**
 * The symbol search dialog: the picker's results listed inside the dialog
 * under column labels, closed by a pick or a press outside, and the dialog
 * that a letter typed on the chart opens when the host asks for it.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createWidget, type Widget } from '../src/widget/widget';
import { mountQuickEntry } from '../src/widget/quick-entry';
import { openSymbolSearchDialog } from '../src/widget/symbol-search-dialog';
import { ensureWindowGlobal, fakeContainer, fakeWidgetDocument, fire, fireKey, typeInto, type FakeElement } from './helpers/fake-dom-widget';

beforeAll(ensureWindowGlobal);
const live: Widget[] = [];
afterEach(() => {
  for (const widget of live.splice(0)) if (!widget.isDestroyed) widget.destroy();
  vi.useRealTimers();
});

const HITS = [
  { symbol: 'HPG', exchange: 'HOSE', name: 'Hoa Phat Group' },
  { symbol: 'HPA', exchange: 'UPCOM', name: 'Hoa Phat Agriculture' },
];

function make() {
  const doc = fakeWidgetDocument();
  const host = fakeContainer(doc);
  const widget = createWidget(host as unknown as HTMLElement, {
    document: doc as unknown as Document,
    pixelRatio: () => 1,
    raf: {
      schedule: (cb) => {
        cb();
        return 1;
      },
      cancel: () => {},
    },
    topbar: false,
    mobile: 'never',
  });
  live.push(widget);
  return { doc, widget, root: widget.root as unknown as FakeElement };
}

const dialog = (root: FakeElement) => root.querySelector('.oac-symbol-search');
const texts = (root: FakeElement, selector: string) => root.querySelectorAll(selector).map((el) => el.textContent);

describe('symbol search dialog', () => {
  it('lists the results inside the dialog under column labels and picks one on Enter', async () => {
    vi.useFakeTimers();
    const { widget, root } = make();
    const onSelect = vi.fn();
    openSymbolSearchDialog(widget.context, { search: () => HITS, onSelect, initial: 'hp' });
    await vi.advanceTimersByTimeAsync(150);
    const box = dialog(root)!;
    expect(box).not.toBeNull();
    // Inline, not a list hanging off the field.
    expect(box.querySelector('.oac-symbol-search__results .oac-symbol-picker--inline')).not.toBeNull();
    expect(root.querySelector('.oac-sym__results')).toBeNull();
    expect(texts(box, '.oac-symbol-picker__columns > span')).toEqual(['Symbol', 'Description', 'Exchange']);
    expect(texts(box, '.oac-symbol-picker__row .oac-symbol-picker__symbol')).toEqual(['HPG', 'HPA']);
    const input = box.querySelector('.oac-symbol-search__input')!;
    fireKey(input, 'ArrowDown');
    fireKey(input, 'Enter');
    expect(onSelect).toHaveBeenCalledWith('HPA', 'UPCOM');
    expect(dialog(root)).toBeNull();
  });

  it('lists what an empty search returns, on opening and after the field is cleared', async () => {
    vi.useFakeTimers();
    const { widget, root } = make();
    const search = vi.fn(() => HITS);
    openSymbolSearchDialog(widget.context, { search, onSelect: () => {} });
    await vi.advanceTimersByTimeAsync(150);
    expect(search).toHaveBeenCalledWith('', expect.anything());
    expect(texts(root, '.oac-symbol-search .oac-symbol-picker__row .oac-symbol-picker__symbol')).toEqual(['HPG', 'HPA']);
    const input = root.querySelector('.oac-symbol-search__input')!;
    expect(input.getAttribute('placeholder')).toBe('Search');
    input.value = 'hpg';
    fire(input, 'input');
    await vi.advanceTimersByTimeAsync(150);
    input.value = '';
    fire(input, 'input');
    await vi.advanceTimersByTimeAsync(150);
    expect(root.querySelectorAll('.oac-symbol-search .oac-symbol-picker__row')).toHaveLength(2);
  });

  it('says so when nothing matches instead of dropping the list', async () => {
    vi.useFakeTimers();
    const { widget, root } = make();
    openSymbolSearchDialog(widget.context, { search: () => [], onSelect: () => {}, initial: 'zz' });
    await vi.advanceTimersByTimeAsync(150);
    expect(texts(root, '.oac-symbol-search .oac-symbol-picker__empty')).toEqual(['No symbols found']);
  });

  it('keeps its results when the field loses focus to the dialog itself', async () => {
    vi.useFakeTimers();
    const { widget, root } = make();
    openSymbolSearchDialog(widget.context, { search: () => HITS, onSelect: () => {}, initial: 'hp' });
    await vi.advanceTimersByTimeAsync(150);
    const input = root.querySelector('.oac-symbol-search__input')!;
    fire(input, 'blur');
    expect(root.querySelectorAll('.oac-symbol-search .oac-symbol-picker__row')).toHaveLength(2);
  });

  it('selects the initial text it is given, so the first key replaces it', () => {
    const { widget, root } = make();
    openSymbolSearchDialog(widget.context, { search: () => HITS, onSelect: () => {}, initial: 'NTL' });
    const input = root.querySelector('.oac-symbol-search__input')!;
    typeInto(input, 'h');
    expect(input.value).toBe('h');
  });

  it('selectInitial false puts the caret after the initial text', () => {
    const { widget, root } = make();
    openSymbolSearchDialog(widget.context, { search: () => HITS, onSelect: () => {}, initial: 'h', selectInitial: false });
    const input = root.querySelector('.oac-symbol-search__input')!;
    expect([input.selectionStart, input.selectionEnd]).toEqual([1, 1]);
    typeInto(input, 'p');
    expect(input.value).toBe('hp');
  });

  it('closes on a press outside, on its close button, and its closer', () => {
    const { widget, root } = make();
    openSymbolSearchDialog(widget.context, { search: () => HITS, onSelect: () => {} });
    const scrims = root.querySelectorAll('.oac-scrim');
    fire(scrims[scrims.length - 1]!, 'pointerdown', { button: 0 });
    expect(dialog(root)).toBeNull();
    openSymbolSearchDialog(widget.context, { search: () => HITS, onSelect: () => {} });
    fire(dialog(root)!.querySelector('.oac-dialog__head .oac-btn')!, 'click');
    expect(dialog(root)).toBeNull();
    const close = openSymbolSearchDialog(widget.context, { search: () => HITS, onSelect: () => {}, title: 'Compare' });
    expect(dialog(root)!.querySelector('.oac-dialog__title')!.textContent).toBe('Compare');
    close();
    expect(dialog(root)).toBeNull();
  });

  it('is what a letter typed on the chart opens when quick entry asks for the dialog', async () => {
    vi.useFakeTimers();
    const { doc, widget, root } = make();
    const chart = doc.createElement('div');
    chart.tabIndex = 0;
    root.appendChild(chart);
    chart.focus();
    const onSymbol = vi.fn();
    const entry = mountQuickEntry(widget.context, { enabled: () => true, onSymbol, onInterval: () => {}, search: () => HITS, dialog: true });
    fireKey(chart, 'h');
    await vi.advanceTimersByTimeAsync(150);
    expect(root.querySelector('.oac-quick-entry')).toBeNull();
    const input = root.querySelector('.oac-symbol-search__input')!;
    expect(input.value).toBe('h');
    // The next keys go after the letter that opened it, not over it.
    typeInto(input, 'pg');
    expect(input.value).toBe('hpg');
    await vi.advanceTimersByTimeAsync(150);
    fireKey(input, 'Enter');
    expect(onSymbol).toHaveBeenCalledWith('HPG', 'HOSE');
    expect(dialog(root)).toBeNull();
    entry.destroy();
  });
});
