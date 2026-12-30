/**
 * Order engine (ARCHITECTURE.md §9.5): the chart-trading write path. Drives the
 * order state machine with: client-token idempotency, an arm/confirm gate,
 * pre-trade validation, rate-limited drag-modify, OCO linking, and analyzer
 * (sandbox) mode. Network-agnostic: it talks to an injected OrderFeed (the
 * FakeBroker simulates it in tests/demos).
 *
 * Three lifecycles are tracked per order and they are deliberately not merged:
 *
 *   state         the historical `ClientOrderState`. Existing consumers read it
 *                 and its meaning is unchanged, including the parts that are
 *                 optimistic (a resolved place() reads `working`).
 *   intent        what THIS client actually knows: submitted, ambiguous,
 *                 acknowledged, settled. A transport result never reaches past
 *                 SUBMITTED.
 *   brokerStatus  what the BROKER said. Undefined until an authoritative event
 *                 arrives (a stream or book update, or the broker's own explicit
 *                 refusal of the request), and written by nothing else.
 *
 * A resolved promise is not an order: it says the request left and an answer
 * came back, not that the exchange has anything. The v2 broker contract replaces
 * `state` outright with the two-field `OrderRow`; removing it here would break
 * every consumer of `ClientOrderState`, so the honest fields are added alongside
 * and the merge is deferred to v2.
 *
 * Closing, partly closing and reversing a position, and brackets whose legs the
 * provider links itself, are commands of their own with their own tokens. They
 * go only to a feed that declares and implements them. An opposite order is
 * never sent in place of a close: it can open a position the other way when
 * the one being closed has already gone, which is exactly the order nobody
 * asked for.
 */
