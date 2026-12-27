import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataLoadingController, type DataLoadingOptions } from '../src/feed/data-controller';
import type { Bar } from '../src/model/bar';
import type { BarsRequest, DataFeed } from '../src/feed/types';

const DAY = 86_400;
const good = (time: number): Bar => ({ time, open: 10, high: 10.5, low: 9.5, close: 10.2, volume: 100 });
/** Six daily bars: three valid, one wick under the body, one low over the body, one negative volume, one NaN close. */
const history = (): Bar[] => [
  good(DAY),
  { time: 2 * DAY, open: 10, high: 9.8, low: 9.5, close: 10.2, volume: 100 },
  { time: 3 * DAY, open: 10, high: 10.5, low: 10.1, close: 10.3, volume: 100 },
  good(4 * DAY),
  { time: 5 * DAY, open: 10, high: 10.5, low: 9.5, close: 10.2, volume: -5 },
  { time: 6 * DAY, open: 10, high: 10.5, low: 9.5, close: Number.NaN, volume: 100 },
  good(7 * DAY),
];
const req: BarsRequest = { symbol: 'AAA', exchange: 'X', interval: 'D', from: 0, to: 8 * DAY };

const cleanups: (() => void)[] = [];
afterEach(() => {
  cleanups
    .splice(0)
    .reverse()
    .forEach((fn) => fn());
});
function make(feed: DataFeed, options: DataLoadingOptions = {}) {
  const controller = new DataLoadingController(feed, { now: () => 8 * DAY, ...options });
  cleanups.push(() => controller.destroy());
  return controller;
}

describe('bars that break OHLC rules', () => {
  it('rejects the history by default, as before', async () => {
    const controller = make({ getBars: async () => history() });
    await controller.load(req);
    expect(controller.getState().status).toBe('error');
    expect(controller.getState().error?.message).toBe('History contains an invalid candle');
  });

  it('repair widens high and low to cover the body and keeps the bar', async () => {
    const controller = make({ getBars: async () => history() }, { invalidBars: 'repair' });
    await controller.load(req);
    expect(controller.getState().status).toBe('ready');
    const byTime = new Map(controller.bars().map((bar) => [bar.time, bar]));
    expect(byTime.get(2 * DAY)).toMatchObject({ open: 10, high: 10.2, low: 9.5, close: 10.2 });
    expect(byTime.get(3 * DAY)).toMatchObject({ open: 10, high: 10.5, low: 10, close: 10.3 });
  });

  it('repair drops a bar with a non-finite price and keeps the rest', async () => {
    const controller = make({ getBars: async () => history() }, { invalidBars: 'repair' });
    await controller.load(req);
    expect(controller.bars().map((bar) => bar.time / DAY)).toEqual([1, 2, 3, 4, 5, 7]);
  });

  it('repair keeps a bar whose volume is negative, without a volume', async () => {
    const controller = make({ getBars: async () => history() }, { invalidBars: 'repair' });
    await controller.load(req);
    const bar = controller.bars().find((value) => value.time === 5 * DAY)!;
    expect(bar.volume).toBeUndefined();
    expect(bar.close).toBe(10.2);
  });

  it('drop removes every invalid bar', async () => {
    const controller = make({ getBars: async () => history() }, { invalidBars: 'drop' });
    await controller.load(req);
    expect(controller.getState().status).toBe('ready');
    expect(controller.bars().map((bar) => bar.time / DAY)).toEqual([1, 4, 7]);
  });

  it('reports counts once per batch with the request', async () => {
    const onInvalidBars = vi.fn();
    const controller = make({ getBars: async () => history() }, { invalidBars: 'repair', onInvalidBars });
    await controller.load(req);
    expect(onInvalidBars).toHaveBeenCalledTimes(1);
    expect(onInvalidBars).toHaveBeenCalledWith(expect.objectContaining({ repaired: 3, dropped: 1 }));
    expect(onInvalidBars.mock.calls[0]![0].request).toMatchObject({ symbol: 'AAA', interval: 'D' });
  });

  it('applies the mode to a cached snapshot, an older page and a pushed live bar', async () => {
    const broken = (time: number): Bar => ({ time, open: 10, high: 9, low: 9.5, close: 10.2 });
    const controller = make(
      {
        getCachedBars: async () => [broken(6 * DAY), good(7 * DAY)],
        getBars: async () => [broken(6 * DAY), good(7 * DAY)],
        getBarsPage: async () => ({ bars: [good(4 * DAY), broken(5 * DAY)], hasMore: false }),
      },
      { invalidBars: 'repair' },
    );
    await controller.load(req);
    expect(controller.getState().status).toBe('ready');
    await controller.loadMore();
    expect(controller.bars().map((bar) => bar.time / DAY)).toEqual([4, 5, 6, 7]);
    expect(controller.bars().find((bar) => bar.time === 5 * DAY)!.high).toBe(10.2);
    controller.pushBar(broken(8 * DAY));
    expect(controller.getState().status).toBe('ready');
    expect(controller.bars()[controller.bars().length - 1]).toMatchObject({ time: 8 * DAY, high: 10.2, low: 9 });
  });

  it('ignores a pushed live bar it would drop instead of failing the chart', async () => {
    const controller = make({ getBars: async () => [good(DAY)] }, { invalidBars: 'drop' });
    await controller.load(req);
    controller.pushBar({ time: 2 * DAY, open: 10, high: 9, low: 9.5, close: 10.2 });
    expect(controller.getState().status).toBe('ready');
    expect(controller.bars().map((bar) => bar.time / DAY)).toEqual([1]);
  });
});
