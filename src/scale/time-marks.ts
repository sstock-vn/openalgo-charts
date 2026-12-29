/**
 * Which bars the time axis labels when labels are ranked by what they mark: the
 * first bar of a year before the first of a month, then of a week, of a day,
 * then round clock times, coarser steps first.
 *
 * WHY over the whole axis and not the bars in view: among equals the choice
 * runs left to right, so one that started at the left edge would start
 * somewhere else on every frame of a pan, and the labels would swap under the
 * reader. Chosen over all the bars, a pan only moves them. The cost is paid
 * when the axis or the zoom changes and not per frame: ranks are kept per bar,
 * and a selection is kept for as long as one label is worth the same number of
 * bars.
 */
import { usableZone, zoneOffsetSeconds } from '../feed/time';
import type { TimeScale } from './time-scale';

/**
 * Boundary class of a time-axis label, passed to a custom `timeFormatter` as a
 * hint so a host can render adaptive labels (year at year boundaries, month at
 * month boundaries, day otherwise, clock intraday): parity with common
 * `tickMarkFormatter(time, tickMarkType)` APIs.
 */
export type TickMarkType = 'year' | 'month' | 'day' | 'time' | 'timeWithSeconds';

/** The time axis's labels (`AxisChromeOptions.timeLabels`). */
export interface TimeLabelOptions {
  /**
   * `'stride'` (the default) labels every so many bars and the first bar of each
   * day. `'weighted'` ranks the bars by what they start, a year before a month,
   * a week, a day and a round clock time, and labels the highest that fit
   * `spacing` apart, so a daily chart reads months from afar and days close up.
   * Without a `timeFormatter` a year reads `2026`, a month `Feb`, a day `05 Feb`.
   */
  mode?: 'stride' | 'weighted';
  /** Least distance between two `'weighted'` labels, centre to centre, in media px. Default 80. */
  spacing?: number;
  /**
   * Label the bars still to come, right of the last one, and let the crosshair
   * read their dates. Default false. The label half needs `'weighted'`.
   */
  future?: boolean;
  /** Write the first bar of a year in bold. `'weighted'` only. Default false. */
  boldYear?: boolean;
}

/** One label: the bar it stands under, that bar's time, and what it marks. */
export interface TimeMark {
  index: number;
  time: number;
  type: TickMarkType;
}

export interface TimeMarkRequest {
  /** IANA zone the calendar and the clock are read in. */
  zone: string;
  /** Media px one bar takes. */
  barSpacing: number;
  /** Least distance between two labels, centre to centre, in media px. */
  spacing: number;
  /** Last index in view; beyond the last bar when the view runs past it. */
  to: number;
  /** Go on past the last bar, over the times still to come. */
  future: boolean;
}

/** The part of a `DataLayer` the marks are read from. */
export interface TimeMarkSource {
  readonly baseIndex: number;
  /** Changes whenever a time is added to or taken off the axis. */
  readonly timeVersion: number;
  indexToTime(index: number): number | undefined;
  indexToTimeFloat(index: number): number;
}

const DAY = 86_400;
/** Clock steps, coarsest first. A bar that enters a new one of these takes its rank. */
const CLOCK_STEPS = [6 * 3600, 3 * 3600, 3600, 1800, 900, 300, 60];
/** Ranks: seconds 0, the clock steps 1 to 7, then the calendar. */
const RANK_DAY = CLOCK_STEPS.length + 1;
const RANK_WEEK = RANK_DAY + 1;
const RANK_MONTH = RANK_DAY + 2;
const RANK_YEAR = RANK_DAY + 3;

/**
 * Future bars ranked at a time. The horizon moves in blocks so that scrolling
 * into the empty area does not choose again on every bar it uncovers.
 */
const FUTURE_BLOCK = 128;

const typeOf = (rank: number): TickMarkType =>
  rank === RANK_YEAR ? 'year' : rank === RANK_MONTH ? 'month' : rank >= RANK_DAY ? 'day' : rank > 0 ? 'time' : 'timeWithSeconds';

