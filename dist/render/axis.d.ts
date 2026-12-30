/**
 * Axis label rendering (ARCHITECTURE.md §6, §5.3). Price axis (right strip) and
 * time axis (bottom strip). Time labels switch from clock to date at a day
 * boundary in the chart's configured zone, IST by default; gaps are already
 * collapsed by the logical-index time scale.
 *
 * Past the tick ladders, the file also owns the chrome that lives on the axis
 * strips: the countdown to the next bar close inside the last-price tag, the
 * crosshair's date pill, the corner session clock, and the priority rule that
 * decides which price-axis label survives a pile-up. All of it is opt-in, and an
 * axis nobody configured draws what it always drew.
 */
import type { PriceScale } from '../scale/price-scale.js';
import type { TimeScale } from '../scale/time-scale.js';
import type { DataLayer } from '../model/data-layer.js';
import type { TickMarkType, TimeLabelFrame } from '../scale/time-marks.js';
export type { TickMarkType } from '../scale/time-marks.js';
export interface AxisStyle {
    textColor: string;
    lineColor: string;
    font: string;
    /** Which percent ticks carry a sign. Default 'always'. */
    percentSign?: 'always' | 'negative' | undefined;
}
export declare const DEFAULT_AXIS_STYLE: AxisStyle;
export interface PlotLayout {
    plotWidth: number;
    plotHeight: number;
    priceAxisWidth: number;
    timeAxisHeight: number;
    /** Left inset (px) reserved for a left price axis; 0 when there is no left axis. */
    plotLeft: number;
}
/**
 * A clock reading UTC seconds (fractional allowed).
 *
 * Live chrome takes one of these rather than calling `Date.now()` itself: a test
 * has to hold time still, replay runs on the time of the bar being replayed, and
 * a terminal that trusts the exchange's clock over the browser's has to be able
 * to substitute its own. A renderer that reached for the global clock could
 * serve none of the three.
 */
type ClockSource = () => number;
/** Height of a price-axis tag in media px: last price, crosshair, price line. */
export declare const AXIS_TAG_HEIGHT = 16;
/** Labels that fit in `plotHeight`, clamped so a tiny pane still shows a ladder. */
export declare function priceTickCount(plotHeight: number): number;
/**
 * The prices an axis of this height can label, before any tag claims a slot:
 * the one ladder the labels and a grid standing on them both read.
 */
export declare function priceLadder(priceScale: PriceScale, plotHeight: number): number[];
/** Height of the last-price tag once the countdown adds its second row. */
export declare const AXIS_TAG_HEIGHT_COUNTDOWN = 28;
/**
 * How much of the price axis one label occupies, in device px, and how hard it
 * fights for the space. `y` is the label's centre, the same y its renderer
 * positions on.
 */
export interface AxisLabelBand {
    /** Centre of the label, device px. */
    y: number;
    /** Full height of the label, device px. */
    height: number;
    /** Higher wins a contested slot. See `AXIS_LABEL_PRIORITY`. */
    priority: number;
}
/**
 * Priority order for price-axis labels, highest first. The rule behind the
 * numbers: a label is worth more the less recoverable it is from the rest of the
 * axis, and the more directly the user asked for it.
 *
 *  - `crosshair`     the reading under the cursor. The user is pointing at it.
 *  - `lastPrice`     where the market is now. Nothing outranks it but the cursor.
 *  - `priceLine`     a level the user placed: an order, a stop, a target. It is
 *                    theirs, and it is the one they are watching for a touch.
 *  - `sessionLevel`  a session high or low drawn by a study. Derived, but not
 *                    reconstructible by eye.
 *  - `previousClose` yesterday's close. Same class, and less often the reason
 *                    the chart is open, so it yields to a live session extreme.
 *  - `seriesValue`   the current reading of a plotted series, typically an
 *                    indicator's. A reader can recover it by following the line
 *                    to the edge, so it yields to every level above it, but it
 *                    is the number the line exists to communicate and a plain
 *                    tick beside it is the more expendable of the two.
 *  - `tick`          the plain ladder. The one label a reader can interpolate
 *                    from its neighbours, so it is the one to drop.
 *
 * The gaps are wide on purpose: a host with a level of its own can slot it
 * between two of these without editing the table.
 */
