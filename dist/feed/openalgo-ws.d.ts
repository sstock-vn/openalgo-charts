/**
 * OpenAlgo WebSocket adapter (ARCHITECTURE.md §10). Speaks the documented
 * OpenAlgo WS proxy protocol (default port 8765, or wss://host/ws in production):
 *
 *   1. authenticate: { action:'authenticate', api_key }
 *      server answers { type:'auth', status:'success' } (or a refusal)
 *   2. subscribe   : { action:'subscribe', symbol, exchange, mode }   mode 1=LTP 2=Quote 3=Depth
 *                    (Depth adds depth_level, e.g. 5/20/30/50)
 *   3. server pushes { type:'market_data', symbol, exchange, mode, data:{...} }
 *   4. heartbeat   : OpenAlgo's proxy pings at the protocol level, which a
 *      browser answers without telling JavaScript, so the client keeps its own
 *      watchdog and asks { action:'ping' } when the stream goes quiet. An
 *      application-level 'ping' frame, which some builds send, is ponged.
 *
 * Maps inbound LTP / Quote / Depth into typed callbacks the chart consumes
 * (candle builder, last price, DOM ladder). The socket is injectable so the
 * adapter is unit-testable with a fake socket and no network.
 *
 * Step 1 is a gate, not a formality. Nothing but the auth frame leaves the
 * socket until the server acknowledges: a proxy that drops pre-auth frames
 * otherwise leaves a chart that believes it is subscribed and is permanently
 * silent, which under a Buy button is the worst state this library can be in.
 */
import type { MarketDepth } from './types.js';
export type WsMode = 'LTP' | 'Quote' | 'Depth';
/**
 * Socket lifecycle reported by `onState`.
 *
 * 'open' means authenticated and carrying traffic, not merely TCP-connected:
 * the window between transport open and the auth acknowledgement still reads
 * as 'connecting', because nothing can be sent in it.
 */
export type WsState = 'connecting' | 'open' | 'closed' | 'error' | 'reconnecting';
/** A non-market-data control frame (auth / subscribe ack, or a server error). */
export interface WsControlMessage {
    type?: string;
    status?: string;
    message?: string;
    [k: string]: unknown;
}
/**
 * A warning the client raised about its own connection, delivered on the same
 * control channel. `type` is deliberately a value no server frame uses, so a
 * host can never mistake one for the other.
 */
export interface WsClientWarning extends WsControlMessage {
    type: 'client_warning';
    /**
     * AUTH_TIMEOUT | AUTH_FAILED | AUTH_UNACKNOWLEDGED | RECONNECT_ABANDONED |
     * HEARTBEAT_DEAD | STREAM_RESYNC | SEQUENCE_GAP
     */
    code: string;
    message: string;
}
/** Minimal socket surface (the browser WebSocket satisfies this). */
export interface SocketLike {
    send(data: string): void;
    close(): void;
    onopen: (() => void) | null;
    onclose: (() => void) | null;
    onerror?: (() => void) | null;
    onmessage: ((ev: {
        data: string;
    }) => void) | null;
    /** 1 === OPEN (browser WebSocket.OPEN). Used to gate sends. */
    readyState?: number;
}
export type SocketFactory = (url: string) => SocketLike;
export interface OpenAlgoWsConfig {
    url: string;
    apiKey: string;
    socketFactory?: SocketFactory | undefined;
    /**
     * Auto-reconnect after an unexpected close: re-authenticate and resubscribe
     * every active subscription, with jittered exponential backoff. Enabled by
     * default; `close()` is treated as intentional and never reconnects.
     */
    reconnect?: {
        enabled?: boolean;
        baseDelayMs?: number;
        maxDelayMs?: number;
        maxAttempts?: number;
        /** Full jitter on each delay (default true). Off gives the old lockstep timing. */
        jitter?: boolean;
        /** Injectable [0,1) source, so a test pins the delay instead of guessing it. */
        random?: () => number;
    } | undefined;
    /** Handshake gating. Data frames wait for the server's answer to `authenticate`. */
    auth?: {
        /**
         * Require a positive acknowledgement (default true). Set false only for a
         * proxy build known to answer nothing: the connection then counts as
         * authenticated on transport open, and one AUTH_UNACKNOWLEDGED warning is
         * raised per connection so the missing guarantee is visible rather than
         * silently assumed.
         */
        requireAck?: boolean;
        /** Wait for the acknowledgement this long before failing the connection (default 5000). */
        ackTimeoutMs?: number;
    } | undefined;
    /**
     * Liveness watchdog. After `timeoutMs` with no inbound frame the client asks
     * the far end a direct question and gives it `probeMs` to answer; only
     * silence to that counts as death, and the socket is then reconnected
     * (defaults 45000 and 5000; a `timeoutMs` of 0 disables the watchdog).
     */
    heartbeat?: {
        timeoutMs?: number;
        probeMs?: number;
    } | undefined;
}
export interface LtpEvent {
    symbol: string;
    exchange: string;
    ltp: number;
    ltq?: number;
    /** Cumulative day volume (Quote mode): feeds the candle builder's day-delta mode. */
    volume?: number;
    timeSec: number;
}
/**
 * Real-time order lifecycle event from the `subscribe_orders` stream: fills,
 * partial fills, rejections, cancellations, pushed by the broker (or by the
 * sandbox engine in analyze mode).
 */
