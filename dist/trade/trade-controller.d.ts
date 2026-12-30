/**
 * Trade controller (ARCHITECTURE.md §9.3), read-only by design: the order
 * engine owns the write path. The single
 * source of truth: it reconciles order/position book snapshots into on-chart
 * primitives (add/update/remove) and pushes LTP into them for live P&L. On a
 * reconnect, a fresh snapshot is diffed against current primitives, so vanished
 * orders are removed (STALE handling) with no special code path.
 */
import type { IPrimitive, InstrumentKey } from '../index.js';
import type { Order, Position } from './types.js';
/** Where the controller attaches/detaches its primitives (the chart implements this). */
export interface TradeHost {
    addPrimitive(p: IPrimitive): void;
    removePrimitive(p: IPrimitive): void;
}
export declare class TradeController {
    private readonly _host;
    private readonly _orderLines;
    private readonly _markers;
    private readonly _brackets;
    private readonly _ltp;
    constructor(host: TradeHost);
    /**
     * Reconcile a full book snapshot. Idempotent: safe to call on every update or reconnect.
     *
     * Pass the chart's `instrument` to draw only its rows. A book covers the whole
     * account, and without it every working order is drawn on this chart and
     * joins its autoscale: a futures order at 52000 stretches an equity chart to
     * 52000, and an order on another exchange sits at a plausible price where a
     * drag would modify it. Rows of other instruments drawn before are removed.
     */
    reconcile(orders: readonly Order[], positions: readonly Position[], instrument?: InstrumentKey): void;
    private _reconcileOrderLines;
    private _reconcilePositions;
    /**
     * Decide which brackets to draw, without touching the host. `covered` names the
     * exact orders those brackets account for; every other working order still
     * needs a line of its own.
     */
    private _planBrackets;
    private _applyBrackets;
    /**
     * Push a last price; updates the live P&L / distance on bound primitives.
     * Without `exchange` it reaches every row of the symbol, as it always has.
     * Name it when the book spans exchanges, or an NSE tick moves a BSE row's
     * P&L. A row that names no exchange takes it either way, as `reconcile`
     * matches such a row to an instrument.
     */
    onLtp(symbol: string, ltp: number, exchange?: string): void;
    /** The last price pushed for a row's own exchange, else for its symbol. */
    private _ltpOf;
    /**
     * The position a `position:`, `bracket-sl:` or `bracket-tp:` hit id names,
     * `::close` included, with its exchange and product: the row a close or a
     * stop edit is for. Undefined for any other id, or one nothing drawn
     * carries any more.
     */
    positionOf(externalId: string): Position | undefined;
    /** Test/introspection helpers. */
    orderLineCount(): number;
    positionCount(): number;
    bracketCount(): number;
}
