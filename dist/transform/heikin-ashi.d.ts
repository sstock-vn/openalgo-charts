/**
 * Heikin Ashi (ARCHITECTURE.md §6A). 1:1 with input bars (keeps real times);
 * renders with the candlestick renderer.
 *   haClose = (o+h+l+c)/4
 *   haOpen  = first: (o+c)/2 ; else (prevHaOpen + prevHaClose)/2
 *   haHigh  = max(h, haOpen, haClose) ; haLow = min(l, haOpen, haClose)
 */
import type { Bar } from '../model/bar.js';
import { type ISeriesTransform } from './transform.js';
export declare class HeikinAshiTransform implements ISeriesTransform {
    private _prevOpen;
    private _prevClose;
    reset(): void;
    clone(): HeikinAshiTransform;
    push(bar: Bar): Bar[];
}