export declare const AXIS_LABEL_PRIORITY: {
    readonly crosshair: 100;
    readonly lastPrice: 90;
    readonly priceLine: 70;
    readonly sessionLevel: 50;
    readonly previousClose: 40;
    readonly seriesValue: 30;
    readonly tick: 10;
};
/**
 * Decide which labels may draw. Returns one flag per input band, in input order:
 * true to draw, false to suppress.
 *
 * Greedy in priority order, so a high-priority label always survives and takes
 * the lower-priority ones overlapping it down with it. Ties break on input
 * order rather than arbitrarily, so two labels of equal rank resolve the same
 * way on every frame instead of trading places and flickering.
 *
 * `minGap` is the clear space demanded between two labels on top of their own
 * heights, in device px: touching tags still read as mush, so a couple of pixels
 * of daylight is part of not overlapping.
 */
export declare function resolveAxisLabels(bands: readonly AxisLabelBand[], minGap?: number): boolean[];
/**
 * Where labels go when none may be dropped: moved apart until `step` separates
 * each two, in the order of their values and as near them as that allows. One
 * label may be `fixed` (the last price, whose tag has to sit on its line); the
 * rest go above or below it. Answers in input order, NaN for a label with no
 * place of its own, and null when the strip cannot hold them all.
 */
export declare function stackAxisLabels(ys: readonly number[], step: number, bounds: {
    top: number;
    bottom: number;
}, fixed?: {
    y: number;
    height: number;
}): number[] | null;
/**
 * Draw price tick labels in an axis strip (bitmap scope). On the right the
 * strip starts at `layout.plotWidth` and the labels are left-aligned into it;
 * on the left it ends at `layout.plotLeft` (absolute pane coordinates, not the
 * shifted plot frame) and they are right-aligned. The separator sits at the
 * strip's inner edge either way.
 *
 * `reserved` lists the bands other labels have already claimed (last price,
 * price lines, session levels). A tick colliding with one of them is dropped
 * rather than drawn through it. Omit it and every tick draws, exactly as before.
 */
export declare function drawPriceAxis(ctx: CanvasRenderingContext2D, priceScale: PriceScale, layout: PlotLayout, dpr: number, style?: AxisStyle, reserved?: readonly AxisLabelBand[], side?: 'left' | 'right'): void;
/**
 * Whether two instants fall on different IST dates, as `isNewIstDay` answers it
 * but without its two dates and two part objects per call: the time axis asks
 * for every bar in view on every frame of a pan. IST keeps one offset all
 * year, so the date is the day count of the shifted instant, taken the way a
 * `Date` takes it (whole milliseconds, then days); an instant a `Date` cannot
 * hold is a new day, as it is there.
 */
export declare function isNewIstDayCount(prevUtcSeconds: number, utcSeconds: number): boolean;
/**
 * Draw time tick labels along the bottom axis strip (bitmap scope).
 *
 * `timezone` is the IANA zone the labels read in; absent means the shipped
 * default. A custom `timeFormatter` still owns the label text, but it is handed
 * a `tickMark` hint computed on the same zone, so a host formatter and a default
 * one agree on where the day turns over.
 *
 * `labels` with `marks` hands over labels already chosen by what they mark
 * (`TimeMarkPicker`) in place of the strided grid; `boldYear` writes the first
 * bar of a year bold.
 */
export declare function drawTimeAxis(ctx: CanvasRenderingContext2D, timeScale: TimeScale, dataLayer: DataLayer, layout: PlotLayout, dpr: number, style?: AxisStyle, timeFormatter?: (utcSeconds: number, tickMark?: TickMarkType) => string, timezone?: string, labels?: TimeLabelFrame): void;
/** The last price's up and down fills, and the text written on them. */
interface LastPriceColors {
    up: string;
    down: string;
    text: string;
}
/** Anything that can answer "what time is bar `index`", i.e. a `DataLayer`. */
export interface BarTimeSource {
    indexToTime(index: number): number | undefined;
    readonly baseIndex: number;
}
/**
 * Bar interval in seconds, read back from the last `sample` bars. 0 when the
 * series says nothing usable (empty, a single bar, timestamps that never
 * advance).
 *
 * Median and not mean, for the reason `sessionStartIndices` uses a median: an
 * overnight break, a holiday or a feed outage leaves gaps orders of magnitude
 * wider than the timeframe and an average would chase them. Median and not
 * minimum either, which is the other tempting reading: a backfilled duplicate or
 * a conflated tick lands two bars a second apart and would halve the answer.
 *
 * Only the tail is sampled. The countdown wants the cadence the feed is running
 * at now, not the one a year of history was recorded at, and a chart that
 * switched timeframe mid-session should follow within a screen of bars.
 */
