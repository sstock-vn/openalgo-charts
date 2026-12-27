/**
 * The Visibility tab of the drawing properties dialog (H8.2): a row per
 * interval unit, a switch and the counts it shows at, written to the
 * drawing as visibility per unit (document version 4).
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Bar } from '../src/index';
import { createWidget, type Widget, type WidgetOptions } from '../src/widget/index';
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

const TABS = [
  { id: 'style', label: 'Style', kind: 'fields' as const },
  { id: 'visibility', label: 'Visibility', kind: 'visibility' as const },
];

function open(opts: WidgetOptions = {}, intervals?: Record<string, unknown>) {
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
    intervals: ['1m', '5m', '15m', '1h', '4h', 'D', 'W'],
    doubleClickOpensProperties: true,
    drawingProperties: { tabs: TABS },
    ...opts,
  });
  w.chart.applySize(900, 560);
  w.series.setData(bars);
  live.push(w);
  const root = w.root as unknown as FakeElement;
  const d = w.draw.add({
    tool: 'trend-line',
    paneIndex: 0,
    style: {},
    points: [
      { time: bars[5]!.time, price: 105 },
      { time: bars[20]!.time, price: 120 },
    ],
    ...(intervals === undefined ? {} : { intervals: intervals as never }),
  });
  w.draw.select(d.id);
  w.chart.emit('drawing:dblclick', { id: d.id });
  (root.querySelectorAll('.oac-props [role="tab"]').find((t) => t.textContent.includes('Visibility')) as FakeElement).click();
  const row = (unit: string): { on: FakeElement; from: FakeElement; to: FakeElement } => {
    const r = root.querySelector(`.oac-props__visibility [data-unit="${unit}"]`) as FakeElement;
    return {
      on: r.querySelector('input[type="checkbox"]') as FakeElement,
      from: r.querySelector('input.oac-vis__from') as FakeElement,
      to: r.querySelector('input.oac-vis__to') as FakeElement,
    };
  };
  return { w, root, d, row };
}

describe('the Visibility tab', () => {
  it('lists the units of the host intervals, shortest first', () => {
    const { root } = open();
    expect(root.querySelectorAll('.oac-props__visibility [data-unit]').map((r) => r.dataset.unit)).toEqual(['minute', 'hour', 'day', 'week']);
  });

  it('unchecking hours writes hours false', () => {
    const { w, d, row } = open();
    const hours = row('hour');
    expect(hours.on.checked).toBe(true);
    hours.on.checked = false;
    fire(hours.on, 'change');
    expect(w.draw.get(d.id)!.intervals).toEqual({ units: { hour: false } });
  });

  it('the counts write from/to, and the full span writes nothing', () => {
    const { w, d, row } = open();
    const minutes = row('minute');
    expect([minutes.from.value, minutes.to.value]).toEqual(['1', '59']);
    minutes.to.value = '15';
    fire(minutes.to, 'change');
    expect(w.draw.get(d.id)!.intervals).toEqual({ units: { minute: { from: 1, to: 15 } } });
    minutes.to.value = '59';
    fire(minutes.to, 'change');
    expect(w.draw.get(d.id)!.intervals).toBeUndefined();
  });

  it('a v3 range opens as its unit rows', () => {
    const { row } = open({}, { from: '1m', to: '1h' });
    expect(row('minute').on.checked).toBe(true);
    expect([row('hour').on.checked, row('hour').from.value, row('hour').to.value]).toEqual([true, '1', '1']);
    expect(row('day').on.checked).toBe(false);
  });

  it('visibilityUnits names the rows', () => {
    const { root } = open({ drawingProperties: { tabs: TABS, visibilityUnits: ['second', 'minute'] } });
    expect(root.querySelectorAll('.oac-props__visibility [data-unit]').map((r) => r.dataset.unit)).toEqual(['second', 'minute']);
  });

  it('a two-ended slider between the counts moves them and writes on release', () => {
    const { w, d, root } = open();
    const r = root.querySelector('.oac-props__visibility [data-unit="minute"]') as FakeElement;
    const kids = r.children.map((c) => c.className);
    // Between the two counts, in the row's order.
    expect(kids.findIndex((c) => c.includes('oac-vis__range'))).toBe(kids.findIndex((c) => c.includes('oac-vis__from')) + 1);
    const lo = r.querySelector('.oac-vis__range input.oac-vis__lo') as FakeElement;
    const hi = r.querySelector('.oac-vis__range input.oac-vis__hi') as FakeElement;
    const from = r.querySelector('input.oac-vis__from') as FakeElement,
      to = r.querySelector('input.oac-vis__to') as FakeElement;
    const bounds = lo as unknown as HTMLInputElement;
    expect([lo.type, bounds.min, bounds.max, lo.value, hi.value]).toEqual(['range', '1', '59', '1', '59']);
    hi.value = '30';
    fire(hi, 'input');
    expect(to.value).toBe('30');
    expect(w.draw.get(d.id)!.intervals).toBeUndefined();
    fire(hi, 'change');
    expect(w.draw.get(d.id)!.intervals).toEqual({ units: { minute: { from: 1, to: 30 } } });
    // A handle cannot pass the other one.
    lo.value = '45';
    fire(lo, 'input');
    expect([lo.value, from.value]).toEqual(['30', '30']);
    // A typed count moves its handle.
    from.value = '5';
    fire(from, 'change');
    expect(lo.value).toBe('5');
  });

  it('the slider follows the switch', () => {
    const { root, row } = open();
    const hours = row('hour');
    hours.on.checked = false;
    fire(hours.on, 'change');
    const r = root.querySelector('.oac-props__visibility [data-unit="hour"]') as FakeElement;
    expect(r.querySelectorAll('.oac-vis__range input').map((i) => i.disabled)).toEqual([true, true]);
  });
});
