/**
 * Deterministic in-memory broker simulator (ARCHITECTURE.md §11.1). Holds order
 * and position snapshots and notifies subscribers, so the trade layer can be
 * tested and demoed with zero network. It answers the order engine's place,
 * modify and cancel with an order state machine of its own, and a host that
 * only reads can seed snapshots and emit LTP.
 *
 * Constructed with `accounts`, it also simulates a provider with account
 * ledgers: balances and margin, fills at a mark price, executions and order
 * history, preview, durations, leverage, native close and reverse, and
 * brackets whose legs it links itself. Without `accounts` it declares none of
 * that and behaves exactly as it always has, so the engine refuses the newer
 * operations against it instead of approximating them.
 *
 * It refuses the way a server would, with an error marked `rejected`, when a
 * request names an unknown account, the other ledger, a feature it was told not
 * to support, or margin it does not have. Test hooks can hold, fail or lose the
 * answer to any call, and drop the connection, so the client's handling of each
 * is testable against the same ledger the reference host uses.
 *
 * A dropped connection fails each call the way a client's own transport would:
 * one made while it is down never leaves, and says so with a pre-flight marker,
 * so the engine blocks it and frees its token. One already out when it drops
 * is not applied and fails with a plain error, which is all a client would see
 * of a lost answer too; only the broker's book can settle that one.
 */
import type { Order, Position } from './types.js';
import type { MarketDepth } from '../feed/types.js';
import type { BracketOrderRequest, BracketReceipt, ClosePositionRequest, CommandReceipt, OrderFeed, OrderPreview, PlaceRequest, ReversePositionRequest, TradeMode } from './order-engine.js';
import type { AccountFeed, AccountHistoryQuery, AccountSnapshot, Execution, OrderHistoryEntry, TradingAccount } from './account.js';
import { type TradingFeatureSource } from './features.js';
/** One simulated account. */
export interface FakeAccountSeed {
    id: string;
    name?: string;
    mode: TradeMode;
    currency?: string;
    /** Opening cash balance. */
    balance: number;
    /** Margin multiplier when an order names none. Default 1. */
    leverage?: number;
    /** Highest leverage an order may request. Default: `leverage`. */
    maxLeverage?: number;
}
/** Each call a test can hold with `latency` or fail with `failNext`. */
export type FakeBrokerOperation = 'place' | 'modify' | 'cancel' | 'preview' | 'close' | 'reverse' | 'bracket' | 'accounts' | 'snapshot' | 'positions' | 'executions' | 'history';
/**
 * `reject`: the server refuses (authoritative). `timeout`: the request is lost
 * before it is applied. `lost-response`: it is applied and the answer is lost.
 * The client cannot tell the last two apart, which is the point.
 */
