import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataLoadingController, type DataLoadingOptions } from '../src/feed/data-controller';
import type { Bar } from '../src/model/bar';
import type { BarsPageRequest, BarsRequest, DataFeed } from '../src/feed/types';

const DAY = 86_400;
const bar = (time: number): Bar => ({ time, open: 10, high: 11, low: 9, close: 10.5, volume: 100 });
const days = (from: number, count: number): Bar[] => Array.from({ length: count }, (_, i) => bar((from + i) * DAY));
const req: BarsRequest = { symbol: 'AAA', exchange: 'X', interval: 'D', from: 1000 * DAY, to: 1020 * DAY };

const cleanups: (() => void)[] = [];
afterEach(() => {
  cleanups
    .splice(0)
    .reverse()
    .forEach((fn) => fn());
});
function make(feed: DataFeed, options: DataLoadingOptions = {}) {
  const controller = new DataLoadingController(feed, { now: () => 1020 * DAY, ...options });
  cleanups.push(() => controller.destroy());
  const reasons: string[] = [];
  // The 'load' that announces the request (status loading) is not a delivery of bars.
  controller.subscribe((snapshot) => {
    if (snapshot.status !== 'loading') reasons.push(snapshot.reason);
  });
  return { controller, reasons };
}
/** A paged feed with history back to day `first`: the first window has 20 bars, pages have 200. */
function pagedFeed(first = 0, fail = false): DataFeed & { pages: number } {
  const feed = {
    pages: 0,
    getBars: async () => days(1000, 20),
    getBarsPage: async (r: BarsPageRequest) => {
      feed.pages++;
      if (fail) throw new Error('page failed');
      const end = Math.floor(r.before! / DAY);
      const start = Math.max(first, end - 200);
      return { bars: start < end ? days(start, end - start) : [], hasMore: start > first };
    },
  };
  return feed;
}

describe('minLoadBars', () => {
  it('loads once when unset, as before', async () => {
    const feed = pagedFeed();
    const { controller } = make(feed);
    await controller.load(req);
    expect(controller.bars()).toHaveLength(20);
    expect(feed.pages).toBe(0);
  });

  it('pages older history before the first ready snapshot until minLoadBars', async () => {
    const { controller, reasons } = make(pagedFeed(), { minLoadBars: 350 });
    await controller.load(req);
    expect(controller.bars().length).toBeGreaterThanOrEqual(350);
    expect(reasons.filter((reason) => reason === 'load')).toHaveLength(1);
    expect(reasons).not.toContain('prepend');
    expect(controller.getState()).toMatchObject({ status: 'ready', hasMore: true, historyStatus: 'idle' });
    const times = controller.bars().map((value) => value.time);
    expect([...times].sort((a, b) => a - b)).toEqual(times);
  });

  it('stops when the provider has no more', async () => {
    const { controller } = make(pagedFeed(900), { minLoadBars: 350 });
    await controller.load(req);
    expect(controller.bars()).toHaveLength(120);
    expect(controller.getState()).toMatchObject({ status: 'ready', hasMore: false, historyStatus: 'exhausted' });
  });

  it('stops after maxEmptyPages empty windows without claiming exhaustion', async () => {
    let pages = 0;
    const feed: DataFeed = {
      getBars: async () => days(1000, 20),
      getBarsPage: async () => {
        pages++;
        return { bars: [], hasMore: undefined };
      },
    } as DataFeed;
    const { controller } = make(feed, { minLoadBars: 350, maxEmptyPages: 3, pageWindowSec: 30 * DAY });
    await controller.load(req);
    expect(pages).toBe(3);
    expect(controller.bars()).toHaveLength(20);
    expect(controller.getState()).toMatchObject({ status: 'ready', historyStatus: 'idle' });
    expect(controller.getState().hasMore).not.toBe(false);
  });

  it('an older page that fails keeps the first window ready with a history error', async () => {
    const { controller } = make(pagedFeed(0, true), { minLoadBars: 350 });
    await controller.load(req);
    expect(controller.bars()).toHaveLength(20);
    expect(controller.getState()).toMatchObject({ status: 'ready', historyStatus: 'error' });
    expect(controller.getState().historyError?.message).toBe('page failed');
  });

  it('a switch during the fill delivers nothing old', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const feed: DataFeed = {
      getBars: async (r: BarsRequest) => (r.symbol === 'AAA' ? days(1000, 20) : days(1010, 5)),
      getBarsPage: async (r: BarsPageRequest) => {
        await gate;
        const end = Math.floor(r.before! / DAY);
        return { bars: days(end - 200, 200), hasMore: true };
      },
    };
    const { controller } = make(feed, { minLoadBars: 350 });
    const first = controller.load(req);
    await Promise.resolve();
    const second = controller.load({ ...req, symbol: 'BBB' });
    release();
    await Promise.all([first, second]);
    expect(controller.getState().request?.symbol).toBe('BBB');
    // The first symbol's newest bars (days 1015 to 1019) must not leak into the second's history.
    expect(controller.bars().some((value) => value.time > 1014 * DAY)).toBe(false);
    expect(controller.bars().length).toBeGreaterThanOrEqual(350);
  });

  it('a date-range feed fills through date windows', async () => {
    const getBars = vi.fn(async (r: BarsRequest) => {
      const from = Math.ceil(r.from! / DAY);
      const to = Math.floor(r.to! / DAY);
      return days(from, Math.max(0, to - from + 1)).filter((value) => value.time >= 600 * DAY);
    });
    const { controller } = make({ getBars }, { minLoadBars: 350, pageWindowSec: 100 * DAY });
    await controller.load(req);
    expect(controller.bars().length).toBeGreaterThanOrEqual(350);
    expect(getBars.mock.calls.length).toBeGreaterThan(1);
  });

  it('refresh never fills', async () => {
    const feed = pagedFeed();
    const { controller } = make(feed, { minLoadBars: 350 });
    await controller.load(req);
    const pages = feed.pages;
    await controller.refresh();
    expect(feed.pages).toBe(pages);
  });
});