export declare function medianBarInterval(bars: BarTimeSource, sample?: number): number;
/** The countdown row inside the last-price tag. Absent or `visible: false` draws no row. */
export interface BarCountdownOptions {
    /** Draw the row. Unset or false leaves the tag exactly one line, as before. */
    visible?: boolean;
    /** UTC seconds now. Never `Date.now()` reached for here, see `ClockSource`. */
    now: ClockSource;
    /** Open time (UTC seconds) of the last bar on the chart. */
    lastBarTime: number;
    /** Bar interval in seconds, e.g. from `medianBarInterval`. */
    intervalSec: number;
}
/**
 * Seconds left before the bar that opened at `lastBarTime` closes. Null when
 * there is nothing to count: no readable interval, or a clock that gave up.
 *
 * Past the close the answer rolls into the next bar's cycle rather than sitting
 * at zero or going negative, so a feed that is a little late with the new bar
 * shows a countdown that keeps running instead of a stalled 00:00:00. At the
 * exact instant of a close it therefore reads a full interval: that is the bar
 * which just started, and it is the honest answer even before its first tick
 * arrives.
 */
export declare function barCountdownSeconds(lastBarTime: number, intervalSec: number, nowSeconds: number): number | null;
/**
 * `HH:MM:SS` for a countdown. Null (nothing to count) reads `--:--:--` rather
 * than vanishing: the caller asked for the row, so the row appears and says it
 * has no cadence to work from. A row that silently disappeared would look like
 * the option had not taken effect.
 *
 * Hours are not capped at 24. A daily bar counts down from 24:00:00 and a weekly
 * one from further out; truncating either would be a lie about which bar closes.
 */
export declare function formatCountdown(seconds: number | null): string;
/** Height of the last-price tag in device px, with or without the countdown row. */
export declare function lastPriceTagHeight(dpr: number, countdown?: boolean): number;
/** Shared placement keeps left-axis collision reservations aligned with their tags. */
export declare function axisTagY(y: number, plotHeight: number, tagHeight: number, side: 'left' | 'right'): number | null;
/**
 * Where a strip's value tags go, in device px. The last-price tag keeps its
 * place and outranks the rest; those are dropped where they collide, or moved
 * apart with `stack` while the strip has room. `at` answers per price, NaN for
 * a tag that does not draw; `reserved` is what the tick labels must avoid.
 */
export declare function placeValueTags(scale: PriceScale, last: {
    price: number;
    countdown: boolean;
} | null, prices: readonly number[], plotHeight: number, dpr: number, side: 'left' | 'right', stack: boolean): {
    at: number[];
    reserved: AxisLabelBand[] | undefined;
};
/** What a value tag shows besides its number. */
export interface ValueTagLook {
    /** Whose value it is, in a tag of its own on the plot's side of the axis. */
    name?: string | undefined;
    /** Drawn as an outline on this background instead of filled: a value that is not the latest. */
    outline?: string | undefined;
    /** Its centre in device px, when it was moved off its value to stand clear of another. */
    at?: number | undefined;
}
/**
 * The current value of one plotted series, as a tag in the price-axis strip.
 *
 * This is the last-price tag's smaller sibling and is deliberately the same
 * shape, because it means the same thing: where this line is right now. What it
 * does not get is the dashed line across the plot, since the series already
 * draws itself all the way to the edge, nor the bar countdown, which belongs to
 * the instrument and not to a study computed from it.
 *
 * The price is formatted by the scale the series maps to, so a tag reads at the
 * same precision as the ticks above and below it.
 */
export declare function drawSeriesValueTag(ctx: CanvasRenderingContext2D, priceScale: PriceScale, price: number, fill: string, layout: PlotLayout, dpr: number, style?: AxisStyle, side?: 'left' | 'right', look?: ValueTagLook): void;
/**
 * The last price's dashed line across the plot, coloured up or down. Updates
 * cheaply with every live tick. Draws nothing for a price off the plot.
 */
