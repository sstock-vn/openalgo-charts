/**
 * Shaded band between two indicator plots: the Ichimoku cloud, a Bollinger
 * channel, a Keltner envelope.
 *
 * A pair of lines is not the same picture as a filled region: the fill is what
 * makes "price is above the cloud" or "the cloud flipped" readable at a glance,
 * and which side is on top is itself the signal. So the band is drawn as two
 * runs (one where A leads, one where B does) and the crossings between them
 * are split at the exact intersection rather than at the nearest bar, or the
 * colours would bleed a bar past every flip.
 */
import type { IPrimitive, PrimitiveHost, PrimitiveRenderContext, ZOrder } from './primitive.js';
/**
 * Vertical gradient across the band, graded between two prices rather than
 * two pixel rows.
 *
 * The stops are anchored in PRICE, not in pixels, because that is what the
 * shading is claiming: a band graded from its 70 level down to its 30 means
 * those levels, and a viewport-relative gradient would slide off them the
 * moment the pane is panned or the scale re-fits.
 */
export interface FillGradient {
    /** Price the top stop sits at. Omitted: the band's own highest value. */
    topValue?: number;
    /** Price the bottom stop sits at. Omitted: the band's own lowest value. */
    bottomValue?: number;
    topColor: string;
    bottomColor: string;
}
export interface IndicatorFillOptions {
    /** Fill colour where the first series is above the second. */
    colorUp: string;
    /** Fill colour where the second is above the first. */
    colorDown: string;
    /** 0..1. Defaults to 0.12: a band must not drown the candles it sits behind. */
    opacity?: number;
    /**
     * Set to grade the band instead of flat-filling it, in place of
     * `colorUp`/`colorDown`. A point carrying its own `color` still overrides it.
     * Unset leaves the two-colour fill exactly as it was.
     */
    gradient?: FillGradient | undefined;
}
/** One bar's pair of values; `null` where either plot has no value yet. */
export interface FillPoint {
    /** Logical index on the shared time axis (fractional is fine). */
    index: number;
    a: number | null;
    b: number | null;
    /**
     * Paints this bar onward in one colour, for a band shaded by something other
     * than which line leads: trend state, a regime, a third series. The run is
     * split at the bar where the colour changes, or at the preceding intersection
     * if the plots cross into that bar. Overrides both point and band gradients.
     */
    color?: string | undefined;
    /**
     * Price-anchored gradient starting at this bar, or at the preceding intersection
     * when the plots cross into it. Undefined uses the band's gradient.
     */
    gradient?: FillGradient | undefined;
}
export declare class IndicatorFill implements IPrimitive {
    private _points;
    /** The band's lowest and highest value, for a gradient that names no prices; measured once per set of points. */
    private _extent;
    private _opts;
    private _host;
    private _visible;
    constructor(options: IndicatorFillOptions);
    attached(host: PrimitiveHost): void;
    detached(): void;
    /** Behind the series, so the lines and candles stay crisp on top of it. */
    zOrder(): ZOrder;
    /** The plots it spans already drive the scale; the fill must not widen it. */
    autoscaleInfo(): null;
    /** Points in index order, one per bar, as a study's plots are. */
    setPoints(points: readonly FillPoint[]): void;
    setOptions(patch: Partial<IndicatorFillOptions>): void;
    setVisible(on: boolean): void;
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
}