export interface OrderUpdateEvent {
    orderId: string;
    symbol: string;
    exchange: string;
    action: 'BUY' | 'SELL';
    quantity: number;
    price: number;
    /** Undefined when the broker reports 0 (plain LIMIT/MARKET). */
    triggerPrice?: number;
    pricetype: string;
    product: string;
    /** Lowercase OpenAlgo status: open | trigger pending | complete | rejected | cancelled | ... */
    status: string;
    filledQuantity: number;
    pendingQuantity: number;
    averagePrice: number;
    /** Broker RMS/OMS text when rejected. */
    rejectionReason: string;
    /** 'live' for broker events, 'analyze' for sandbox events. */
    mode: string;
}
/** Pure: parse an inbound `order_update` frame; null for any other message. */
export declare function parseOrderUpdate(raw: unknown): OrderUpdateEvent | null;
/**
 * Pure: build a subscribe message, `{ action, symbol, exchange, mode }`, where
 * `mode` is the numeric OpenAlgo data mode. Depth subscriptions may request a
 * book depth (broker-dependent: 5/20/30/50).
 *
 * The wire key the proxy reads is `depth`; 1.x sent `depth_level`, which the
 * proxy never read, so every request above the default was silently served
 * at five levels. Both keys go out: `depth` for the proxy, `depth_level` for
 * any consumer that learned the old name from this library. A wire key has no
 * declaration to tag, so COMPATIBILITY.md lists `depth_level` as deprecated:
 * 3.0.0 stops sending it.
 */
export declare function formatSubscribe(mode: WsMode, symbol: string, exchange: string, depthLevel?: number): string;
export declare function formatUnsubscribe(mode: WsMode, symbol: string, exchange: string): string;
/**
 * Pure: split the documented `SYMBOL.EXCHANGE` topic.
 *
 * Only that two-part form is accepted. Guessing at other separators would
 * misattribute a tick to the wrong instrument, and a wrong price on the right
 * chart is worse than no price at all.
 */
export declare function parseTopic(topic: unknown): {
    symbol: string;
    exchange: string;
} | null;
/**
 * Pure: classify the server's answer to the handshake as 'ok', 'failed', or
 * null for a frame that is not about authentication at all.
 *
 * Absence of an error is never an acknowledgement, so 'ok' is only ever
 * returned for a frame that says so. An error frame counts as a refusal
 * because the handshake is the only thing outstanding when it arrives, and it
 * is recognised by `status: 'error'` as well as by `type: 'error'`: OpenAlgo's
 * proxy answers a bad key with `{ status:'error', code, message }` and no type
 * at all, so keying only on the type left the one refusal that matters
 * unclassified and retried on a timer until the key got rate limited.
 */
export declare function classifyAuthAck(raw: unknown): 'ok' | 'failed' | null;
/**
 * Pure: the per-topic sequence number on an inbound frame, when the server
 * sends one.
 *
 * OpenAlgo's documented market_data frame carries no sequence, so the gap
 * detection built on this is inert against a stock proxy, and that is
 * deliberate: a client cannot see a silent drop on an unsequenced stream, and
 * claiming gap detection the wire does not support would be a lie in the UI.
 * A proxy that does number its frames gets the warnings for free.
 */
export declare function readSequence(raw: unknown): number | undefined;
/**
 * Full-jitter backoff: attempt n waits somewhere in [ceiling/2, ceiling).
 *
 * Deterministic backoff has every client in a fleet reconnecting in the same
 * millisecond after a proxy restart, which knocks the recovering server back
 * down. `random` is a parameter so a test gets an exact number.
 */
export declare function backoffDelayMs(attempt: number, opts: {
    baseDelayMs: number;
    maxDelayMs: number;
    jitter?: boolean;
}, random?: () => number): number;
/**
 * Pure: classify + normalise an inbound message into an LTP or Depth event.
 * Payload fields live under `data` per the protocol, but the parser also
 * tolerates a flat shape for resilience across broker adapters.
 *
 * The proxy puts identity on the envelope. Existing nested broker identity
 * takes precedence, with `topic` retained as the final fallback.
 */
