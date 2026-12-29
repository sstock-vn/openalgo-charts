/**
 * Shared data layer (ARCHITECTURE.md §4.1). One per chart. Merges all series by
 * time onto a single logical-index space (0..N-1) so price + volume + indicator
 * panes stay aligned, and so non-trading gaps collapse (an absent time simply
 * has no logical index). Per-series rows are addressable by that shared index.
 */
import type { Bar } from './bar.js';
import type { InstrumentSession } from '../feed/instrument.js';
import type { SessionPhaseSpan } from '../feed/market-status.js';
export type SeriesId = number;
/**
 * Trading hours the time axis follows past the last bar. `Instrument` and
 * `SessionCalendar` both satisfy it.
 */
export interface SessionCalendarSource {
    /** The window active at `utcSeconds`, or else the next one to open; null when none opens. */
    sessionFrom(utcSeconds: number): InstrumentSession | null;
    /**
     * Optional: the phases of the trading day over a range, which session
     * shading and `marketStatusAt` read from the chart's calendar. The axis
     * never calls it. `Instrument` and `SessionCalendar` provide it.
     */
    phaseSpans?(fromUtcSeconds: number, toUtcSeconds: number): readonly SessionPhaseSpan[];
}
export interface IndexedBar {
    index: number;
    bar: Bar;
}
/** Where the visible bars of one series start, and the last time they may carry. */
export interface VisibleSpan {
    start: number;
    lastTime: number;
}
/**
 * Find the bars of `bars` whose logical index lies within [from, to], the way
 * `DataLayer.visibleBars` does (it is built on this), without building its list: `out.start` is the
 * first candidate and `out.lastTime` the time past which none is in view.
 * Returns false when nothing can be.
 *
 * A caller walks `bars` from `start` while `time <= lastTime` and keeps the
 * bars `timeToIndex` answers for, which is the list `visibleBars` returns,
 * in the same order.
 */
export declare function visibleSpan(layer: DataLayer, bars: readonly Bar[], from: number, to: number, out: VisibleSpan): boolean;
/** The last bar of series `id` at or before a logical index, which may be fractional or past the data. */
export declare function barUpTo(layer: DataLayer, id: SeriesId, index: number): Bar | undefined;
/**
 * The bar of series `id` at a logical index, as `visibleBars(id, index, index)[0]`
 * answers it, without building a list: the crosshair, the readout and the
 * snap ask for one bar on every pointer move.
 */
