/**
 * OpenAlgo trade adapter (ARCHITECTURE.md §10.0). Implements the order engine's
 * OrderFeed over OpenAlgo REST (`/api/v1/placeorder`, `/modifyorder`,
 * `/cancelorder`) plus orderbook/positionbook fetches for reconciliation.
 *
 * Payloads match the local OpenAlgo docs: `placeorder` requires
 * strategy/symbol/action/exchange/pricetype/product/quantity; `modifyorder`
 * additionally requires the full order context, so we cache each order's context
 * (from place + the order book) and merge the patch on modify. Book responses
 * return string quantities/prices, which are decoded to numbers. Fetch is
 * injectable for offline tests; verify field names against your OpenAlgo build.
 *
 * Two guarantees live HERE rather than in `OrderEngine`, because the largest
 * consumer drives this class directly and never constructs the engine:
 *
 * - **Reading the book fails closed.** An unmappable enum or an unreadable
 *   number never becomes a tradable order. See `decodeOrder`.
 * - **The analyzer/live mode is checked, not claimed.** See `getServerMode`.
 */
import type { OrderFeed, PlaceRequest, TradeMode } from '../trade/order-engine.js';
import type { Order, OrderStatus, Position } from '../trade/types.js';
import { type OrderConstraints } from '../trade/validation.js';
import { type TradingCapabilitySource } from './trading-capabilities.js';
/** How hard `place` checks the server's mode against the caller's. */
export type ModeCheck = 'off' | 'auto' | 'always';
export interface OpenAlgoTradeConfig {
    baseUrl: string;
    apiKey: string;
    /** Optional host/broker restrictions; omitted preserves the existing OpenAlgo path. */
    capabilities?: TradingCapabilitySource;
    /**
     * Instrument constraints for the advisory pre-trade check on `place`, looked
     * up per order. Return undefined when the instrument is unknown; the
     * universal checks below still apply.
     *
     * Optional because most of the value needs no configuration: a quantity that
     * is NaN, negative or fractional is wrong for every Indian instrument and is
     * rejected without knowing anything about the symbol. Supply this to add the
     * freeze limit and the lot grid, which do need instrument data.
     */
    constraints?: (symbol: string, exchange: string) => OrderConstraints | undefined;
    /**
     * Turn off the feed-level duplicate guard. Default false, i.e. the guard is
     * on. Only set true if a layer above already owns idempotency AND you have
     * read why that is usually the wrong call: see `_claimToken`.
     */
    disableIdempotency?: boolean;
    /** Strategy label sent with orders (OpenAlgo groups by strategy). */
    strategy?: string;
    /** Default product when a request doesn't specify one. */
    defaultProduct?: 'CNC' | 'NRML' | 'MIS';
    fetchImpl?: typeof fetch;
    /**
     * Mode guard on `place`. Default `'auto'`, which is described in full on
     * `_assertMode`. `'always'` checks both directions and refuses when the
     * server cannot be asked; `'off'` restores the pre-1.6 behaviour of trusting
     * the caller's `mode` outright.
     */
    verifyMode?: ModeCheck;
    /** How long a server-mode reading stays usable, in ms. Default 5000. */
    modeCacheMs?: number;
    /**
     * Called after an order book fetch that had to quarantine rows. Fail-closed
     * parsing drops nothing silently: a host that shows the book must be able to
     * tell the trader that part of it could not be read.
     */
    onDecodeIssue?: (snapshot: OrderBookSnapshot) => void;
    /** Clock, injectable so the mode cache is testable without real timers. */
    now?: () => number;
}
export declare class OpenAlgoTradeFeed implements OrderFeed {
    private readonly _config;
    private readonly _fetch;
    private readonly _strategy;
    private readonly _defaultProduct;
    private readonly _ctx;
    private readonly _modifies;
    private _bookRead;
    /**
     * Client order ids this feed has put on the wire, and whether the outcome is
     * known. A claimed-but-unresolved entry blocks a repeat. See `_claimToken`.
     */
    private readonly _claimed;
    private readonly _verifyMode;
    private readonly _modeCacheMs;
    private readonly _now;
    private _mode?;
    private _modeAt;
    constructor(config: OpenAlgoTradeConfig);
    private _post;
    /**
     * Read the analyzer mode the SERVER is in.
     *
     * Analyzer mode is a server-side global in OpenAlgo: `get_analyze_mode()`
     * decides where every order goes, and it is flipped at
     * `POST /api/v1/analyzer/toggle`. It is not a per-order flag, there is no
     * mode field on the placeorder payload, and one added there would be read by
     * nothing. So this client never asserts a mode. It asks for the server's,
     * and `place` refuses when the answer disagrees with the caller's belief.
     *
     * Answers younger than `maxAgeMs` are reused, so a host that polls the books
     * (whose sandbox responses carry the mode already) never pays for this call.
     */
    getServerMode(maxAgeMs?: number): Promise<TradeMode>;
    /** The last server-mode reading, if one is still within `maxAgeMs`. */
    serverMode(maxAgeMs?: number): TradeMode | undefined;
    private _freshMode;
    /**
     * Refuse to send when the server's mode contradicts the caller's.
     *
     * The default is asymmetric because the two mistakes do not cost the same.
     * Believing you are on the sandbox while the server is live spends real
     * money, so `analyzer` demands a positive answer and probes for one when the
     * cache is cold. Believing you are live while the server is sandboxed is bad
     * but costs nothing, so `live` uses only what the cache already knows and
     * never adds a round trip to a real order. `verifyMode: 'always'` probes in
     * both directions.
     *
     * A caller that passes no mode at all is not checked: it has claimed nothing,
     * so there is nothing to contradict.
     */
    private _assertMode;
    /**
     * Advisory pre-trade quantity check, applied to EVERY order type.
     *
     * Advisory is the operative word: a user with devtools can call the broker
     * directly, so this cannot be a risk control. It is here because the broker's
     * RMS rejection arrives after a round trip and reads like a server error,
     * while this reads like the mistake it is, immediately.
     *
     * It lives in the feed rather than only in `OrderEngine` because the engine is
     * skippable. OpenAlgo's own terminal calls `place` directly and never
     * constructs an engine, so a guarantee reachable only through the engine is
     * not a guarantee for the largest consumer of this library.
     */
    private _assertQuantity;
    /**
     * Refuse a client order id this feed has already put on the wire.
     *
     * The costs are not symmetric, which is the whole argument. Holding a claim
     * too long costs one deliberate click after a banner. Releasing it too early
     * costs a doubled live position that nobody asked for, discovered later, quite
     * possibly on a leveraged intraday product.
     *
     * So a claim is released ONLY when the request provably never left. A non-ok
     * HTTP response, a timeout, an aborted socket: all of those mean the response
     * did not arrive, and say nothing whatsoever about whether the order did. Those
     * stay claimed and are reported as ambiguous.
     *
     * Enforcement note, because the boundary matters: this stops THIS FEED sending
     * the same id twice. It cannot make the broker deduplicate. Two browser tabs
     * are two feeds and two ledgers, and OpenAlgo's placeorder carries no client
     * order id field, so end-to-end idempotency is not available on this wire.
     * What is available, and what this delivers, is that a double-clicked button
     * or a retried promise does not become two orders.
     */
    private _claimToken;
    get capabilities(): TradingCapabilitySource | undefined;
    /**
     * Place an order through OpenAlgo's placeorder route.
     *
     * An order without `exchange` goes to `NSE`, and one without `product` takes
     * the feed's `defaultProduct`. Both defaults are documented and hosts place
     * through them, so they stay through 2.x. `modify()` is stricter on purpose:
     * it never guesses an exchange or product for an order the book does not
     * describe, since a guess there moves a live order somewhere its owner did
     * not put it. A host that trades on any other exchange passes `exchange`
     * with every order.
     *
     * Every refusal before the request is sent is a pre-flight error, so the
     * caller can correct and retry knowing nothing reached the broker.
     */
    place(request: PlaceRequest & {
        mode: TradeMode;
    }): Promise<{
        orderId: string;
    }>;
    /**
     * Whether a client order id is known to have reached the broker.
     *
     * `'ambiguous'` is the one worth handling: the request left and the outcome is
     * unknown, so the order may be live. A host should say so and offer the order
     * book, not a retry button.
     */
    tokenState(token: string): 'unknown' | 'inflight' | 'sent' | 'ambiguous';
    /**
     * Release a claim after the host has established what really happened, for
     * instance by finding no such order in a freshly fetched book.
     *
     * Deliberately manual. Nothing in this library can safely decide on its own
     * that an ambiguous order did not reach the exchange.
     */
    releaseToken(token: string): void;
    modify(orderId: string, changes: {
        price?: number;
        triggerPrice?: number;
        qty?: number;
    }): Promise<void>;
    private _modify;
    cancel(orderId: string): Promise<void>;
    /**
     * Fetch the order book, keeping the rows that could not be read.
     *
     * `getOrders` returns the first half of this. A host that renders the book
     * needs the second half too: "2 rows from the broker could not be read" is a
     * thing the trader must see, and a quietly shorter list is not.
     */
    getOrderBook(): Promise<OrderBookSnapshot>;
    /** Fetch the order book for reconciliation (maps to broker-agnostic orders). */
    getOrders(): Promise<DecodedOrder[]>;
    /**
     * Fetch the position book for reconciliation. One row per symbol, exchange
     * and product. Throws rather than answer when the book or any row in it
     * cannot be read: a failed position read is unknown, not flat.
     */
    getPositions(): Promise<Position[]>;
}
export interface RawOrder {
    orderid?: string;
    symbol?: string;
    exchange?: string;
    action?: string;
    pricetype?: string;
    product?: string;
    quantity?: number | string;
    filled_quantity?: number | string;
    price?: number | string;
    trigger_price?: number | string;
    order_status?: string;
}
interface RawPosition {
    symbol?: string;
    exchange?: string;
    product?: string;
    quantity?: number | string;
    average_price?: number | string;
}
export type OrderDecodeCode = 'MISSING' | 'NON_FINITE' | 'RANGE' | 'UNKNOWN_ENUM';
export interface OrderDecodeIssue {
    /** Where it went wrong, e.g. `orders[3].action`. */
    path: string;
    code: OrderDecodeCode;
    /** What a readable value looks like, in words the trader can act on. */
    expected: string;
    /** The offending value, stringified and clipped. Never the whole payload. */
    got: string;
}
/** A book row that had no honest order form, kept for diagnosis. */
export interface QuarantinedRow {
    issue: OrderDecodeIssue;
    raw: RawOrder;
}
export interface OrderBookSnapshot {
    /** Rows that decoded, including any whose status is `unknown`. */
    orders: DecodedOrder[];
    quarantined: QuarantinedRow[];
}
/**
 * An order read from the book.
 *
 * Identical to `Order` except that `status` may be `unknown`: a broker status
 * this adapter cannot map is reported as unknown rather than asserted to be
 * working. Unknown is not terminal, so a later snapshot can still rescue the
 * row, and every consumer that gates on `status === 'working'` treats it as
 * untradable, which is the point.
 *
 * The member is widened here rather than in `OrderStatus` because widening the
 * shared union is a change to `src/trade/types.ts`, deferred to the v2 contract
 * work that owns that file.
 */
