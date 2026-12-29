/**
 * Read-only account state: which accounts a provider offers, the selected
 * one's balances and margin, its positions, executions and order history.
 *
 * Nothing in this file writes. Selecting an account changes what the host
 * reads and which account a later order names; it never sends, re-routes or
 * cancels an order. Three hazards shape the rest:
 *
 * - **A late answer for the old account.** Switching from A to B while A's
 *   snapshot is in flight must not paint A's equity under B's name. Every
 *   selection bumps a generation, aborts the old request and unsubscribes the
 *   old stream, and every answer is checked against the generation, the
 *   account id and the reading's own time before it is shown.
 * - **The other ledger.** An analyzer (sandbox) view must never show a live
 *   balance, or the reverse. Accounts of the other mode are not listed, and a
 *   snapshot that names the other mode is refused, not displayed.
 * - **A figure nobody could read.** A non-finite balance is reported as an
 *   unreadable snapshot. Zero would be a confident, wrong number.
 */
import type { Order, OrderSide, Position } from './types.js';
import type { TradeMode } from './order-engine.js';
import { type OrderDuration, type TradingFeatureSource } from './features.js';
export interface TradingAccount {
    readonly id: string;
    readonly name?: string;
    /** The ledger the account belongs to. */
    readonly mode: TradeMode;
    readonly currency?: string;
}
/** One reading of an account. Money fields are in `currency`; absent means the provider did not say. */
export interface AccountSnapshot {
    readonly accountId: string;
    readonly mode: TradeMode;
    /** When the provider took the reading, UTC seconds (fractions allowed). Orders readings. */
    readonly asOf: number;
    readonly currency?: string;
    readonly balance?: number;
    readonly equity?: number;
    readonly marginUsed?: number;
    readonly marginAvailable?: number;
    readonly unrealizedPnl?: number;
    readonly realizedPnl?: number;
    readonly leverage?: number;
}
export interface Execution {
    readonly id: string;
    readonly accountId: string;
    readonly orderId: string;
    readonly symbol: string;
    readonly exchange?: string;
    readonly side: OrderSide;
    readonly qty: number;
    readonly price: number;
    /** UTC seconds, the unit bar times use, so a fill can be placed on its bar. */
    readonly time: number;
}
export interface OrderHistoryEntry {
    readonly accountId: string;
    /** The order as the provider last reported it. */
    readonly order: Order;
    /** Last update, UTC seconds. */
    readonly time: number;
    /** The client token the provider echoes, which is how an ambiguous write is found again. */
    readonly clientToken?: string;
    readonly duration?: OrderDuration;
    /** UTC seconds. */
    readonly expiresAt?: number;
    /** Set when the order is a provider-native command rather than a plain order. */
    readonly command?: 'close' | 'reverse' | 'bracket';
}
export interface AccountHistoryQuery {
    readonly accountId: string;
    readonly symbol?: string;
    /** Inclusive bounds, UTC seconds. */
    readonly from?: number;
    readonly to?: number;
    readonly limit?: number;
}
/**
 * The read half of a broker. Every member is optional because providers vary;
 * `features` says which are real, and a method without a declaration is unused.
 */
export interface AccountFeed {
    readonly features?: TradingFeatureSource | undefined;
    listAccounts?(signal: AbortSignal): Promise<readonly TradingAccount[]>;
    getAccountSnapshot?(accountId: string, signal: AbortSignal): Promise<AccountSnapshot>;
    /** Push readings as they change. `onError` reports a dead stream; the returned function stops it. */
    subscribeAccount?(accountId: string, onSnapshot: (snapshot: AccountSnapshot) => void, onError?: (error: unknown) => void): () => void;
    getAccountPositions?(accountId: string, signal: AbortSignal): Promise<readonly Position[]>;
    getExecutions?(query: AccountHistoryQuery, signal: AbortSignal): Promise<readonly Execution[]>;
    getOrderHistory?(query: AccountHistoryQuery, signal: AbortSignal): Promise<readonly OrderHistoryEntry[]>;
}
/**
 * `unsupported`: the provider or host declares no account data (see `reason`).
 * `idle`: supported, nothing loaded yet. `stale`: the last figures are kept but
 * may be out of date. `error`: nothing trustworthy to show.
 */
