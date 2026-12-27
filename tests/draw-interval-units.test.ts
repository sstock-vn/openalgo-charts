/**
 * Visibility per interval unit: a drawing may carry, per unit, a switch
 * and a range of counts: minutes 1 to 15 and
 * days, but no hours, which one range of bar lengths cannot say.
 */
import { describe, expect, it } from 'vitest';
import { cloneIntervals, intervalUnitOf, rangeToUnits, readIntervalVisibility, visibilityPreset } from '../src/draw/interval-units';
import { drawingShownOnInterval, drawingsDocumentVersion } from '../src/draw/intervals';
import { migrateDrawings } from '../src/draw/migrate';
import { decodeClipboardPayload, encodeClipboardPayload } from '../src/draw/clipboard';
import { registerBuiltinDrawingTools } from '../src/draw/index';
import { registerInterval } from '../src/feed/intervals';
import type { Drawing } from '../src/draw/types';

registerBuiltinDrawingTools();

const shown = (intervals: Drawing['intervals'], code: string): boolean => drawingShownOnInterval({ intervals }, code);
const line = (intervals?: Drawing['intervals']): Drawing => ({
  id: 'a',
  tool: 'trend-line',
  paneIndex: 0,
  zIndex: 0,
  style: {},
  points: [
    { time: 1700000000, price: 10 },
    { time: 1700000900, price: 11 },
  ],
  ...(intervals === undefined ? {} : { intervals }),
});

describe('the chart interval as a unit and a count', () => {
  it('60m is hour 1', () => {
    expect(intervalUnitOf('60m')).toEqual({ unit: 'hour', count: 1 });
    expect(intervalUnitOf('15m')).toEqual({ unit: 'minute', count: 15 });
    expect(intervalUnitOf('4h')).toEqual({ unit: 'hour', count: 4 });
  });

  it('D day 1, W week 1, M month 1, 12M month 12', () => {
    // No month is built in (a bare M would read as minutes): a host registers its calendar codes.
    const offs = [
      registerInterval({ code: '1M', bucketing: { mode: 'calendar', unit: 'month' } }),
      registerInterval({ code: '12M', bucketing: { mode: 'calendar', unit: 'month', count: 12 } }),
    ];
    expect(intervalUnitOf('1D')).toEqual({ unit: 'day', count: 1 });
    expect(intervalUnitOf('1W')).toEqual({ unit: 'week', count: 1 });
    expect(intervalUnitOf('1M')).toEqual({ unit: 'month', count: 1 });
    expect(intervalUnitOf('12M')).toEqual({ unit: 'month', count: 12 });
    for (const off of offs) off();
  });

  it('volume never hides, and an unknown code is no unit', () => {
    expect(intervalUnitOf('nonsense')).toBeNull();
    expect(shown({ units: { minute: false } }, 'nonsense')).toBe(true);
  });
});

describe('the units form filters', () => {
  it('false hides every count', () => {
    for (const code of ['1m', '15m', '45m']) expect(shown({ units: { minute: false } }, code)).toBe(false);
  });

  it('from/to inclusive', () => {
    const units = { units: { minute: { from: 5, to: 15 } } };
    expect([shown(units, '1m'), shown(units, '5m'), shown(units, '15m'), shown(units, '30m')]).toEqual([false, true, true, false]);
  });

  it('absent unit shows', () => {
    expect(shown({ units: { minute: false } }, '1h')).toBe(true);
    expect(shown({ units: { minute: false } }, '1D')).toBe(true);
  });

  it('range form filters as before', () => {
    expect(shown({ from: '1m', to: '1h' }, '15m')).toBe(true);
    expect(shown({ from: '1m', to: '1h' }, '1D')).toBe(false);
  });
});

describe('ranges, presets and reading', () => {
  it('rangeToUnits(1m..1h)', () => {
    // Every minute count lies inside, so minutes stay absent (shown at every count); ticks have no length to compare.
    expect(rangeToUnits({ from: '1m', to: '1h' })).toEqual({
      units: { second: false, hour: { from: 1, to: 1 }, day: false, week: false, month: false },
    });
  });

  it('preset current-and-above on 15m', () => {
    expect(visibilityPreset('current-and-above', '15m')).toEqual({ units: { tick: false, second: false, minute: { from: 15 } } });
    expect(visibilityPreset('current-and-below', '15m')).toEqual({
      units: { minute: { to: 15 }, hour: false, day: false, week: false, month: false },
    });
    expect(visibilityPreset('current-only', '15m')).toEqual({
      units: {
        tick: false,
        second: false,
        minute: { from: 15, to: 15 },
        hour: false,
        day: false,
        week: false,
        month: false,
      },
    });
    expect(visibilityPreset('all', '15m')).toBeNull();
    expect(visibilityPreset('current-only', 'nonsense')).toBeNull();
  });

  it('sanitiser drops bad counts', () => {
    expect(readIntervalVisibility({ units: { minute: { from: 0, to: 15 }, hour: { from: 2.5 }, day: false, eon: false, week: 'x' } })).toEqual({
      units: { minute: { to: 15 }, day: false },
    });
    expect(readIntervalVisibility({ units: { eon: false } })).toBeNull();
    expect(readIntervalVisibility({ from: '1m' })).toEqual({ from: '1m' });
  });

  it('copy is deep', () => {
    const source = { units: { minute: { from: 5 } } };
    const copy = cloneIntervals(source)!;
    (copy as { units: { minute: { from: number } } }).units.minute.from = 9;
    expect(source.units.minute.from).toBe(5);
  });
});

describe('documents', () => {
  it('v4 only with units', () => {
    expect(drawingsDocumentVersion([line()])).toBe(2);
    expect(drawingsDocumentVersion([line({ from: '1m' })])).toBe(3);
    expect(drawingsDocumentVersion([line({ units: { minute: false } })])).toBe(4);
  });

  it('v3 round-trips byte-identical', () => {
    const once = migrateDrawings({ version: 3, drawings: [line({ from: '1m', to: '1h' })] });
    expect(once.version).toBe(3);
    expect(JSON.stringify(migrateDrawings(JSON.parse(JSON.stringify(once))))).toBe(JSON.stringify(once));
  });

  it('a units drawing survives a restore and a copy', () => {
    const units = { units: { minute: { from: 5, to: 15 }, hour: false as const } };
    const restored = migrateDrawings({ version: 4, drawings: [line(units)] });
    expect(restored.version).toBe(4);
    expect(restored.drawings[0]!.intervals).toEqual(units);
    const pasted = decodeClipboardPayload(encodeClipboardPayload([line(units)]))!;
    expect(pasted[0]!.intervals).toEqual(units);
  });
});
