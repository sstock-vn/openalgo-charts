/**
 * Typed intervals: what quick entry commits for `1d` or `60` when the widget
 * offers its own list of codes, and digits a host routes to symbol entry.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createWidget, type Widget, type WidgetOptions } from '../src/widget/widget';
import { mountQuickEntry, type QuickEntryOptions } from '../src/widget/quick-entry';
import { ensureWindowGlobal, fakeContainer, fakeWidgetDocument, fireKey, type FakeElement } from './helpers/fake-dom-widget';

beforeAll(ensureWindowGlobal);
const live: Widget[] = [];
afterEach(() => {
  for (const widget of live.splice(0)) if (!widget.isDestroyed) widget.destroy();
});

const LISTED = ['1m', '5m', '1h', 'D', 'W'];

function make(options: Partial<WidgetOptions> = {}) {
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
    typingNavigation: false,
    ...options,
  });
  live.push(widget);
  const root = widget.root as unknown as FakeElement;
  // Inside the chart element, which is where the widget's own quick entry listens.
  const chart = doc.createElement('div');
  chart.tabIndex = 0;
  root.querySelector('.oac-chart')!.appendChild(chart);
  chart.focus();
  return { doc, widget, root, chart };
}

function typeInterval(root: FakeElement, chart: FakeElement, text: string): FakeElement {
  fireKey(chart, text[0]!);
  const input = root.querySelector('.oac-quick-entry__input') as FakeElement;
  input.value = text;
  fireKey(input, 'Enter');
  return input;
}

function entry(widget: Widget, extra: Partial<QuickEntryOptions> = {}) {
  const onInterval = vi.fn();
  const handle = mountQuickEntry(widget.context, { enabled: () => true, onSymbol: () => {}, onInterval, ...extra });
  return { onInterval, handle };
}

describe('typed intervals', () => {
  it('commits the parsed code by default, 1d stays 1d', () => {
    const { widget, root, chart } = make();
    const { onInterval, handle } = entry(widget, { intervals: () => LISTED });
    typeInterval(root, chart, '1d');
    expect(onInterval).toHaveBeenCalledWith('1d');
    handle.destroy();
  });

  it('listed: 1d commits D and 60 commits 1h', () => {
    const { widget, root, chart } = make();
    const { onInterval, handle } = entry(widget, { intervals: () => LISTED, match: 'listed' });
    typeInterval(root, chart, '1d');
    typeInterval(root, chart, '60');
    expect(onInterval.mock.calls.map((call) => call[0])).toEqual(['D', '1h']);
    handle.destroy();
  });

  it('listed: 1W commits W', () => {
    const { widget, root, chart } = make();
    const { onInterval, handle } = entry(widget, { intervals: () => LISTED, match: 'listed' });
    typeInterval(root, chart, '1W');
    expect(onInterval).toHaveBeenCalledWith('W');
    handle.destroy();
  });

  it('listed: an unlisted code the host accepts is committed as typed', () => {
    const { widget, root, chart } = make();
    const { onInterval, handle } = entry(widget, { intervals: () => LISTED, match: 'listed', canSelect: (code) => code === '15m' });
    typeInterval(root, chart, '15');
    expect(onInterval).toHaveBeenCalledWith('15m');
    handle.destroy();
  });

  it('listed: an unlisted code the host refuses shows the invalid message and keeps the chart', () => {
    const { widget, root, chart } = make();
    const { onInterval, handle } = entry(widget, { intervals: () => LISTED, match: 'listed', canSelect: () => false });
    typeInterval(root, chart, '2h');
    expect(onInterval).not.toHaveBeenCalled();
    expect(root.querySelector('.oac-quick-entry__message')!.textContent).toBe('Enter a recognized interval');
    handle.destroy();
  });

  it('a symbol key digit opens symbol entry', () => {
    // Digit0 resets the view by default; a host that hands it to symbol entry rebinds that first.
    const { widget, root, chart } = make({ shortcuts: { overrides: { resetScale: ['Home'] } } });
    const { handle } = entry(widget, { symbolKeys: '0' });
    fireKey(chart, '0');
    const panel = root.querySelector('.oac-quick-entry')!;
    expect(panel.getAttribute('aria-label')).toBe('Enter symbol');
    handle.destroy();
  });

  it('the widget passes its intervals and the listed mode to quick entry', () => {
    const { widget, root, chart } = make({ typingNavigation: true, intervals: LISTED, typedInterval: 'listed', interval: 'D' });
    typeInterval(root, chart, '60');
    expect(widget.interval()).toBe('1h');
  });
});