/**
 * Wall-clock seconds in a zone. The answer comes from `Intl`, and an intraday
 * history runs to tens of thousands of bars, so a week whose two ends share an
 * offset is asked for once. The rare week a zone changes in falls back to half
 * hours, the finest step any zone changes on.
 */
function wallClock(zone: string): (utcSeconds: number) => number {
  let from = NaN,
    to = NaN,
    offset = 0;
  return (t) => {
    if (!(t >= from && t < to)) {
      for (const span of [7 * DAY, 1800]) {
        from = Math.floor(t / span) * span;
        to = from + span;
        offset = zoneOffsetSeconds(from, zone);
        if (zoneOffsetSeconds(to, zone) === offset) break;
      }
    }
    return t + offset;
  };
}

/** The coarsest boundary between two bars, read on wall-clock seconds. */
function rankBetween(prev: number, next: number): number {
  const a = Math.floor(prev / DAY),
    b = Math.floor(next / DAY);
  if (a !== b) {
    const from = new Date(a * DAY * 1000),
      to = new Date(b * DAY * 1000);
    if (from.getUTCFullYear() !== to.getUTCFullYear()) return RANK_YEAR;
    if (from.getUTCMonth() !== to.getUTCMonth()) return RANK_MONTH;
    // Weeks start on Monday; 1970-01-01 was a Thursday.
    return Math.floor((a + 3) / 7) !== Math.floor((b + 3) / 7) ? RANK_WEEK : RANK_DAY;
  }
  for (let i = 0; i < CLOCK_STEPS.length; i++) {
    const step = CLOCK_STEPS[i]!;
    if (Math.floor(prev / step) !== Math.floor(next / step)) return CLOCK_STEPS.length - i;
  }
  return 0;
}

/**
 * The indices kept when each needs `gap` bars to itself: a higher rank first,
 * and among equals the earlier one. Each rank is one merge over what the ranks
 * above it kept, so the whole pass is linear in the bars.
 */
function select(ranks: readonly number[], gap: number): number[] {
  const byRank: number[][] = Array.from({ length: RANK_YEAR + 1 }, () => []);
  for (let i = 0; i < ranks.length; i++) byRank[ranks[i]!]!.push(i);
  let kept: number[] = [];
  for (let rank = RANK_YEAR; rank >= 0; rank--) {
    const level = byRank[rank]!;
    if (level.length === 0) continue;
    const above = kept;
    kept = [];
    let next = 0,
      left = Number.NEGATIVE_INFINITY;
    for (const index of level) {
      while (next < above.length && above[next]! < index) kept.push((left = above[next++]!));
      const right = above[next] ?? Number.POSITIVE_INFINITY;
      if (index - left >= gap && right - index >= gap) kept.push((left = index));
    }
    while (next < above.length) kept.push(above[next++]!);
  }
  return kept;
}

/** Chooses the time labels of one chart, and remembers the choice between frames. */
export class TimeMarkPicker {
  private _source: TimeMarkSource | null = null;
  private _zone = '';
  private _version = -1;
  /** Bar times ranked so far; the first `_bars` are real, the rest still to come. */
  private _times: number[] = [];
  private _ranks: number[] = [];
  private _bars = 0;
  private _gap = 0;
  private _marks: readonly TimeMark[] = [];

  /** Every label of the axis up to the horizon, left to right. The caller clips it to the view. */
  public marks(source: TimeMarkSource, request: TimeMarkRequest): readonly TimeMark[] {
    if (source.baseIndex < 0 || !(request.barSpacing > 0)) return [];
    // The tolerance keeps 80px over 10px bars at eight bars, not nine, when the
    // division lands a hair above the whole number.
    const gap = Math.max(1, Math.ceil(request.spacing / request.barSpacing - 1e-9));
    const ranked = this._rank(source, request, gap);
    if (ranked || gap !== this._gap) {
      this._gap = gap;
      this._marks = select(this._ranks, gap).map((index) => ({ index, time: this._times[index]!, type: typeOf(this._ranks[index]!) }));
    }
    return this._marks;
  }

