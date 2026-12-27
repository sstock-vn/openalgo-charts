/**
 * `timeScale.minVisibleBars`: a pan, a zoom or an explicit range keeps that
 * many bars of the data in view. Without it a drag past the newest bar (or a
 * saved view restored from there) leaves an empty chart with no dates and no
 * prices, and nothing on screen says how to get back.
 */
import { describe, expect, it } from 'vitest';
import { TimeScale } from '../src/scale/time-scale';

/** 100 bars (indices 0..99), 800 px at 8 px a bar: 100 bars fit the width. */
function scale(minVisibleBars?: number) {
  const ts = new TimeScale(minVisibleBars === undefined ? {} : { minVisibleBars });
  ts.setWidth(800);
  ts.setBaseIndex(99);
  return ts;
}

/** Bars of the data whose centre is in view. */
function barsInView(ts: TimeScale): number {
  const { from, to } = ts.visibleRange();
  const lo = Math.max(0, Math.ceil(from));
  const hi = Math.min(99, Math.floor(to));
  return Math.max(0, hi - lo + 1);
}

describe('TimeScale minVisibleBars', () => {
  it('lets a pan leave the data by default, as before', () => {
    const ts = scale();
    ts.scrollByPixels(-20_000);
    expect(barsInView(ts)).toBe(0);
  });

  it('stops a pan towards the future with the newest bars still in view', () => {
    const ts = scale(2);
    ts.scrollByPixels(-20_000);
    expect(barsInView(ts)).toBe(2);
    expect(ts.visibleRange().from).toBeLessThanOrEqual(98);
  });

  it('stops a pan into the past with the oldest bars still in view', () => {
    const ts = scale(2);
    ts.scrollByPixels(20_000);
    expect(barsInView(ts)).toBe(2);
    expect(ts.visibleRange().to).toBeGreaterThanOrEqual(1);
  });

  it('holds a restored range that lies past the data', () => {
    const ts = scale(2);
    ts.setVisibleLogicalRange({ from: 400, to: 500 });
    expect(barsInView(ts)).toBe(2);
  });

  it('holds a zoom about a point past the data', () => {
    const ts = scale(2);
    ts.setRightOffset(90);
    ts.zoomAtX(0, 4);
    expect(barsInView(ts)).toBeGreaterThanOrEqual(2);
  });

  it('leaves a view that already shows the data where it is', () => {
    const ts = scale(2);
    ts.setRightOffset(10);
    expect(ts.rightOffset).toBe(10);
  });
});
