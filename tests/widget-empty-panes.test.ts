/** An interval with no bars, said in every pane rather than in one box over the chart. */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Bar, DataFeed } from '../src/index';
import '../src/indicators/index';
import { contextMenuEntries } from '../src/widget/dialogs/context-menu';
import { createWidget, type Widget, type WidgetOptions } from '../src/widget/widget';
import { ensureWindowGlobal, fakeContainer, fakeWidgetDocument, type FakeElement } from './helpers/fake-dom-widget';

beforeAll(ensureWindowGlobal);
const live: Widget[] = [];
afterEach(() => {
  for (const widget of live.splice(0)) widget.destroy();
});
const flush = async (): Promise<void> => {
  for (let i = 0; i < 40; i++) await Promise.resolve();
};
const BARS: Bar[] = Array.from({ length: 50 }, (_, i) => ({ time: 60 * (i + 1), open: 10, high: 12, low: 9, close: 11, volume: 100 + i }));
/** Bars at one minute, none at an hour. */
const feed: DataFeed = { getBars: async ({ interval }) => (interval === '1m' ? BARS : []) };

async function make(options: WidgetOptions = {}): Promise<{ widget: Widget; root: FakeElement }> {
  const doc = fakeWidgetDocument();
  const widget = createWidget(fakeContainer(doc) as unknown as HTMLElement, {
    document: doc as unknown as Document,
    pixelRatio: () => 1,
    raf: {
      schedule: (cb) => {
        cb();
        return 1;
      },
      cancel: () => {},
    },
    symbol: 'AAA',
    exchange: 'X',
    interval: '1m',
    now: () => 60_000_000,
    feed,
    ...options,
  });
  widget.chart.applySize(800, 600);
  live.push(widget);
  await flush();
  widget.chart.addIndicator('volume');
  return { widget, root: widget.root as unknown as FakeElement };
}
const notices = (root: FakeElement): FakeElement[] => root.querySelectorAll('.oac-empty-pane');
const axisColumns = (widget: Widget): number[] => widget.chart.panes().map((_, i) => widget.chart.priceAxisLayout(i).length);
const box = (root: FakeElement): FakeElement => root.querySelector('.oac-data-status')!;

describe('an interval with no bars', () => {
  it('is said once, in the status box, by default', async () => {
    const { widget, root } = await make();
    widget.setInterval('1h');
    await flush();
    expect(notices(root)).toHaveLength(0);
    expect(box(root).hidden).toBe(false);
  });

  it('is said in every pane when asked, over axes that stop quoting the last interval', async () => {
    const { widget, root } = await make({ emptyState: 'panes' });
    expect(widget.chart.panes()).toHaveLength(2);
    expect(notices(root)).toHaveLength(0);
    widget.setInterval('1h');
    await flush();
    expect(notices(root).map((n) => n.textContent)).toEqual(['No data', 'No data']);
    expect(box(root).hidden).toBe(true);
    expect(axisColumns(widget)).toEqual([0, 0]);
    // One announcement, not one per pane.
    expect(notices(root).filter((n) => n.getAttribute('aria-hidden') === 'true')).toHaveLength(1);
  });

  it('follows the panes while it shows, and goes when bars arrive', async () => {
    const { widget, root } = await make({ emptyState: 'panes' });
    widget.setInterval('1h');
    await flush();
    widget.chart.addIndicator('rsi');
    expect(notices(root)).toHaveLength(widget.chart.panes().length);
    widget.setInterval('1m');
    await flush();
    expect(notices(root)).toHaveLength(0);
    expect(widget.chart.panes()[0]!.priceScale.scaled).toBe(true);
  });

  it('draws the host picture once, over the price pane', async () => {
    const picture = (doc: Document): Element => {
      const el = doc.createElement('i');
      el.className = 'ghost';
      return el;
    };
    const { widget, root } = await make({ emptyState: { picture } });
    widget.setInterval('1h');
    await flush();
    const ghosts = (): number[] => notices(root).map((n) => n.querySelectorAll('.ghost').length);
    expect(ghosts()).toEqual([1, 0]);
    // A study's pane filling the chart is not the price pane, and the picture is back with that one.
    widget.chart.maximizePane(1);
    expect(ghosts()).toEqual([0]);
    widget.chart.maximizePane(1);
    expect(ghosts()).toEqual([1, 0]);
  });

  it('blanks the axes while another series has bars', async () => {
    const { widget, root } = await make({ emptyState: 'panes' });
    widget.chart.addIndicator('rsi');
    widget.chart.addSeries('line').setData(BARS);
    expect(axisColumns(widget)).toEqual([1, 1, 1]);
    widget.setInterval('1h');
    await flush();
    expect(notices(root)).toHaveLength(3);
    expect(axisColumns(widget)).toEqual([0, 0, 0]);
  });

  it('offers no order and no alert at the price the last instrument had there', async () => {
    const feedOfOne: DataFeed = { getBars: async ({ symbol }) => (symbol === 'AAA' ? BARS : []) };
    const { widget } = await make({ emptyState: 'panes', feed: feedOfOne });
    const priced = (): string[] => {
      const input = (widget.chart as unknown as { _input: { _contextMenuEvent(e: unknown, target: unknown): never } })._input;
      const event = input._contextMenuEvent({ preventDefault() {} }, { x: 300, y: 100, pane: 0, localY: 100, paneHeight: 400 });
      const entries = contextMenuEntries(widget.context, event, { onOrder: () => {} }) as { label?: string }[];
      return entries.map((entry) => entry.label ?? '').filter((label) => / at \d/.test(label));
    };
    expect(priced().length).toBeGreaterThan(0);
    widget.setSymbol('BBB', 'X');
    await flush();
    expect(priced()).toEqual([]);
  });
});