export declare function barAtIndex(layer: DataLayer, id: SeriesId, index: number): Bar | undefined;
export declare class DataLayer {
    private readonly _series;
    private _sortedTimes;
    private readonly _indexByTime;
    /** How many series hold each time on the axis; a time leaves the axis at zero. */
    private readonly _timeRefs;
    private _nextId;
    /** Bumped whenever the time axis changes, so the future plan knows to look again. */
    private _version;
    private _calendar;
    private _future;
    /**
     * Trading hours for the time axis to the right of the last bar, or null for
     * none. With a calendar, the bar after a session's last one is the next
     * session's first, across a night, a weekend or a closed date, so an anchor
     * placed there lands on a time the market will print. Without one, or when
     * the recent bars do not sit in its sessions, the axis continues at the
     * median of the recent bar spacing.
     *
     * This changes where times fall but asks for no frame: the data layer has
     * no way to reach the chart, so a drawing already placed past the last bar
     * stays where it was painted until something repaints. `chart.setSessionCalendar`
     * sets the same and repaints, and so do `SessionCalendar.applyTo` and
     * `Instrument.applyTo`, which go through it; call this directly only where
     * bars or a view change follow anyway.
     */
    setSessionCalendar(calendar: SessionCalendarSource | null): void;
    /** The calendar the time axis follows past the last bar, or null. */
    get sessionCalendar(): SessionCalendarSource | null;
    /** Register a new series; returns its id. */
    createSeries(): SeriesId;
    removeSeries(id: SeriesId): void;
    /**
     * Bulk-load (full replace) one series' data. Input is sorted and
     * de-duplicated by time by a private `sortedUniqueByTime`.
     *
     * The shared index is rebuilt only when the set of times changes, and then
     * only where it changed. Most whole writes do not change the set: a study's
     * plots carry the source's own times, which the source put in the index
     * before any study recomputed, and a colour overlay on the source keeps its
     * times. Ten studies on a long history used to pay for the index two dozen
     * times per tick while it came out unchanged.
     */
    setSeriesData(id: SeriesId, bars: readonly Bar[]): void;
    /**
     * Upsert bars into a series by time (used for history paging / backfill /
     * out-of-order corrections, ARCHITECTURE.md §4.2). Existing times are
     * replaced; new times are inserted; the result stays time-sorted.
     *
     * Prepending older bars shifts every existing logical index up by the
     * inserted count: callers preserve the viewport by re-reading `baseIndex`
     * (the invariant `rightEdge − index` is unchanged, so visible bars don't move).
     */
    addBars(id: SeriesId, bars: readonly Bar[]): void;
    /**
     * Apply a single live bar (ARCHITECTURE.md §4.2 hot path). Returns the kind of
     * change so the chart auto-scrolls only on a genuine right-edge append:
     * - `'append'`: newer than the last bar (advances baseIndex)
     * - `'replace'`: same time as the last bar (intra-bar tick) or an existing time
     * - `'insert'`: an older time inserted into history (late / out-of-order)
     */
    update(id: SeriesId, bar: Bar): 'append' | 'replace' | 'insert';
    private _appendTime;
    /** Number of logical indices (distinct time points across all series). */
    get length(): number;
    /** Logical index of the latest real bar (length - 1), or -1 if empty. */
    get baseIndex(): number;
    /** Changes whenever a time joins or leaves the axis, so what is derived from the times can be kept until it does. */
    get timeVersion(): number;
    indexToTime(index: number): number | undefined;
    timeToIndex(time: number): number | undefined;
    /**
     * Fractional logical index to UTC seconds, interpolating between bars and
     * extrapolating past either edge.
     *
     * `indexToTime` only answers for indices that have a bar. Anything anchored to
     * an arbitrary x (a drawing endpoint, a cursor readout, a projection to the
     * right of the last bar) needs a time for positions *between* bars too, which
     * the gapless axis (§5.3) makes common: everything a weekend or a session
     * break collapsed away lands there. Returns NaN when there is no data.
     *
     * Past the last bar the whole indices are the bar times still to come: from
     * the session calendar when one is set (`setSessionCalendar`), otherwise one
     * median recent spacing apart. Never the last gap alone, which is the gap most
     * likely to be a night or a weekend. Left of the first bar the first gap
     * applies.
     */
    indexToTimeFloat(index: number): number;
    /** UTC seconds to fractional logical index. The inverse of `indexToTimeFloat`. */
    timeToIndexFloat(time: number): number;
    /**
     * The future plan for the current last bars and calendar. A rebuild that
     * leaves the recent bars as they were (a page of older history, a gap filled
     * well to the left) keeps the plan and the times it already generated.
     */
    private _plan;
    /**
     * A series' bars, time-sorted, with no per-call allocation: the read path
     * for anything that recomputes over full history (indicators, transforms).
     * The array is live: treat it as read-only.
     */
    seriesBars(id: SeriesId): readonly Bar[];
    /** All bars of a series paired with their shared logical index. */
    indexedBars(id: SeriesId): IndexedBar[];
    /**
     * Bars of a series whose logical index lies within [fromIndex, toIndex].
     * Binary-searches the (time-sorted) series into the visible time window instead
     * of scanning all bars, so a full repaint costs O(log n + visible) per series,
     * not O(total bars) - the hot path called for autoscale and drawing every frame.
     */
    visibleBars(id: SeriesId, fromIndex: number, toIndex: number): IndexedBar[];
    /** The last bar of a series with its shared logical index, in O(1). */
    lastIndexedBar(id: SeriesId): IndexedBar | null;
    /** Count one more series holding `time`; true when no series held it before. */
    private _retain;
    /**
     * Swap a series' bars and bring the time axis along. The counts say which
     * times entered or left the union, so the work is the series' own change,
     * never every series the chart holds: re-sending the same times touches no
     * index at all, times past the right edge are appended, and anything else
     * is merged in by `_rebuild`.
     */
    private _replaceBars;
    /**
     * Merge `added` (sorted, new to the axis) into it and drop the times no
     * series holds any longer. Indices before the first change keep their value,
     * so a change near the right edge reindexes only what moved. A time that
     * does not order (NaN) cannot be merged, and the union is sorted afresh.
     */
    private _rebuild;
}
