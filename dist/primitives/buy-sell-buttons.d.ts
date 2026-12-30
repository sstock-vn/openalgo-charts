/**
 * Inline Buy/Sell button panel (ARCHITECTURE.md §9). An on-chart trade
 * panel docked inside the plot: a SELL button (bid), a quantity chip, and a BUY
 * button (ask), drawn on the overlay canvas so it stays fixed while the chart
 * pans/zooms. Clicks hit-test to `${id}:sell` / `${id}:buy` / `${id}:qty`, which
 * the chart routes through `subscribeClick`: the app places the order. Prices
 * update cheaply on every tick (`setPrices` / `setMark`).
 */
import type { IPrimitive, PrimitiveHost, PrimitiveRenderContext, PrimitiveHit, ZOrder } from './primitive.js';
import type { WatermarkPosition } from './watermark.js';
export interface BuySellButtonsOptions {
    /** Stable id prefix; hit-tests emit `${id}:sell` / `${id}:buy` / `${id}:qty`. Default `trade`. */
    id?: string;
    /** Corner to dock to. Default `top-left`. */
    position?: WatermarkPosition;
    /**
     * Gap from the plot edges in media px. A number applies to both axes; pass
     * `{ x, y }` to offset independently (e.g. clear an OHLC legend at the top).
     */
    margin?: number | {
        x: number;
        y: number;
    };
    /** Quantity shown in the centre chip (e.g. lots or absolute qty). */
    qty?: string | number;
    /** Buy button color (defaults to the theme `buy`). */
    buyColor?: string;
    /** Sell button color (defaults to the theme `sell`). */
    sellColor?: string;
    /** Button labels. Default `BUY` / `SELL`. */
    buyLabel?: string;
    sellLabel?: string;
    /** Show the price line above each label. Default true. */
    showPrices?: boolean;
    /**
     * Uniform size multiplier for the whole panel: box, gaps and type. Default 1.
     * A dense trading layout wants these smaller so they do not crowd the pane's
     * legend rows. Clamped to 0.6..1.5; below that the labels stop being legible.
     */
    scale?: number;
}
export declare class BuySellButtons implements IPrimitive {
    private readonly _id;
    private readonly _position;
    private readonly _mx;
    private readonly _my;
    private readonly _scale;
    private readonly _btnW;
    private readonly _qtyW;
    private readonly _h;
    private readonly _buyLabel;
    private readonly _sellLabel;
    private readonly _showPrices;
    private _qty;
    private _buyColor?;
    private _sellColor?;
    private _bid;
    private _ask;
    private _host;
    private _sellRect;
    private _buyRect;
    private _qtyRect;
    constructor(options?: BuySellButtonsOptions);
    attached(host: PrimitiveHost): void;
    detached(): void;
    zOrder(): ZOrder;
    autoscaleInfo(): null;
    /** Distinct bid/ask (shows a spread on the two buttons). */
    setPrices(bid: number, ask: number): void;
    /** Single mark price shown on both buttons (when there is no bid/ask). */
    setMark(price: number): void;
    setQty(qty: string | number): void;
    setColors(buyColor?: string, sellColor?: string): void;
    private _origin;
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
    private _fmt;
    private _drawButton;
    private _drawChip;
    /** Trace a rect rounded on the left or right pair of corners only. */
    private _roundedSide;
    hitTest(x: number, y: number, _rc: PrimitiveRenderContext): PrimitiveHit | null;
}