export interface DecodedOrder extends Omit<Order, 'status'> {
    status: OrderStatus | 'unknown';
    /** The broker's own status text, kept verbatim whenever `status` is unknown. */
    rawStatus?: string;
}
export type OrderDecodeResult = {
    ok: true;
    order: DecodedOrder;
} | {
    ok: false;
    issue: OrderDecodeIssue;
};
/**
 * Map a lowercase OpenAlgo order_status to the chart's status.
 *
 * An unrecognised status reads `unknown`. It used to read `working`, which
 * asserted that an order nobody could classify was live in the book and
 * draggable on the chart. OpenAlgo's own broker mappings emit the literal
 * string `unknown` when a broker sends a state they do not recognise, so this
 * default was reachable in production, not only from a malformed payload.
 */
export declare function mapOrderStatus(s: string): OrderStatus | 'unknown';
/**
 * Decode one order book row, failing closed.
 *
 * The split follows what the field is for. Identity-bearing fields (id, symbol,
 * side, order type, quantity, prices) either read cleanly or the row is
 * quarantined: there is no substitute value that is safe to trade against, and
 * the old `action === 'SELL' ? 'SELL' : 'BUY'` turned a typo, a null and an
 * unrecognised broker enum alike into a BUY.
 *
 * Status is descriptive, so an unmappable one degrades to `unknown` and the row
 * is KEPT. Hiding an order that exists is worse than showing one nobody can
 * classify, which is the opposite trade-off from the identity fields and is
 * deliberate.
 */