export type AccountStatus = 'unsupported' | 'idle' | 'loading' | 'ready' | 'stale' | 'error';
export interface AccountState {
    readonly status: AccountStatus;
    readonly reason?: string;
    readonly mode: TradeMode;
    readonly accounts: readonly TradingAccount[];
    readonly selectedId: string | null;
    readonly snapshot: AccountSnapshot | null;
    /** Bumped by every selection, refresh and disconnect, so a reader can tell epochs apart. */
    readonly generation: number;
}
export type AccountSelectResult = {
    ok: true;
    snapshot: AccountSnapshot;
} | {
    ok: false;
    reason: string;
    cancelled?: boolean;
};
export type AccountReadResult<T> = {
    ok: true;
    accountId: string;
    rows: readonly T[];
    dropped: number;
} | {
    ok: false;
    reason: string;
    cancelled?: boolean;
    unsupported?: boolean;
};
/** What a host control needs to show and switch accounts. `AccountManager` implements it. */
export interface AccountStateSource {
    getState(): AccountState;
    subscribe(listener: (state: AccountState) => void): () => void;
    select(accountId: string): Promise<AccountSelectResult>;
}
export interface AccountManagerOptions {
    feed: AccountFeed;
    /** The ledger this manager shows. Accounts of the other mode are never listed. Default `live`. */
    mode?: TradeMode;
    /** Host restrictions combined with the feed's declaration; either can refuse. */
    features?: TradingFeatureSource;
    /** Selected after the first listing when the provider offers it. Default: the first account. */
    initialAccount?: string;
}
export declare class AccountManager implements AccountStateSource {
    private readonly _feed;
    private readonly _mode;
    private readonly _hostFeatures?;
    private readonly _initial?;
    private readonly _listeners;
    /** Aborted together whenever the generation moves on. */
    private _aborts;
    private _unsubscribe;
    private _state;
    private _destroyed;
    constructor(options: AccountManagerOptions);
    get mode(): TradeMode;
    getState(): AccountState;
    selectedAccount(): string | null;
    subscribe(listener: (state: AccountState) => void): () => void;
    /** Null when the feature is usable, otherwise why not. */
    private _support;
    private _set;
    /** Move to a new epoch: abort everything in flight and drop the stream. */
    private _advance;
    private _controller;
    /** List accounts, keep or choose a selection, and load its snapshot. */
    refresh(): Promise<AccountSelectResult>;
    /** Select an account and load its snapshot. A later selection cancels this one. */
    select(accountId: string): Promise<AccountSelectResult>;
    private _load;
    /** Validate a reading for `accountId`; a string explains the refusal. */
    private _accept;
    private _stream;
    /**
     * The provider or the host lost the connection. The last figures stay on
     * screen marked stale; anything still in flight is abandoned, because it was
     * asked for over the connection that just failed.
     */
    disconnected(reason?: string): void;
    /** Re-list and reload after a disconnect. The same as `refresh`, named for the call site. */
    reconnect(): Promise<AccountSelectResult>;
    /**
     * A position row carries its account only when the provider stamps one. A
     * row naming another account is dropped and counted; one naming none is the
     * selected account's, because that is the account the provider was asked for.
     */
    positions(): Promise<AccountReadResult<Position>>;
    executions(query?: Omit<AccountHistoryQuery, 'accountId'>): Promise<AccountReadResult<Execution>>;
    orderHistory(query?: Omit<AccountHistoryQuery, 'accountId'>): Promise<AccountReadResult<OrderHistoryEntry>>;
    /**
     * One read for the selected account. Rows for any other account are dropped
     * and counted, not merged: a provider that answers with a neighbour's fills
     * is wrong, and showing them would be worse than showing fewer.
     */
    private _read;
    /** Abort everything, drop the stream and the listeners. Later calls refuse. */
    destroy(): void;
}
