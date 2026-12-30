import type { TimeScale } from './time-scale.js';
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
/** Chooses the time labels of one chart, and remembers the choice between frames. */
export declare class TimeMarkPicker {
    private _source;
    private _zone;
    private _version;
    /** Bar times ranked so far; the first `_bars` are real, the rest still to come. */
    private _times;
    private _ranks;
    private _bars;
    private _gap;
    private _marks;
    /** Every label of the axis up to the horizon, left to right. The caller clips it to the view. */
    marks(source: TimeMarkSource, request: TimeMarkRequest): readonly TimeMark[];
    /** Bring the ranks up to date with the axis; true when any of them changed. */
    private _rank;
    private _extend;
}
/** The time axis's ranked labels, the same for every pane so their grids line up. Without `marks`, the strided ones. */
export interface TimeLabelFrame {
    /** Dates run on past the last bar. */
    future: boolean;
    boldYear?: boolean | undefined;
    /** Those in view, left to right. */
    marks?: readonly TimeMark[];
}
/** One frame's time labels, or undefined when the option was never set. */
export declare function timeLabelFrame(options: TimeLabelOptions | undefined, picker: TimeMarkPicker, timeScale: TimeScale, dataLayer: TimeMarkSource, timezone: string): TimeLabelFrame | undefined;