import { type ClientOrderState } from './order-state-machine.js';
import type { OrderSide, OrderStatus } from './types.js';
import { type BracketOrderRequest, type BrokerOrderUpdate, type ClosePositionRequest, type CommandResult, type IntentState, type MarketOrderOptions, type ModifyOptions, type OrderEngineOptions, type OrderKind, type PlaceRequest, type PlaceResult, type PreviewResult, type ReversePositionRequest, type TradeMode } from './order-types.js';
export * from './order-types.js';
export declare class OrderEngine {
    private readonly _feed;
    private readonly _capabilities?;
    private readonly _features?;
    private readonly _selectedAccount?;
    private readonly _confirmCommand?;
    private readonly _clock;
    private readonly _constraints;
    private readonly _mode;
    private readonly _armed;
    private readonly _gate?;
    private readonly _minModifyMs;
    private readonly _now;
    private readonly _idGen;
    private readonly _onValidationError?;
    private readonly _maxSettled;
    private readonly _orders;
    private readonly _byBroker;
    private readonly _sentTokens;
    private readonly _lastModifyAt;
    private readonly _pendingModify;
    /** Modifies sent and not yet answered, by client id, for `commitModify` to wait on. */
    private readonly _modifying;
    /** Settled client ids, oldest first: the eviction order for the maps above. */
    private readonly _settledIds;
    /** Leg rows that named an entry before it was bound, by entry broker id, then leg broker id. */
    private readonly _heldLegs;
    private _counter;
    constructor(opts: OrderEngineOptions);
    get mode(): TradeMode;
    state(clientId: string): ClientOrderState | undefined;
    /** Client-owned intent: what we did, as opposed to what the broker confirmed. */
    intentState(clientId: string): IntentState | undefined;
    /**
     * The broker's own last word. Undefined means the broker has said nothing
     * about this order yet, however far `state` has advanced on transport results.
     */
    brokerStatus(clientId: string): OrderStatus | undefined;
    /** Whether a row is a plain order, a position command, or a leg of a provider bracket. */
    orderKind(clientId: string): OrderKind | undefined;
    /** The account an order or command was sent for, fixed when it was sent. */
    orderAccount(clientId: string): string | undefined;
    /** Client ids of a provider bracket's legs. */
    bracketLegs(clientId: string): {
        stopLoss?: string;
        takeProfit?: string;
    } | undefined;
    private _capability;
    private _orderCapability;
    /** The feed must declare a feature; host features, when given, may refuse it as well. */
    private _feature;
    private _featureRequest;
    /**
     * Resolve the account an order goes to, writing it onto `req`. With a
     * selection configured the account is the one on screen; a request that
     * names a different one is refused rather than silently redirected.
     */
    private _account;
    /** The selected account, or why there is none this engine may stamp on an order. */
    private _selection;
    /** After an await: the account the user confirmed must still be the one selected. */
    private _accountStill;
    /** Duration, expiry and leverage: each is either carried by the provider or refused here. */
    private _schema;
    /** Place capability, then the newer request fields. Null when the order may go. */
    private _permitOrder;
    /** Price, trigger and quantity checks, with both prices snapped. */
    private _validate;
    /** The refusal for a token this engine has already put on the wire, if it has. */
    private _duplicate;
    /**
     * A command's confirmation, the same contract as the order gate: it runs
     * before any network call, so declining or throwing frees the token and the
     * same one may be offered again. Callers skip it when armed, so an armed
     * command reaches the feed in the same tick, as an armed order does.
     */
    private _confirmed;
    private _release;
    /**
     * The transport answered with an id. `state` keeps its historical optimism
     * for existing consumers; `intent` stops at SUBMITTED and `brokerStatus`
     * stays undefined, because the transport answering is not the exchange
     * answering. An order stream can describe the order before the transport
     * returns, and its word outranks the transport's, so a row the broker has
     * already described is left as the broker left it.
     */
    private _submitted;
    /** A write threw. Returns the reason to report. */
    private _failed;
    /**
     * A modify or cancel threw. It may still have been applied: only a
     * pre-flight failure rules that out, and leaves the order where it was last
     * known to be, unless it has moved on from `pending` since.
     */
    private _writeFailed;
    /** `ok` after a failure only when the broker's own stream already reports the write as accepted. */
    private _outcome;
    placeOrder(request: PlaceRequest): Promise<PlaceResult>;
    /**
     * Ask the provider what an order would cost. Read-only: it claims no token,
     * runs no confirmation and never calls `place`. The same checks as placing
     * apply, so a preview is never shown for an order that would be refused here.
     */
    previewOrder(request: PlaceRequest): Promise<PreviewResult>;
    /** Close a whole position, or part of it when `qty` is given, through the provider's own close. */
    closePosition(request: ClosePositionRequest): Promise<CommandResult>;
    /** Reverse a position through the provider's own reverse. */
    reversePosition(request: ReversePositionRequest): Promise<CommandResult>;
    /**
     * Whether a tracked command acts on the position a new one names. An
     * omitted exchange is whatever default the provider applies, so it matches
     * any exchange: keyed on the literal field, one position asked for with and
     * without its exchange let a second close out while the first was unresolved.
     */
    private static _samePosition;
    /**
     * Everything a close or reverse must pass, asked before confirmation and
     * again after it. The position lock is here: while an earlier close or
     * reverse on the same position has no known outcome, a second one could
     * reduce it twice or flip it back, so it waits for the broker's word.
     */
    private _permitCommand;
    private _positionCommand;
    /**
     * Place an entry whose stop and target legs the provider places and links
     * itself. The legs are never linked client-side: one-cancels-other is the
     * provider's job here, and a second, client-side link would race it.
     */
    placeBracket(request: BracketOrderRequest): Promise<CommandResult>;
    /**
     * The row for one leg of a provider bracket, made on first sight. The
     * receipt names the legs when it arrives; the order stream or a read of the
     * book can name them first, or instead, when the receipt was lost.
     */
    private _leg;
    /** One-click market order. Omitting `opts` is exactly the previous behaviour. */
    placeMarket(symbol: string, side: OrderSide, qty: number, opts?: MarketOrderOptions): Promise<PlaceResult>;
    /** Link two orders as OCO: when one fills/cancels, the other is cancelled. */
    linkOco(clientIdA: string, clientIdB: string): void;
    /**
     * Rate-limited modify (drag): coalesces to the latest, sends at most every
     * minModifyMs. An invalid price (tick/band/freeze) is NOT enqueued or sent:
     * it surfaces via `onValidationError` so the UI can snap the line back.
     */
    requestModify(clientId: string, price: number, opts?: ModifyOptions): void;
    /**
     * Force-send any pending modify (e.g. on drag end). Resolves once the broker
     * has answered it and every modify of this order already out: `requestModify`
     * sends at once when its interval has passed, so on a release there is often
     * nothing left to flush, and a book read on this promise must not run before
     * the broker took that write.
     */
    commitModify(clientId: string): Promise<void>;
    /** `_flushModify`, joined to the modifies of this order still out. */
    private _sendModify;
    /**
     * Turn a dragged level into a patch the broker can apply without losing a
     * field it already holds.
     */
    private _buildModifyPatch;
    private _validateTrigger;
    private _flushModify;
    cancelOrder(clientId: string): Promise<void>;
    /** Broker fill event (by broker id). Advances state and triggers OCO. */
    onFill(brokerId: string, full: boolean): void;
    /**
     * Authoritative state from the broker: an order-stream push or a poll of the
     * book. This is the ONLY input that writes `brokerStatus`; place, modify and
     * cancel resolving never do.
     */
    onBrokerUpdate(brokerId: string, status: OrderStatus): void;
    /**
     * An order row from the broker's stream or book, matched by broker id or,
     * failing that, by the client token the broker echoes. The token is the only
     * handle on a write whose answer was lost: it is how an AMBIGUOUS row learns
     * its broker id and its outcome from the broker rather than from a guess.
     * Rows may come in any order: a bracket leg that names an entry not yet
     * bound is held, and applied when the entry binds.
     */
    onBrokerOrder(update: BrokerOrderUpdate): void;
    /**
     * Give a row its broker id. A bracket entry then takes the leg rows that
     * named it before it was bound, ahead of its own status: a filled entry
     * can settle and leave the ring at once, and its legs would have no entry
     * left to find.
     */
    private _bind;
    /**
     * Keep a leg row whose entry has no broker id here yet, until `_bind`
     * gives it one. A provider that echoes no leg token names a leg only by
     * its entry, and may well report the leg first: its history lists the
     * newest rows first, and its stream can describe the legs before the
     * transport returns the entry's id. Rows are held only while a bracket
     * this engine sent is still waiting for that id, since no other could
     * ever claim them, and for a bounded number of entries, since other
     * sessions' brackets arrive alongside and are never claimed. The latest
     * row for a leg is the one kept.
     */
    private _hold;
    /** Whether a bracket this engine sent could still be bound to an entry the broker reports. */
    private _awaitingEntry;
    /**
     * The row a broker id not seen before belongs to: the one its echoed token
     * names, or a leg of a bracket this engine sent, found by the leg's own
     * token or by its entry and role. Adopting a leg on first sight is how a
     * bracket whose answer was lost still gets legs that can be cancelled,
     * modified and filled. A leg found only by an entry not yet bound is held
     * until the entry binds, so the order the broker reports rows in does not
     * matter.
     */
    private _unbound;
    /**
     * Drop an AMBIGUOUS row and free its token, after the host has established
     * from the broker's complete book that the request never arrived. Nothing
     * here can decide that on its own, which is why it is a separate call. Any
     * other row is left alone and the call returns false.
     */
    releaseAmbiguous(clientId: string): boolean;
    /** A close or reverse is not an order the user can drag or cancel from here. */
    private _isPositionCommand;
    private _cancelOcoPeer;
    /**
     * Enter reconciliation: the connection dropped or a gap was seen, so our
     * picture may be behind. Nothing is concluded here; call `onReconnect` with
     * the fresh book to conclude anything. An AMBIGUOUS row is left alone, since
     * only the broker can take it out of that state.
     */
    beginReconcile(): void;
    /**
     * Apply a fresh order-book snapshot. Absence is not death: `state` still goes
     * to `stale` for existing consumers, but the intent becomes AMBIGUOUS, because
     * an order missing from one snapshot means our picture is incomplete, not that
     * the broker cancelled it. Such a row is never pruned. (v2 drops `stale`
     * entirely; that removal has to wait for the contract bump.)
     */
    onReconnect(presentBrokerIds: ReadonlySet<string>): void;
    /**
     * Terminal bookkeeping. Per-order scratch (throttle stamps, coalesced patches)
     * goes at once; the row itself survives so a host can still read the final
     * state, and only the oldest are evicted once `maxSettledOrders` is passed.
     *
     * Idempotency tokens are never pruned. They are the record of what this client
     * has put on the wire, and dropping one so a map stays small is the same
     * mistake as releasing it on a transport error.
     */
    private _settle;
}