export type FakeBrokerFailure = 'reject' | 'timeout' | 'lost-response';
export interface FakeBrokerOptions {
    /** Enables account ledgers. Omitted keeps the original book-only simulation. */
    accounts?: readonly FakeAccountSeed[];
    /** What the simulated provider declares. Default with accounts: every feature and duration. */
    features?: TradingFeatureSource;
    /** Clock in UTC seconds for snapshots, executions, history and expiry. Default `Date.now() / 1000`. */
    now?: () => number;
    /** Awaited before each call is answered, so a test can hold one account's answer and release it later. */
    latency?: (operation: FakeBrokerOperation, accountId: string | undefined) => void | Promise<void>;
}
/** Who an order belongs to and what it was, beside the order itself. */
export interface FakeOrderInfo {
    accountId?: string;
    clientToken?: string;
    command?: 'close' | 'reverse' | 'bracket';
}
export declare class FakeBroker implements OrderFeed, AccountFeed {
    private _orders;
    private _positions;
    private readonly _bookListeners;
    private readonly _ltpListeners;
    private readonly _depthListeners;
    private readonly _orderListeners;
    private _idCounter;
    private _execCounter;
    /**
     * Test hook: set to a reason to make the next `place()` throw it once, as a
     * plain error. That is an answer lost on its way back, not a refusal: the
     * engine settles the order as ambiguous and keeps its token, since it may
     * have reached the broker. For a broker's refusal, construct with
     * `accounts` and call `failNext('place', 'reject', reason)`.
     */
    rejectNextPlace: string | null;
    private readonly _ledgers;
    private readonly _meta;
    private readonly _marks;
    private readonly _accountMode;
    private readonly _features?;
    private readonly _clock;
    private readonly _latency?;
    private _failures;
    private _connected;
    private _muted;
    constructor(options?: FakeBrokerOptions);
    /** What this simulated provider declares. Undefined without accounts. */
    get features(): TradingFeatureSource | undefined;
    onBook(cb: (orders: Order[], positions: Position[]) => void): void;
    onLtp(cb: (symbol: string, ltp: number) => void): void;
    /** The order stream: every status change of every order, with the account and client token behind it. */
    onOrderUpdate(cb: (order: Order, info: FakeOrderInfo) => void): void;
    /** Replace the current book snapshot and notify (simulates a poll / WS update / reconnect). */
    setBook(orders: Order[], positions: Position[]): void;
    emitLtp(symbol: string, ltp: number): void;
    /** The price market orders fill at and positions are valued at. Pushes fresh figures to holders. */
    setMark(symbol: string, price: number): void;
    onDepth(cb: (symbol: string, depth: MarketDepth) => void): void;
    emitDepth(symbol: string, depth: MarketDepth): void;
    /** Build a deterministic N-level synthetic book around `ltp` (demo/test helper). */
    static makeDepth(ltp: number, levels: number, tickSize?: number): MarketDepth;
    orders(): readonly Order[];
    positions(): readonly Position[];
    /** An account's open positions, synchronously (test and demo helper). */
    accountPositions(accountId: string): Position[];
    /** Make the next call of `operation` fail as described (test hook). */
    failNext(operation: FakeBrokerOperation, failure: FakeBrokerFailure, reason?: string): void;
    /**
     * Drop the connection. Every call fails without applying: one made while it
     * is down as never sent (`isPreflightFailure`), one already out with a plain
     * error. Account streams report the loss.
     */
    disconnect(): void;
    reconnect(): void;
    /** Stop delivering order-stream updates, as a dropped stream would (test hook). */
    muteOrderUpdates(muted: boolean): void;
    place(req: PlaceRequest & {
        mode: TradeMode;
    }): Promise<{
        orderId: string;
    }>;
    modify(orderId: string, patch: {
        price?: number;
        triggerPrice?: number;
        qty?: number;
    }): Promise<void>;
    cancel(orderId: string): Promise<void>;
    /** Simulate a fill for an order (test hook). */
    fill(orderId: string): void;
    previewOrder(req: PlaceRequest & {
        mode: TradeMode;
    }): Promise<OrderPreview>;
    closePosition(req: ClosePositionRequest & {
        mode: TradeMode;
    }): Promise<CommandReceipt>;
    reversePosition(req: ReversePositionRequest & {
        mode: TradeMode;
    }): Promise<CommandReceipt>;
    placeBracket(req: BracketOrderRequest & {
        mode: TradeMode;
        legClientTokens?: {
            stopLoss: string;
            takeProfit: string;
        };
    }): Promise<BracketReceipt>;
    listAccounts(_signal?: AbortSignal): Promise<readonly TradingAccount[]>;
    getAccountSnapshot(accountId: string, _signal?: AbortSignal): Promise<AccountSnapshot>;
    subscribeAccount(accountId: string, onSnapshot: (s: AccountSnapshot) => void, onError?: (e: unknown) => void): () => void;
    getAccountPositions(accountId: string, _signal?: AbortSignal): Promise<readonly Position[]>;
    getExecutions(query: AccountHistoryQuery, _signal?: AbortSignal): Promise<readonly Execution[]>;
    getOrderHistory(query: AccountHistoryQuery, _signal?: AbortSignal): Promise<readonly OrderHistoryEntry[]>;
    private _notify;
    private _emit;
    /** Book listeners and the account's own stream both learn of a ledger change. */
    private _changed;
    private _push;
    /** A call made while the connection is down never leaves the client. */
    private _online;
    /** Latency, then the connection, then any queued failure. True: apply, then lose the answer. */
    private _enter;
    /**
     * A server refuses to change an order that is already over. Market and
     * command orders stay in the book as filled, so without this a late cancel
     * rewrote a fill as cancelled while its execution and position stayed.
     */
    private _live;
    private _lost;
    private _require;
    private _account;
    /** The named account, or the first of the order's mode; either must belong to that mode. */
    private _ledgerFor;
    private _mark;
    private _holding;
    /** What an order would trade at: the mark for a market order, else its own level. */
    private _entryPrice;
    /** The part of an order that adds exposure; reducing an open position needs no new margin. */
    private _opening;
    /** Durations, expiry and leverage as this provider accepts them. Throws a refusal. */
    private _schema;
    /** Accept an order into an account: checks, margin, then fill, rest or cancel by type and duration. */
    private _placeIn;
    /** A native position command, booked as one order the provider marks as that command. */
    private _command;
    /** Book a fill into the account: average in, realize out, flip at the fill price. */
    private _execute;
    private _snapshot;
    /** Record a final state for an order already out of the book. */
    private _close;
    /** Lapse GTD orders whose expiry has passed. */
    private _sweep;
    private _window;
}
