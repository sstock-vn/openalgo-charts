/**
 * Point & Figure (ARCHITECTURE.md §6A). Columns of X (up) / O (down); a new
 * column starts only after a reversal of `reversal` boxes.
 *
 * Construction method (`method`):
 *  - `'hl'` (default, and what every desk means by P&F): each source bar's
 *    **high** extends an X column and its **low** extends an O column; the
 *    opposite extreme triggers the reversal test.
 *  - `'close'`: only the close is considered (the older, coarser variant).
 *
 * Box sizing (`mode`):
 *  - `'fixed'`: a constant `boxSize` (the classic).
 *  - `'percent'`: `price × percent / 100`, re-resolved when each column opens.
 *  - `'atr'`: `ATR(period) × multiplier` (Wilder), re-resolved per column.
 *  - `'atrPercent'`: `ATR(period) × percent / 100`, a box that is a share of the ATR.
 *
 * A box is a price level, the lower edge of its glyph: an X column fills each
 * level its high reaches and an O column each level its low reaches, so a low
 * of 17.99 under an X column at 20 has not reached 17 and is no three-box
 * reversal. Levels are counted on the box grid, so a price that touches one
 * exactly reaches it on a decimal box too (100.3 / 0.1 is 1002.9999999999999).
 *
 * Each emitted column is a Bar spanning the column's price range, with up =
 * close ≥ open (X) and down = close < open (O). A column's `high` is the
 * **exclusive top edge** of its highest box, so `[low, high)` is exactly the
 * price span the glyph stack occupies. Every column also carries the `boxSize`
 * it was built with, so the renderer never needs to be told separately (which
 * is the only way variable-box modes can render correctly).
 */
import type { Bar } from '../model/bar.js';
import { type ISeriesTransform } from './transform.js';
export type PointFigureMethod = 'hl' | 'close';
export type PointFigureBoxMode = 'fixed' | 'percent' | 'atr' | 'atrPercent';
export interface PointFigureOptions {
    /** Box size for `mode: 'fixed'`. Required unless another mode is chosen. */
    boxSize?: number | undefined;
    /** Boxes of counter-move needed to start a new column. Default 3; floored, at least 1. */
    reversal?: number | undefined;
    /** Which prices drive the column. Default `'hl'`. */
    method?: PointFigureMethod | undefined;
    /** How the box size is resolved. Default `'fixed'`. */
    mode?: PointFigureBoxMode | undefined;
    /** Box as a percentage of price for `mode: 'percent'`, or of the ATR for `'atrPercent'` (e.g. `0.5` = 0.5%). */
    percent?: number | undefined;
    /** ATR lookback for `mode: 'atr'` and `'atrPercent'`. Default 14; floored, at least 1. */
    atrPeriod?: number | undefined;
    /** ATR multiplier for `mode: 'atr'`. Default 1. */
    atrMultiplier?: number | undefined;
}
/** A P&F column. Carries the box size it was built with (modes vary it). */
export interface PointFigureColumn extends Bar {
    /** Price height of one box in this column: one X or O glyph. */
    boxSize: number;
    /** Number of boxes (glyphs) stacked in this column. */
    boxes: number;
}
/**
 * Streaming Wilder ATR. Reports the running TR mean during warmup. Shared with
 * Renko; tier-internal. It is pushed priced bars only: both transforms skip a
 * gap first (`isPriced`), as one NaN range would hold it at NaN for good.
 */
export declare class WilderAtr {
    private readonly _period;
    private _prevClose;
    private _sum;
    private _n;
    private _atr;
    constructor(period: number);
    reset(): void;
    push(bar: Bar): void;
    /** Current ATR, or NaN before any bar. */
    value(): number;
}
export declare class PointFigureTransform implements ISeriesTransform {
    private readonly _reversal;
    private readonly _method;
    private readonly _mode;
    private readonly _fixedBox;
    private readonly _percent;
    private readonly _atrMult;
    private readonly _atr;
    /** Box size of the column currently forming. */
    private _box;
    /** +1 X, -1 O, 0 = no column established yet. */
    private _dir;
    /** Column bounds as integer box indices under `_box`. */
    private _top;
    private _bot;
    private _time;
    /** Volume of the bars in the column in progress (transform.ts addVolume). */
    private _volume;
    constructor(options: PointFigureOptions);
    /** The fixed box size, for `mode: 'fixed'`. NaN in variable modes. */
    get boxSize(): number;
    reset(): void;
    clone(): PointFigureTransform;
    /**
     * Box size for a column opening at `price`. Falls back to the last valid box,
     * then to 1% of price, then to 1, so a degenerate ATR/price never throws or
     * emits a zero-height column.
     */
    private _resolveBox;
    private _column;
    push(bar: Bar): Bar[];
    flush(): Bar[];
}