  /** Bring the ranks up to date with the axis; true when any of them changed. */
  private _rank(source: TimeMarkSource, request: TimeMarkRequest, gap: number): boolean {
    const bars = source.baseIndex + 1;
    let changed = false;
    if (source !== this._source || request.zone !== this._zone || source.timeVersion !== this._version) {
      // A bar's rank is read from its time and the one before it, so every bar
      // ahead of the first change keeps its own: all of them when a live bar
      // lands at the end.
      let keep = 0;
      if (source === this._source && request.zone === this._zone)
        while (keep < bars && keep < this._bars && source.indexToTime(keep) === this._times[keep]) keep++;
      this._times.length = this._ranks.length = keep;
      this._source = source;
      this._zone = request.zone;
      this._version = source.timeVersion;
      this._extend(bars, (i) => source.indexToTime(i)!);
      this._bars = bars;
      changed = true;
    }
    // One label's worth beyond the view, so what stands just off screen does not
    // change the choice at the edge.
    const beyond = request.future ? Math.max(0, Math.ceil(request.to) + gap - source.baseIndex) : 0;
    const horizon = bars + Math.ceil(beyond / FUTURE_BLOCK) * FUTURE_BLOCK;
    if (this._times.length < horizon) {
      this._extend(horizon, (i) => source.indexToTimeFloat(i));
      changed = true;
    } else if (!request.future && this._times.length > bars) {
      this._times.length = this._ranks.length = bars;
      changed = true;
    }
    return changed;
  }

  private _extend(length: number, timeAt: (index: number) => number): void {
    const wall = wallClock(this._zone);
    let prev = this._times.length > 0 ? wall(this._times[this._times.length - 1]!) : NaN;
    for (let i = this._times.length; i < length; i++) {
      const time = timeAt(i);
      if (!Number.isFinite(time)) return;
      const now = wall(time);
      this._times.push(time);
      // The first bar turned over from nothing: it opens a day, and no more is known.
      this._ranks.push(i === 0 ? RANK_DAY : rankBetween(prev, now));
      prev = now;
    }
  }
}

/** The time axis's ranked labels, the same for every pane so their grids line up. Without `marks`, the strided ones. */
export interface TimeLabelFrame {
  /** Dates run on past the last bar. */
  future: boolean;
  boldYear?: boolean | undefined;
  /** Those in view, left to right. */
  marks?: readonly TimeMark[];
}

/** The labels standing on indices `from` to `to`. A long history has thousands, and each is read every frame. */
function marksIn(marks: readonly TimeMark[], from: number, to: number): readonly TimeMark[] {
  const at = (index: number): number => {
    let lo = 0,
      hi = marks.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (marks[mid]!.index < index) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };
  return marks.slice(at(from), at(to + 1));
}

/** One frame's time labels, or undefined when the option was never set. */
export function timeLabelFrame(
  options: TimeLabelOptions | undefined,
  picker: TimeMarkPicker,
  timeScale: TimeScale,
  dataLayer: TimeMarkSource,
  timezone: string,
): TimeLabelFrame | undefined {
  if (options === undefined) return undefined;
  const { mode, spacing = 80, future = false, boldYear } = options;
  if (mode !== 'weighted') return { future };
  const { from, to } = timeScale.visibleRange();
  const marks = picker.marks(dataLayer, { zone: usableZone(timezone), barSpacing: timeScale.barSpacing, spacing, to, future });
  // A bar either side: a label is kept by its rounded pixel, which can fall on the edge.
  return { future, boldYear, marks: marksIn(marks, Math.floor(from) - 1, Math.ceil(to) + 1) };
}
