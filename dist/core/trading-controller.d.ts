/**
 * Trading visualization API (ARCHITECTURE.md §9). A data-driven layer on top of
 * the chart: your app pushes exchange state (positions, orders, trades) and the
 * chart renders labelled price-line "pills" (with a cancel/close button and
 * drag-to-modify) plus trade-fill markers; user interaction is relayed back as
 * `trading:*` events for the app to send to the exchange. Original,
 * framework-free API.
 */
import type { IPrimitive, PrimitiveHost, PrimitiveRenderContext, ZOrder } from '../primitives/primitive.js';
import type { TickSchedule } from '../feed/tick-schedule.js';
export type PositionSide = 'long' | 'short';
export type TradingOrderSide = 'buy' | 'sell';
export type TradingOrderType = 'limit' | 'stop' | 'stop_limit';
export type TradeMarkerVariant = 'chevron' | 'bubble' | 'count';
export type TradingLineVariant = 'standard' | 'line-only';
export type TradingLineStyle = 'solid' | 'dashed' | 'dotted';
export interface TradingPosition {
    id: string;
    side: PositionSide;
    entryPrice: number;
    size: number;
    pnlText?: string;
    pnlPercent?: string;
    color?: string;
    readOnly?: boolean;
    variant?: TradingLineVariant;
}
export interface TradingOrder {
    id: string;
    type: TradingOrderType;
    side: TradingOrderSide;
    price: number;
    size: number;
    parentId?: string;
    bracketRole?: 'tp' | 'sl';
    color?: string;
    lineStyle?: TradingLineStyle;
    lineWidth?: number;
    readOnly?: boolean;
    draggable?: boolean;
    variant?: TradingLineVariant;
}
export interface TradingTrade {
    id: string;
    side: TradingOrderSide;
    price: number;
    size: number;
    /** Execution time in milliseconds. */
    timestamp: number;
    variant?: TradeMarkerVariant;
    color?: string;
    label?: string;
}
export interface TradingSyncPayload {
    positions?: TradingPosition[];
    orders?: TradingOrder[];
    trades?: TradingTrade[];
}
/** Payload of `trading:order_modify`: an order line was dragged and released. */
export interface TradingOrderModifyEvent {
    orderId: string;
    newPrice: number;
    previousPrice: number;
}
/** Payload of `trading:bracket_modify`: a take-profit or stop-loss leg was dragged and released. */
export interface TradingBracketModifyEvent {
    parentId: string | undefined;
    bracketRole: 'tp' | 'sl';
    newPrice: number;
}
export interface TradingColors {
    long: string;
    short: string;
    order: string;
    tp: string;
    sl: string;
    buy: string;
    sell: string;
}
export interface TradingSettings {
    longColor?: string;
    shortColor?: string;
    orderColor?: string;
    tpColor?: string;
    slColor?: string;
    buyColor?: string;
    sellColor?: string;
}
/** What the controller needs from the chart (the Chart implements this). */
export interface TradingHost {
    addPrimitive(p: IPrimitive): void;
    removePrimitive(p: IPrimitive): void;
    subscribeClick(cb: (externalId: string) => void): void;
    subscribeDrag(onDrag: (externalId: string, price: number) => void, onDragEnd?: (externalId: string, price: number) => void): void;
    /** Optional: route trading events onto the chart's unified `chart.on(...)` bus. */
    emit?(event: string, payload: unknown): void;
    /**
     * Optional: the instrument's tick schedule when the layer is built. The
     * layer is built on first use, often after the instrument was applied, and
     * applying one does not build it early: building it subscribes to drags,
     * which makes every `ns-resize` price line on the chart draggable.
     */
    tickSchedule?(): TickSchedule | null;
}
export declare const DEFAULT_TRADING_COLORS: TradingColors;
/** Self-contained trade-fill markers (chevron / bubble / count) over the plot. */
export declare class TradeMarkersPrimitive implements IPrimitive {
    private _trades;
    private _colors;
    private _host;
    constructor(colors: TradingColors);
    attached(host: PrimitiveHost): void;
    detached(): void;
    zOrder(): ZOrder;
    autoscaleInfo(): null;
    setTrades(trades: TradingTrade[]): void;
    setColors(colors: TradingColors): void;
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
}
export declare class TradingController {
    private readonly _host;
    private readonly _positions;
    private readonly _orders;
    private readonly _trades;
    private readonly _listeners;
    private readonly _dragPrev;
    private _colors;
    private _markers;
    private _ticks;
    constructor(host: TradingHost);
    on(event: string, cb: (payload: unknown) => void): () => void;
    off(event: string, cb: (payload: unknown) => void): void;
    private _emit;
    setSettings(settings: TradingSettings): void;
    getSettings(): TradingColors;
    /**
     * Snap dragged order and bracket lines, and the price their modify events
     * carry, to the instrument's ticks. Null, the default, passes the pointer's
     * price through unrounded, as it always has. The host's own validation stays
     * authoritative either way; this only stops a drag previewing a price the
     * instrument cannot trade at. `Instrument.applyTo` and
     * `chart.setTickSchedule` set it, so call this after either to override it.
     */
    setTickSchedule(schedule: TickSchedule | null): void;
    setPositions(positions: readonly TradingPosition[]): void;
    setOrders(orders: readonly TradingOrder[]): void;
    setTrades(trades: readonly TradingTrade[]): void;
    addTrade(trade: TradingTrade): void;
    upsertOrder(order: TradingOrder): void;
    removeOrder(id: string): void;
    syncState(payload: TradingSyncPayload): void;
    /**
     * Refresh a position's P&L pill in place, without recreating its line: the
     * pill reads `pnlText`, then `pnlPercent` in brackets. Either one left out
     * keeps what the pill showed. The host formats both, since only it knows
     * the account's currency and how it rounds.
     */
    updatePositionPnl(id: string, pnlText?: string, pnlPercent?: string): void;
    /**
     * The form that also takes the P&L as a number, which nothing ever read:
     * the pill shows `pnlText` and `pnlPercent` only.
     *
     * @deprecated Removed in 3.0.0. Leave the number out: `updatePositionPnl(id, pnlText, pnlPercent)` (since
     * 2.6.0) sets the same pill.
     */
    updatePositionPnl(id: string, unrealizedPnl: number, pnlText?: string, pnlPercent?: string): void;
    getPositions(): TradingPosition[];
    getOrders(): TradingOrder[];
    getTrades(): TradingTrade[];
    clear(): void;
    private _renderTrades;
    private _sync;
    private _sig;
    /** Info segment for a position: live P&L text (side/size live in badge/qty). */
    private _positionPill;
    private _positionOpts;
    private _orderOpts;
    private _onClick;
    private _onDrag;
    private _onDragEnd;
}
