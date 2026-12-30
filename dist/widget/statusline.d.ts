import type { Bar, Chart } from '../index.js';
import { type WidgetContext } from './context.js';
export interface StatuslineOptions {
    /** BCP 47 tag for number formatting. Default: the runtime's. */
    locale?: string | undefined;
    /**
     * Show the market status from the chart's session calendar, while the
     * chart's "Session state" switch is on. Nothing shows without a calendar
     * that lays out phases. Default false.
     */
    marketStatus?: boolean;
    /** Clock for the market status, in milliseconds. Default `Date.now`. */
    now?: (() => number) | undefined;
}
export interface StatuslineHandle {
    readonly el: HTMLElement;
    /** Put a transient message at the right. `error` tints it. */
    setMessage(text: string, kind?: 'info' | 'error'): void;
    /**
     * The title: symbol, optional exchange, and the interval code. Changing a
     * title already set clears the readings until the chart's primary data is
     * next replaced, since the bars still on the chart are the previous title's.
     */
    setSymbol(symbol: string, exchange: string, interval: string): void;
    /**
     * Show a bar's readings and hold them. Null lets the row follow the latest
     * bar again, as it does while the pointer is away.
     */
    setBar(bar: Bar | null, time: number | null): void;
    /** Re-read the chart's switches and repaint. */
    refresh(): void;
    destroy(): void;
}
/**
 * Decimals a price is printed with: the price scale's own, so the row agrees
 * with the axis, floored at two so a reading a trader compares against a level
 * survives the comparison (the same floor the engine puts under a study pane).
 */
export declare const MIN_PRICE_DIGITS = 2;
export declare function priceDigits(chart: Chart): number;
export declare function mountStatusline(ctx: WidgetContext, host: HTMLElement, opts?: StatuslineOptions): StatuslineHandle;
