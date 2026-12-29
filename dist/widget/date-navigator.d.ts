/**
 * Date and range navigation for a host: load the history a request needs
 * through the host's own loader, then place it with the chart's public
 * viewport and time conversion. DOM-free, so the packaged widget and a custom
 * host apply one set of rules.
 *
 * Three decisions carry it:
 *
 * - **A date names a bar by its calendar day, not by its stamp.** Daily bars
 *   arrive stamped at local midnight, at the session open or at UTC midnight,
 *   so a typed date is before its own bar in two of those three. Bars a day or
 *   longer are therefore counted from the local midnight of their first day;
 *   shorter bars keep their stamp, and an instant in an overnight or weekend
 *   gap moves to the next session.
 * - **History stays contiguous.** Missing history is older bars prepended to
 *   what is loaded, never a detached window, because the gapless axis would
 *   draw a detached window as if it continued straight into the live tail.
 * - **The placement is the last thing that happens.** It runs after the
 *   accepted load and only for the request, instrument and chart it was made
 *   for, so an obsolete answer cannot move the view and a later refresh keeps
 *   the anchor it finds.
 */
import { type Bucketing, type Chart } from '../index.js';
/** A date to show, or an explicit range. UTC seconds throughout. */
export interface DateNavigationTarget {
    /** The date to show, or the start of the range. */
    from: number;
    /**
     * Inclusive end of a range: bars that open at or before it, a bar a day or
     * longer counting from the local midnight of its first day. Omit to centre
     * `from` at the current zoom.
     */
    to?: number;
}
/**
 * What one call to a host history loader achieved. `loaded` means older bars
 * reached the chart; `empty` means the windows it inspected held none, though
 * older history may still exist; `exhausted` means the source has nothing
 * older; `limited` means a retention limit stopped it; `unavailable` means
 * history cannot load now (no loader, replay, a paused source).
 */
export type HistoryReach = 'loaded' | 'empty' | 'exhausted' | 'limited' | 'unavailable';
/**
 * `placed`: the request is in view. `partial`: something is in view, but
 * history stops after the requested start or the range is wider than the
 * chart. `no-data`: nothing to show, the view is unchanged. `unsupported`:
 * the interval has no time buckets (tick or volume bars), so it has no dates
 * to go to. `invalid`: `from` or `to` is not a finite time, `to` is before
 * `from`, or (from `setRange`) the range id is not one the widget has.
 * `cancelled`: a newer request, a context change or destruction took over.
 * `error`: the history loader failed; the result's `error` says how.
 */
export type DateNavigationStatus = 'placed' | 'partial' | 'no-data' | 'unsupported' | 'invalid' | 'cancelled' | 'error';
export interface DateNavigationResult {
    status: DateNavigationStatus;
    /** Open time of the first bar the placement shows. */
    from?: number | undefined;
    /** Open time of the last bar the placement shows. */
    to?: number | undefined;
    /** Why loaded history stops after the requested start. */
    history?: Exclude<HistoryReach, 'loaded'>;
    /** The range held more bars than the chart can show at its narrowest spacing; its start is in view. */
    clipped?: boolean;
    error?: Error;
}
export interface DateNavigatorOptions {
    /** The chart to place. A function is read again after every load, for a host that rebuilds its chart. */
    chart: Chart | (() => Chart | null);
    /**
     * Prepend older primary bars reaching back to `time`, resolving once they
     * are on the chart. Called again while it adds bars and `time` is not yet
     * reached. Omit to navigate loaded history only.
     */
    loadHistory?(time: number, signal: AbortSignal): Promise<HistoryReach>;
    /** Interval code of the primary bars. Default: the chart's data context. */
    interval?(): string | undefined;
}
/** The clock or calendar buckets of `code`, or null when it has none a date can name. */
export declare function timeBuckets(code: string | undefined): Bucketing | null;
/**
 * Loads missing history, then places a date or an explicit UTC range. One
 * request at a time: a new `goTo` supersedes the one in flight, whose promise
 * settles `cancelled` without touching the view.
 */
export declare class DateNavigator {
    private readonly _options;
    private _abort;
    private _destroyed;
    constructor(options: DateNavigatorOptions);
    goTo(target: DateNavigationTarget): Promise<DateNavigationResult>;
    /** Abandon the request in flight. Bars it already loaded stay. */
    cancel(): void;
    destroy(): void;
    private _chart;
    private _run;
}
