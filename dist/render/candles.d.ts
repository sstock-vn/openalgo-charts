/**
 * Candlestick renderer (ARCHITECTURE.md §6). Pure geometry helpers are split
 * out for unit testing; drawing happens in the bitmap (device-px) scope.
 */
import type { Bar } from '../model/bar.js';
import type { SeriesStyle } from './series-style.js';
import type { ChartTheme } from '../theme.js';
export interface CandleStyle {
    upColor: string;
    downColor: string;
    borderUpColor: string;
    borderDownColor: string;
    wickUpColor: string;
    wickDownColor: string;
    borderVisible: boolean;
    wickVisible: boolean;
    /**
     * Paint the body at all. Off leaves the candle as its outline and wick, which
     * is what a settings dialog's "Body" switch means.
     *
     * Distinct from `hollow`, which empties only the UP candles and is the
     * hollow-candle chart type. This empties both, and it is the one switch here
     * that can legitimately leave nothing drawn: with borders off as well, a
     * candle is reduced to its wick. That is two deliberate switches rather than
     * an accident, so it is honoured rather than second-guessed.
     */
    bodyVisible?: boolean;
    /** Draw up-candle bodies as outlines only (hollow candles). */
    hollow?: boolean;
    /**
     * "Color bars based on previous close": a bar is up when it closed above the
     * bar before it rather than above its own open. Body, border and wick all
     * follow the same verdict, so the candle never disagrees with itself.
     */
    colorByPreviousClose?: boolean;
    /** Per-bar body-width scale 0..1 (volume candles); 1 = full width. */
    widthScale?: (bar: Bar) => number;
}
export declare const DEFAULT_CANDLE_STYLE: CandleStyle;
/**
 * A candle style from a series style: the style over the theme, plus the
 * type's own switches (`hollow`, `widthScale`). The 2D registry and the GPU
 * backend both resolve through this, so a new option is threaded once.
 */
export declare function resolveCandleStyle(s: SeriesStyle, theme: ChartTheme, extra?: Partial<CandleStyle>): CandleStyle;
/**
 * Pure: optimal candle body width in device px for a given bar spacing. Leaves
 * a ~1px gap between candles, keeps a minimum of 1px, and matches odd/even
 * parity with the wick so the body stays symmetric about the (1px) wick.
 */
export declare function optimalBarWidth(barSpacing: number, dpr: number): number;
/**
 * Level-of-detail tier for one candle.
 *
 * - `full`: the body (and any border) is distinguishable from the wick, so all
 *   of it is drawn.
 * - `wick`: the body would repaint exactly the pixels the wick already covered,
 *   so it is skipped. This is not an approximation: `optimalBarWidth` matches
 *   the body's odd/even parity to the wick's, which collapses the two to the
 *   same width and the same `x` once bars get tight, and the wick's high-low
 *   span always contains the body's open-close span. Same rect, same colour,
 *   twice the work.
 */
export type CandleTier = 'full' | 'wick';
/**
 * Pure: whether a candle's body still shows once it is this narrow.
 *
 * Only returns `wick` when the body is provably invisible under the wick, so a
 * chart drawn at either tier is pixel-identical. Anything that could make the
 * body read differently - a hollow candle's outline, a border wide enough to
 * survive, a body colour that differs from the wick's, a hidden wick with
 * nothing to hide behind - stays `full`.
 *
 * `bodyW` is the per-bar width, so a volume candle whose `widthScale` has
 * narrowed it is judged on what it will actually draw.
 */
export declare function candleTier(bodyW: number, wickW: number, style: CandleStyle): CandleTier;
/** Where one candle lands, in device px. Every field is an integer. */
export interface CandleGeometry {
    /** Bar centre. */
    cx: number;
    /** Left edge of the body. */
    bodyX: number;
    /** Body width after any per-bar scale, never below 1. */
    bodyW: number;
    /** Left edge of the wick. */
    wickX: number;
    /** Wick width: 1 device px per whole unit of `dpr`. */
    wickW: number;
}
/**
 * Pure: the device-pixel rectangle geometry of one candle. This is the single
 * source of the snapping and parity rules, so a second backend rasterising
 * candles with its own primitives lands on the same pixels as `drawCandles`.
 *
 * `widthScale` is the per-bar body scale a volume candle applies (1 = the
 * full `optimalBarWidth`). It is clamped to 0.05..1: a zero-volume bar still
 * has to show a sliver of body, and nothing may grow past the gap.
 */
export declare function candleGeometry(x: number, barSpacing: number, dpr: number, widthScale?: number): CandleGeometry;
export interface CandleDrawItem {
    /** Bar center x, media px. */
    x: number;
    bar: Bar;
    /**
     * Close of the bar immediately before this one when that bar is not itself in
     * `items`, which is the case for the first visible bar after a scroll. Only
     * read when `colorByPreviousClose` is on, and only for the first item.
     */
    prevClose?: number;
}
/**
 * Draw candles onto a bitmap-scope context. `priceToY` and `x` are media-px;
 * everything is multiplied by `dpr` and snapped to device pixels here.
 */
export declare function drawCandles(ctx: CanvasRenderingContext2D, items: readonly CandleDrawItem[], priceToY: (price: number) => number, barSpacing: number, dpr: number, style?: CandleStyle): void;