export declare function parseMessage(raw: unknown): {
    kind: 'ltp';
    event: LtpEvent;
} | {
    kind: 'depth';
    symbol: string;
    exchange: string;
    depth: MarketDepth;
} | null;
export declare class OpenAlgoWsFeed {
    private readonly _config;
    private readonly _factory;
    private _sock;
    private _phase;
    /**
     * Guards every socket callback. A socket we have abandoned keeps its handlers
     * (a host may still hold the reference and fire them) but a stale one must
     * not schedule a second reconnect for an event we already handled.
     */
    private _epoch;
    private readonly _ltpCbs;
    private readonly _depthCbs;
    private readonly _stateCbs;
    private readonly _controlCbs;
    private readonly _orderCbs;
    private _ordersSubscribed;
    /**
     * Desired subscription state, keyed by mode:symbol:exchange, replayed in full
     * once each connection authenticates. This replaces the old frame queue on
     * purpose: a queue can hold two frames for one key (one queued, one replayed)
     * and grows without bound during a long outage, while desired state is
     * inherently deduplicated and bounded by the number of subscriptions.
     */
    private readonly _subs;
    /** Last sequence seen per topic. Only ever populated by a server that numbers frames. */
    private readonly _seq;
    private _userClosed;
    /** The server refused the key. Retrying that on a timer gets it blocked, so we do not. */
    private _fatal;
    private _everAuthed;
    private _attempts;
    private _reconnectTimer;
    private _authTimer;
    private _liveTimer;
    private readonly _rc;
    private readonly _auth;
    private readonly _hbTimeoutMs;
    private readonly _hbProbeMs;
    constructor(config: OpenAlgoWsConfig);
    /**
     * Open the socket. Also the deliberate way back from a refused key or an
     * earlier `close()`: both are user-intent states, and only user intent clears
     * them, so this is the one way out of the fatal state back to connecting.
     */
    connect(): void;
    /** True once the handshake is acknowledged: the only time data frames go out. */
    isReady(): boolean;
    private _openSocket;
    /** Subscribe to socket lifecycle (connecting / open / closed / error). */
    onState(cb: (state: WsState) => void): () => void;
    /** Subscribe to control frames: auth / subscribe acks, server errors, client warnings. */
    onControl(cb: (msg: WsControlMessage) => void): () => void;
    private _emitState;
    private _emitControl;
    private _warn;
    /**
     * Transport open. Send the handshake and nothing else: the subscription
     * replay waits for the acknowledgement, because a proxy that discards
     * pre-auth frames would swallow it and leave the chart silent.
     */
    private _onOpen;
    private _onAuthenticated;
    private _onAuthFailed;
    /** A failure we detected ourselves: drop the socket and back off as if it had closed. */
    private _failConnection;
    private _onClose;
    /** Schedule a reconnect with jittered exponential backoff unless the user closed us. */
    private _maybeReconnect;
    /**
     * Send a data frame, or hold it back until the handshake is answered.
     *
     * Held frames are not queued: the caller's intent is already recorded in
     * `_subs` / `_ordersSubscribed`, and that is what gets replayed.
     */
    private _sendGated;
    /**
     * Restart the liveness watchdog. A TCP connection routinely stays open after
     * the far end is gone and `onclose` may never fire; left alone that shows a
     * connected badge over a frozen price. Any inbound frame counts, including a
     * ping or a control ack.
     */
    private _armLiveness;
    /**
     * Silence is not death, so ask before concluding one.
     *
     * OpenAlgo's proxy keeps the connection alive with protocol-level WebSocket
     * pings, which a browser answers itself and never surfaces to JavaScript, and
     * it broadcasts nothing else on a schedule. A quiet symbol out of hours
     * therefore produces no inbound frame at all, and a bare timeout would hang
     * up on a perfectly healthy socket and resubscribe every `timeoutMs` all
     * night. The proxy answers `{ action:'ping' }` with a pong, and a build that
     * does not know the action answers an error, which proves the far end is
     * there just as well: any reply at all rearms the watchdog through
     * `_dispatch`. Only silence to a direct question is death.
     */
    private _probeLiveness;
    private _clearTimer;
    /** Abandon the current socket: stale callbacks are disarmed by the epoch bump. */
    private _dropSocket;
    onLtp(cb: (e: LtpEvent) => void): () => void;
    onDepth(cb: (symbol: string, exchange: string, depth: MarketDepth) => void): () => void;
    subscribe(mode: WsMode, symbol: string, exchange: string, depthLevel?: number): void;
    unsubscribe(mode: WsMode, symbol: string, exchange: string): void;
    /** Subscribe to real-time order updates (fills / cancels / rejections). Account-level; replayed on reconnect. */
    onOrderUpdate(cb: (e: OrderUpdateEvent) => void): () => void;
    subscribeOrders(): void;
    unsubscribeOrders(): void;
    /**
     * Close intentionally. The instance is reusable afterwards: `connect()` opens
     * a fresh session.
     *
     * Bookkeeping is cleared with the socket because after this call nothing is
     * subscribed, and state that says otherwise is a lie a later reconnect would
     * act on. Event callbacks survive: the caller holds their unsubscribe
     * functions and never asked to drop them.
     */
    close(): void;
    /**
     * Gap check for a numbered stream. Returns false for a duplicate, which is
     * normal right after a resubscribe. Inert when the server sends no sequence,
     * which is the documented OpenAlgo case.
     */
    private _sequenceOk;
    private _dispatch;
}
