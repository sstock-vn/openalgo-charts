/**
 * Shades the hours outside the regular session: pre-open, post-close and
 * extended hours, read from a session calendar.
 *
 * On an extended-hours chart the bars before the opening and after the close
 * look exactly like the session's own, and a move made on thin pre-open volume
 * is easy to read as one the whole market made. A faint wash behind those bars
 * says which is which without a legend.
 *
 * The phases come from the calendar as spans, not from a question per bar: the
 * spans of the visible time are laid out once and kept while a pan stays inside
 * them, and each span becomes one rect found by a binary search over the bar
 * times. The cost per frame follows the sessions in view, not the bars. With a
 * gapless axis a span shows only where bars fall in it, so a regular-hours feed
 * shades nothing, and daily or longer bars, which have no part of the day to
 * show, are skipped.
 */
import type { Chart } from '../core/chart.js';
import type { SessionPhaseSource } from '../feed/market-status.js';
import type { IPrimitive, PrimitiveHost, PrimitiveRenderContext, ZOrder } from './primitive.js';
export interface SessionShadeOptions {
    /**
     * The hours to shade by. Absent or null, the chart's own calendar is read
     * each frame (`chart.setSessionCalendar`, `Instrument.applyTo`), so the
     * shade follows the instrument and clears when the chart drops its hours.
     */
    calendar?: SessionPhaseSource | null;
    /** Wash behind pre-open bars; null leaves them unshaded. Default: a faint tint of the theme's line colour. */
    preColor?: string | null;
    /** Wash behind post-close bars; null leaves them unshaded. Default: a faint amber. */
    postColor?: string | null;
    /** Wash behind extended-hours bars; null leaves them unshaded. Default: a faint tint of the theme's axis text. */
    extendedColor?: string | null;
    /** Draw at all. Default true. */
    visible?: boolean;
}
/** What `attachSessionShading` returns: the shade's controls, and its removal. */
export interface SessionShading {
    /** Change some options; the rest keep their values. */
    setOptions(patch: SessionShadeOptions): void;
    /** The options in force. */
    options(): SessionShadeOptions;
    /** Take the shade off the chart. Calling it again does nothing. */
    destroy(): void;
}
export declare class SessionShade implements IPrimitive {
    private _opts;
    private _host;
    /** The spans last laid out, the source they came from and the time they cover. */
    private _cache;
    constructor(options?: SessionShadeOptions);
    attached(host: PrimitiveHost): void;
    detached(): void;
    /** Behind the series, like any background: the candles stay crisp over it. */
    zOrder(): ZOrder;
    /** A wash has no price and never widens the range. */
    autoscaleInfo(): null;
    /** Never hit, so every click reaches the bars and drawings under it. */
    hitTest(): null;
    hitBounds(): null;
    options(): SessionShadeOptions;
    setOptions(patch: SessionShadeOptions): void;
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
    /**
     * The spans over `[from, to)`, laid out again only when the view leaves the
     * time the last answer covered. That answer reaches a view's width, and at
     * least a day, past each side, so a pan reuses it.
     */
    private _spans;
}
/**
 * Shade a chart's pre-open, post-close and extended hours. Nothing is shaded
 * until a host calls this. The shade sits behind the series in the price pane,
 * follows that pane when it moves, and fills the pane maximized over it. A
 * chart carries one: a second call returns the same shading with the new
 * options merged in.
 */
export declare function attachSessionShading(chart: Chart, options?: SessionShadeOptions): SessionShading;