export declare function drawLastPriceLine(ctx: CanvasRenderingContext2D, priceScale: PriceScale, price: number, up: boolean, layout: PlotLayout, dpr: number, colors?: LastPriceColors): void;
/** How `drawLastPriceTag` fills its tag and what it adds under the price. */
export interface LastPriceTagOptions {
    colors?: LastPriceColors;
    /** The bar-close countdown, as a second row, when it is visible. */
    countdown?: BarCountdownOptions | undefined;
    /** The strip the tag sits in. Default 'right'. */
    side?: 'left' | 'right';
    /** The instrument's name, in a tag beside the price. */
    name?: string | undefined;
}
/**
 * The last price's filled tag on an axis strip, coloured up or down, with the
 * bar-close countdown under the price when one is given. At the plot edges
 * the tag moves to stay inside; the line keeps the quoted value. Draws nothing
 * for a price off the plot.
 */
export declare function drawLastPriceTag(ctx: CanvasRenderingContext2D, priceScale: PriceScale, price: number, up: boolean, layout: PlotLayout, dpr: number, style?: AxisStyle, { colors, countdown, side, name }?: LastPriceTagOptions): void;
/** Look of the crosshair's date pill on the time axis. */
interface TimePillStyle {
    /** Pill fill. */
    background: string;
    /** Label colour on that fill. */
    textColor: string;
    /** Optional hairline outline, for a theme where fill and strip sit close together. */
    border?: string;
    /** Corner radius in media px. Default 4. */
    radius?: number;
    /**
     * Opaque under-fill. The pill is drawn on the overlay canvas over tick labels
     * already on the base canvas, so a translucent theme colour would let one show
     * through the other; pass the theme background to cut it out cleanly.
     */
    backplate?: string;
}
/**
 * The crosshair's date pill on the time axis: a filled rounded pill carrying the
 * hovered timestamp, drawn over the tick row so it reads as a separate object
 * rather than as one more tick label that happens to be a different colour.
 *
 * `centerX` and `topY` are device px, `topY` being the top of the time-axis
 * strip (the axis separator). The pill is clamped at the left edge so a cursor
 * on the first bar does not push half its date off the canvas. The caller owns
 * the label text, and with it the zone it was formatted in.
 */
export declare function drawTimeAxisPill(ctx: CanvasRenderingContext2D, label: string, centerX: number, topY: number, dpr: number, style: TimePillStyle, axisStyle?: AxisStyle): void;
/** The corner session clock. Absent or `visible: false` leaves the corner empty. */
export interface SessionClockOptions {
    /** Draw the clock. Unset or false draws nothing at all. */
    visible?: boolean;
    /** UTC seconds now. Never `Date.now()` reached for here, see `ClockSource`. */
    now: ClockSource;
    /** IANA zone the clock reads in; unset means the shipped default. */
    timezone?: string;
    /** Second row carrying the zone's offset from UTC. Default true. */
    showOffset?: boolean | undefined;
}
/**
 * A zone's offset from UTC, written the way a trading desk writes it: `UTC+5:30`,
 * `UTC-4`, and plain `UTC` at zero. Minutes appear only when there are any, so
 * the common whole-hour zones stay short in a corner that has no room to spare.
 */
export declare function formatUtcOffset(offsetSeconds: number): string;
/**
 * A live wall clock in the corner where the price axis meets the time axis: the
 * one rectangle on the chart that no series, tick or tag ever occupies.
 *
 * Formatted in the chart's configured zone, so a trader on a New York chart
 * reads New York's clock and not their laptop's, with the zone's offset under it
 * to say which clock that is. The offset is read at the instant on the clock,
 * which is what makes it right on both sides of a DST changeover.
 *
 * Coordinates come from `layout` and are plot-relative, matching `drawPriceAxis`.
 */
export declare function drawSessionClock(ctx: CanvasRenderingContext2D, layout: PlotLayout, dpr: number, opts: SessionClockOptions, style?: AxisStyle): void;
export declare function scaleFont(font: string, dpr: number): string;
/**
 * The countdown row's options, or undefined when there is nothing to count. The
 * interval is read back from the bars rather than configured: the chart is
 * never told its own timeframe, and a chart that switched timeframe mid-session
 * has to follow within a screen of bars.
 */
export declare function barCountdownFrame(bars: BarTimeSource, now: () => number): BarCountdownOptions | undefined;
