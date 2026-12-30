/**
 * Preset ranges: a named span of history (a day, five days, a month, the year
 * to date) with the interval it reads best at. DOM-free, so the packaged
 * widget and a custom host size and place a range by one set of rules.
 *
 * Two decisions carry it:
 *
 * - **A day is a trading session, not 24 hours.** One NSE day at one minute is
 *   375 bars, and asking a feed for 1,440 minutes back from 10:00 lands in the
 *   previous afternoon. With a session calendar a range walks back through the
 *   calendar's sessions, so a weekend or a closed date is skipped rather than
 *   counted. Without one it counts weekdays, and once bars are loaded it counts
 *   the dates the bars fall on.
 * - **A range ends at the latest bar it has, not at the wall clock.** Before
 *   the open, over a weekend, or with a feed that lags, "one day" is the last
 *   session that traded. The clock sizes the fetch; the bars place the view.
 */
import { type SessionCalendarSource } from '../index.js';
/**
 * How a range measures its span: trading sessions, calendar months or years
 * back, the year to date, or all the history the source has.
 */
export type WidgetRangeUnit = 'session' | 'month' | 'year' | 'ytd' | 'all';
/** A preset range for the bottom bar and `Widget.setRange`. */
export interface WidgetRange {
    /** Stable id: what `setRange` takes and `range()` returns. */
    readonly id: string;
    /** The button's text. */
    readonly label: string;
    /**
     * The interval the range shows. A host that does not offer it gets the
     * nearest interval it does offer (`rangeInterval`).
     */
    readonly interval: string;
    readonly unit: WidgetRangeUnit;
    /** How many units back, for `session`, `month` and `year`. Default 1. */
    readonly count?: number;
}
/** The window a range covers: UTC seconds, both ends inclusive. */
export interface WidgetRangeWindow {
    from: number;
    to: number;
}
export interface RangeWindowOptions {
    /**
     * The instant the range ends at, in UTC seconds: the clock when sizing a
     * fetch, the latest bar when placing a view.
     */
    readonly end: number;
    /** The zone a month, a year and a date without a calendar are counted in. Default `DEFAULT_TIMEZONE`. */
    readonly zone?: string;
    /** Trading hours: a `session` range counts this calendar's sessions. */
    readonly calendar?: SessionCalendarSource | null;
    /**
     * Bars already loaded, oldest first. Without a calendar a `session` range
     * counts the dates they fall on, and `all` starts at the first of them.
     */
    readonly bars?: readonly {
        readonly time: number;
    }[] | undefined;
}
/**
 * The presets the bottom bar offers when the host names none. Each pairs a
 * span with an interval that draws it in a few hundred bars, not tens of
 * thousands: a day at one minute, a year at one day.
 */
export declare const DEFAULT_RANGES: readonly WidgetRange[];
/**
 * The interval a range is shown at, from those `offered`: its own when it is
 * offered, else the nearest time-based one by ratio (a 30-minute range picks
 * 15 minutes or an hour, not 5 minutes), the longer on a tie so the range
 * loads fewer bars. Its own interval when nothing offered is time-based.
 */
export declare function rangeInterval(range: WidgetRange, offered: readonly string[]): string;
/**
 * The window a range covers, ending at `options.end`. A `session` range walks
 * back through the calendar's sessions when there is one; without one it
 * counts the dates of the loaded bars, or weekdays when none are loaded. A
 * month or a year runs from midnight on the same date that far back, the year
 * to date from the first of January, all history from the first loaded bar
 * (or 30 years back before any are loaded). Months, years and dates without a
 * calendar are counted in `options.zone`.
 */
export declare function rangeWindow(range: WidgetRange, options: RangeWindowOptions): WidgetRangeWindow;