export declare function decodeOrder(r: RawOrder, path?: string): OrderDecodeResult;
/**
 * Total row mapper, kept for the published surface.
 *
 * Prefer `decodeOrder`, which says WHY a row could not be read instead of
 * handing back a placeholder. A row that fails an identity check has no honest
 * `Order` form, because `OrderSide` has no unknown member and so the
 * placeholder cannot say "side unreadable". It marks the whole record instead,
 * with `status: 'unknown'`, which is inert in every consumer: they all gate on
 * `status === 'working'` before drawing or acting on a row. The broker's own
 * word is passed through rather than replaced, because showing `FOO` is honest
 * and showing `BUY` is exactly the fail-open this replaced.
 *
 * `getOrders` does not use this: it quarantines such rows outright.
 *
 * @deprecated Removed in 3.0.0. Use {@link decodeOrder} (since 1.6.0), which
 * returns the reason a row could not be read, or
 * {@link OpenAlgoTradeFeed.getOrderBook}, which sets such rows aside as
 * `quarantined`.
 */
export declare function mapOrder(r: RawOrder): DecodedOrder;
/**
 * Map one position book row, keeping its exchange and product.
 *
 * Throws on a row with no symbol, an unreadable quantity, or an open quantity
 * with an unreadable average price. A position has no inert form the way an
 * order has `status: 'unknown'`: an unreadable quantity used to read 0, which
 * says flat, and a trader told flat may open the same position again. A flat
 * row's average price may be blank, and reads 0.
 */
export declare function mapPosition(r: RawPosition): Position;
export {};
