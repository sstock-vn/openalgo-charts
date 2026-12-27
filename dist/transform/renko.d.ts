/**
 * Renko bricks (ARCHITECTURE.md §6A). Each box-size move emits one brick.
 * Renders with the candlestick renderer (brick = a body). A reversal is a
 * single box like any other step, so the first brick against the trend is
 * drawn back over the last one rather than after a two-box move from its far
 * side: deterministic and incremental for live updates.
 *
 * Brick sizing (`mode`), the same choices as point and figure:
 *  - `'fixed'` (default): a constant `boxSize`.
 *  - `'percent'`: `price × percent / 100`, re-resolved as each brick forms.
 *  - `'atr'`: `ATR(atrPeriod) × atrMultiplier` (Wilder), re-resolved as each
 *    brick forms.
 *  - `'atrPercent'`: `ATR(atrPeriod) × percent / 100`, a brick that is a share of the ATR.
 *
 * Prices (`method`): `'close'` (default) moves bricks on the close alone;
 * `'hl'` walks the bar's low and high in the order the bar most likely traded
 * them (low first on an up bar, high first on a down bar), so a long wick can
 * form bricks the close never reaches.
 */
import type { Bar } from '../model/bar.js';
import { type ISeriesTransform } from './transform.js';
import { type PointFigureBoxMode } from './point-figure.js';
export interface RenkoOptions {
    /** Brick height in price for `mode: 'fixed'`. The constructor throws unless it is above 0. */
    boxSize?: number | undefined;
    /** How the brick height is resolved. Default `'fixed'`. */
    mode?: PointFigureBoxMode | undefined;
    /** Brick as a percentage of price for `mode: 'percent'`, or of the ATR for `'atrPercent'`. */
    percent?: number | undefined;
    /** ATR lookback for `mode: 'atr'` and `'atrPercent'`. Default 14; floored, at least 1. */
    atrPeriod?: number | undefined;
    /** ATR multiplier for `mode: 'atr'`. Default 1. */
    atrMultiplier?: number | undefined;
    /** Which prices move the bricks. Default `'close'`. */
    method?: 'close' | 'hl' | undefined;
}
export declare class RenkoTransform implements ISeriesTransform {
    private readonly _mode;
    private readonly _fixed;
    private readonly _percent;
    private readonly _atrMult;
    private readonly _method;
    private readonly _atr;
    private _box;
    private _edge;
    /** Volume of the bars pushed since the last brick (transform.ts addVolume). */
    private _volume;
    constructor(options: RenkoOptions);
    reset(): void;
    clone(): RenkoTransform;
    /**
     * Brick height for a brick starting at `price`. Falls back to the last valid
     * height, then to 1% of price, then to 1, so a degenerate ATR or price never
     * throws or forms a zero-height brick.
     */
    private _resolve;
    /**
     * Boxes `p` has moved from the edge. Both are counted on the box grid, so a
     * move of exactly one decimal box is one: compared as prices, 200 one-box
     * moves of 0.05 formed 199 bricks.
     */
    private _moved;
    /** The edge `dir` boxes on, computed on the grid rather than added, so a run of bricks never drifts off it. */
    private _next;
    push(bar: Bar): Bar[];
}
