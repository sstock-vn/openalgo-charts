/**
 * Visibility per interval unit, the form the Visibility tab writes:
 * per unit (ticks, seconds, minutes, hours, days, weeks, months) a switch and
 * a range of counts, so a drawing can show on minutes 1 to 15 and on days but
 * not on hours, which one range of bar lengths (`DrawingIntervalRange`, the
 * version 3 form) cannot say.
 *
 * The rules:
 *
 * - The chart interval resolves to one unit and a count through the interval
 *   registry: a fixed length to the largest of week, day, hour, minute and
 *   second that divides it (`60m` is hour 1), a calendar interval to months
 *   (a quarter is month 3, a year month 12), a tick interval to ticks. A
 *   volume interval, or a code nothing resolves, is no unit, and a drawing is
 *   never hidden on it, as with a range.
 * - A unit absent from `units` shows at every count, `false` hides it, and a
 *   range `{ from?, to? }` shows the counts inside it, both ends included.
 * - Reading (`readIntervalVisibility`) consults nothing, so a migration that
 *   calls it stays pure, drops an unknown unit, a count that is not a whole
 *   number inside the unit's bounds, and a range left with no end.
 */
import { tryResolveInterval } from '@sstock/charts';
import { isRecord } from './drawing-fields';
import type { DrawingIntervalRange, DrawingIntervalUnits, IntervalUnit } from './types';

/** Every unit, shortest first; ticks have no length and sort below seconds. */
export const INTERVAL_UNITS: readonly IntervalUnit[] = ['tick', 'second', 'minute', 'hour', 'day', 'week', 'month'];

/** The counts each unit offers in the Visibility rows: the lowest and highest, ends included. */
export const INTERVAL_UNIT_BOUNDS: Readonly<Record<IntervalUnit, readonly [number, number]>> = {
  tick: [1, 1000],
  second: [1, 59],
  minute: [1, 59],
  hour: [1, 24],
  day: [1, 366],
  week: [1, 52],
  month: [1, 12],
};

/**
 * A unit's length in seconds, only ever compared, never counted; ticks have
 * none. A month is a mean Gregorian one: 365.2425 days over 12.
 */
const UNIT_SECONDS = {
  tick: null,
  second: 1,
  minute: 60,
  hour: 3600,
  day: 86400,
  week: 604800,
  month: 2629746,
} as const satisfies Record<IntervalUnit, number | null>;
const CALENDAR_MONTHS = { month: 1, quarter: 3, year: 12 } as const;

/** How an interval closes its bars, or null for an unknown or a blank code. */
const bucketingOf = (code: string | null | undefined) =>
  typeof code !== 'string' || code.trim() === '' ? null : (tryResolveInterval(code)?.bucketing ?? null);

/** The months a calendar bar spans. */
const monthsOf = (b: { unit: keyof typeof CALENDAR_MONTHS; count?: number | undefined }): number =>
  CALENDAR_MONTHS[b.unit] * Math.max(1, Math.floor(b.count ?? 1));

/**
 * The length of an interval's bars in seconds, for comparison only, or null
 * when it has none: an unknown code, a blank one, or bars that close on trade
 * flow rather than on the clock.
 */
export function intervalLength(code: string | null | undefined): number | null {
  const b = bucketingOf(code);
  return b?.mode === 'interval' ? b.seconds : b?.mode === 'calendar' ? monthsOf(b) * UNIT_SECONDS.month : null;
}

/** The bar lengths a range spans, whichever way round it is written; a bound without a length is no limit on its side. */
export function rangeBounds(range: DrawingIntervalRange): readonly [lo: number, hi: number] {
  const a = intervalLength(range.from),
    b = intervalLength(range.to);
  return a !== null && b !== null ? [Math.min(a, b), Math.max(a, b)] : [a ?? -Infinity, b ?? Infinity];
}

/** The chart interval as a unit and a count, or null when it is none (volume, unknown, blank). */
export function intervalUnitOf(code: string | null | undefined): { unit: IntervalUnit; count: number } | null {
  const b = bucketingOf(code);
  if (b === null) return null;
  if (b.mode === 'ticks') return { unit: 'tick', count: b.count };
  if (b.mode === 'calendar') return { unit: 'month', count: monthsOf(b) };
  if (b.mode !== 'interval' || !(b.seconds > 0)) return null;
  for (const unit of ['week', 'day', 'hour', 'minute', 'second'] as const) {
    const size = UNIT_SECONDS[unit];
    if (b.seconds % size === 0) return { unit, count: b.seconds / size };
  }
  return null;
}

