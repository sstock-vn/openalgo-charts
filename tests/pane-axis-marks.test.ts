/**
 * `IPrimitive.axisMarks`: a primitive's price tags in its pane's price strip
 * and its date pills on the time strip, painted on the overlay under the
 * crosshair's own tags. A chart whose primitives have none paints as before.
 */
import { describe, expect, it } from 'vitest';
import { Pane, type PaneRenderContext } from '../src/core/pane';
import { DataLayer } from '../src/model/data-layer';
import { TimeScale } from '../src/scale/time-scale';
import { createSeriesRecord } from '../src/model/series';
import { darkTheme } from '../src/theme';
import { fakeDocument } from './helpers/fake-dom';
import type { RecordingContext } from './helpers/fake-ctx';
import type { AxisMarks, IPrimitive } from '../src/primitives/primitive';

const T0 = 1_700_000_000;

function loaded(showTimeAxis = true): { pane: Pane; ctx: PaneRenderContext } {
  const dl = new DataLayer();
  const id = dl.createSeries();
  dl.setSeriesData(
    id,
    Array.from({ length: 20 }, (_, i) => ({ time: T0 + i * 3600, open: 100, high: 110, low: 90, close: 100 })),
  );
  const ts = new TimeScale({ barSpacing: 20 });
  ts.setWidth(544);
  ts.setBaseIndex(dl.baseIndex);
  const ctx: PaneRenderContext = {
    timeScale: ts,
    dataLayer: dl,
    dpr: 1,
    priceAxisWidth: 56,
    timeAxisHeight: 22,
    showTimeAxis,
    conflate: false,
    conflationFactor: 1,
    theme: darkTheme,
    showVertGrid: false,
    showHorzGrid: false,
    timezone: 'UTC',
  };
  const pane = new Pane(fakeDocument());
  pane.addSeries(createSeriesRecord(id, 'candlestick'));
  pane.resize(600, 400, 1);
  pane.autoscale(ctx);
  return { pane, ctx };
}

const marker = (marks: AxisMarks | null): IPrimitive => ({
  zOrder: () => 'top',
  draw: () => {},
  axisMarks: () => marks,
});
const host = { requestUpdate: () => {} };

const texts = (pane: Pane): { text: string; x: number; y: number; fill: string | undefined }[] =>
  (pane.top.ctx as unknown as RecordingContext).ops
    .filter((o) => o.type === 'fillText')
    .map((o) => ({ text: o.text ?? '', x: o.args[0]!, y: o.args[1]!, fill: o.fillStyle }));

describe('pane axis marks', () => {
  it("price mark tag at the price's y in the right column", () => {
    const { pane, ctx } = loaded(false);
    pane.addPrimitive(marker({ prices: [{ price: 105, text: '105.00', fill: '#2962ff', ink: '#ffffff' }] }), host);
    pane.paintTop(null, ctx);
    const tag = texts(pane).find((t) => t.text === '105.00');
    expect(tag).toBeDefined();
    expect(tag!.y).toBeCloseTo(pane.priceToY(105), 0);
    expect(tag!.x).toBeGreaterThanOrEqual(544);
  });

  it('formats a mark without text the way the axis does', () => {
    const { pane, ctx } = loaded(false);
    pane.addPrimitive(marker({ prices: [{ price: 105, fill: '#2962ff', ink: '#ffffff' }] }), host);
    pane.paintTop(null, ctx);
    expect(texts(pane).map((t) => t.text)).toContain(pane.readoutScale().format(105));
  });

  it('time mark pill under the bottom pane only', () => {
    const marks: AxisMarks = { times: [{ time: T0 + 5 * 3600, text: 'MARK', fill: '#2962ff', ink: '#fff' }] };
    const bottom = loaded(true);
    bottom.pane.addPrimitive(marker(marks), host);
    bottom.pane.paintTop(null, bottom.ctx);
    expect(texts(bottom.pane).some((t) => t.text === 'MARK')).toBe(true);
    const upper = loaded(false);
    upper.pane.addPrimitive(marker(marks), host);
    upper.pane.paintTop(null, upper.ctx);
    expect(texts(upper.pane).some((t) => t.text === 'MARK')).toBe(false);
  });

  it('the bottom pane paints the time marks of every pane it is handed', () => {
    const { pane, ctx } = loaded(true);
    pane.paintTop(null, { ...ctx, axisTimeMarks: () => [{ times: [{ time: T0 + 3600, text: 'OTHER', fill: '#000', ink: '#fff' }] }] });
    expect(texts(pane).some((t) => t.text === 'OTHER')).toBe(true);
  });

  it('crosshair readout wins a collision', () => {
    const { pane, ctx } = loaded(false);
    pane.addPrimitive(marker({ prices: [{ price: 105, text: 'MARK', fill: '#2962ff', ink: '#fff' }] }), host);
    pane.paintTop({ x: 100, yLocal: pane.priceToY(105) + 2, showTimeTag: false }, ctx);
    expect(texts(pane).some((t) => t.text === 'MARK')).toBe(false);
    pane.paintTop({ x: 100, yLocal: pane.priceToY(95), showTimeTag: false }, ctx);
    const order = texts(pane).map((t) => t.text);
    expect(order.indexOf('MARK')).toBeGreaterThanOrEqual(0);
    expect(order.indexOf('MARK')).toBeLessThan(order.length - 1);
  });

  it('bands wash the strips between their two values', () => {
    const { pane, ctx } = loaded(true);
    pane.addPrimitive(
      marker({ priceBand: { from: 95, to: 105, fill: 'band-p' }, timeBand: { from: T0 + 3600, to: T0 + 5 * 3600, fill: 'band-t' } }),
      host,
    );
    pane.paintTop(null, ctx);
    const fills = (pane.top.ctx as unknown as RecordingContext).ops.filter((o) => o.type === 'fillRect').map((o) => o.fillStyle);
    expect(fills).toContain('band-p');
    expect(fills).toContain('band-t');
  });

  it('no primitive with marks paints identically (render parity)', () => {
    const a = loaded(true);
    a.pane.addPrimitive({ zOrder: () => 'top', draw: () => {} }, host);
    a.pane.addPrimitive({ zOrder: () => 'top', draw: () => {} }, host);
    a.pane.paintTop({ x: 100, yLocal: 120, showTimeTag: true }, a.ctx);
    const b = loaded(true);
    b.pane.addPrimitive(marker(null), host);
    b.pane.addPrimitive({ zOrder: () => 'top', draw: () => {} }, host);
    b.pane.paintTop({ x: 100, yLocal: 120, showTimeTag: true }, b.ctx);
    expect((b.pane.top.ctx as unknown as RecordingContext).ops).toEqual((a.pane.top.ctx as unknown as RecordingContext).ops);
  });
});