/** Whether a units form shows a chart at `at`; no unit (a volume interval) always shows. */
export function unitsShow(units: DrawingIntervalUnits['units'], at: { unit: IntervalUnit; count: number } | null): boolean {
  if (at === null) return true;
  const entry = units[at.unit];
  if (entry === undefined) return true;
  if (entry === false) return false;
  return (entry.from === undefined || at.count >= entry.from) && (entry.to === undefined || at.count <= entry.to);
}

const isUnits = (value: unknown): value is Record<string, unknown> & { units: unknown } => isRecord(value) && 'units' in value;

/** A count inside the unit's bounds, or undefined. */
function readCount(unit: IntervalUnit, v: unknown): number | undefined {
  const [lo, hi] = INTERVAL_UNIT_BOUNDS[unit];
  return typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi ? v : undefined;
}

/** A stored units form as a fresh record, or null when it limits nothing. */
export function readIntervalUnits(value: unknown): DrawingIntervalUnits | null {
  if (!isUnits(value) || !isRecord(value.units)) return null;
  const units: DrawingIntervalUnits['units'] = {};
  for (const unit of INTERVAL_UNITS) {
    const entry = value.units[unit];
    if (entry === false) {
      units[unit] = false;
      continue;
    }
    if (!isRecord(entry)) continue;
    const from = readCount(unit, entry.from),
      to = readCount(unit, entry.to);
    if (from === undefined && to === undefined) continue;
    units[unit] = { ...(from === undefined ? {} : { from }), ...(to === undefined ? {} : { to }) };
  }
  return Object.keys(units).length === 0 ? null : { units };
}

const MAX_CODE = 64;
const readCode = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() !== '' && v.length <= MAX_CODE ? v.trim() : undefined);

/**
 * A stored or requested range as a fresh record, or null when it names no
 * bound at all: an empty range limits nothing, so it is the same as none and
 * is not kept. A bound that is not a non-blank string is dropped on its own.
 */
export function readIntervalRange(value: unknown): DrawingIntervalRange | null {
  if (!isRecord(value)) return null;
  const from = readCode(value.from),
    to = readCode(value.to);
  if (from === undefined && to === undefined) return null;
  return { ...(from === undefined ? {} : { from }), ...(to === undefined ? {} : { to }) };
}

/** A stored visibility of either form as a fresh record, or null when it limits nothing. */
export function readIntervalVisibility(value: unknown): DrawingIntervalRange | DrawingIntervalUnits | null {
  return isUnits(value) ? readIntervalUnits(value) : readIntervalRange(value);
}

/** A deep copy: a units form's ranges are records of their own. */
export function cloneIntervals<T extends DrawingIntervalRange | DrawingIntervalUnits | undefined>(value: T): T {
  if (value === undefined) return value;
  if (!('units' in value) || value.units === undefined) return { ...value };
  const units: DrawingIntervalUnits['units'] = {};
  for (const [unit, entry] of Object.entries(value.units) as Array<[IntervalUnit, false | { from?: number; to?: number }]>)
    units[unit] = entry === false ? false : { ...entry };
  return { units } as T;
}

/**
 * A version 3 range as the units it shows: per unit the counts whose bar
 * length lies inside it, absent when every count does, `false` when none
 * does. Ticks have no length, so a range never limits them.
 */
export function rangeToUnits(range: DrawingIntervalRange): DrawingIntervalUnits {
  const [lo, hi] = rangeBounds(range);
  const units: DrawingIntervalUnits['units'] = {};
  for (const unit of INTERVAL_UNITS) {
    const size = UNIT_SECONDS[unit];
    if (size === null) continue;
    const [first, last] = INTERVAL_UNIT_BOUNDS[unit];
    const from = Math.max(first, Math.ceil(lo / size)),
      to = Math.min(last, Math.floor(hi / size));
    if (from > to) units[unit] = false;
    else if (from > first || to < last) units[unit] = { from, to };
  }
  return { units };
}

/** The presets of the Visibility submenu. */
export type VisibilityPreset = 'current-and-above' | 'current-and-below' | 'current-only' | 'all';

/** The units a preset writes on a chart at `interval`; null shows the drawing everywhere (`'all'`, or no unit to measure from). */
export function visibilityPreset(preset: VisibilityPreset, interval: string | null | undefined): DrawingIntervalUnits | null {
  const at = intervalUnitOf(interval);
  if (preset === 'all' || at === null) return null;
  const here = INTERVAL_UNITS.indexOf(at.unit);
  const units: DrawingIntervalUnits['units'] = {};
  INTERVAL_UNITS.forEach((unit, i) => {
    const below = i < here,
      above = i > here;
    if (i === here)
      units[unit] =
        preset === 'current-and-above' ? { from: at.count } : preset === 'current-and-below' ? { to: at.count } : { from: at.count, to: at.count };
    else if ((below && preset !== 'current-and-below') || (above && preset !== 'current-and-above')) units[unit] = false;
  });
  return { units };
}
