import type { OrderType } from './types.js';
export type TradingOperation = 'place' | 'modify' | 'cancel';
/** Optional restrictions on existing write paths; omissions preserve legacy support. */
export interface TradingCapabilities {
    readonly place?: boolean | 'unknown';
    readonly modify?: boolean | 'unknown';
    readonly cancel?: boolean | 'unknown';
    /** Accepted types for new orders. An empty list disables placement. */
    readonly orderTypes?: readonly OrderType[];
    /** Accepted modes for new orders; does not change the broker's actual mode. */
    readonly modes?: readonly ('live' | 'analyzer')[];
}
export interface TradingCapabilityRequest {
    readonly operation: TradingOperation;
    readonly symbol?: string;
    readonly exchange?: string | undefined;
    readonly orderId?: string | undefined;
    readonly type?: OrderType | undefined;
    readonly mode?: 'live' | 'analyzer' | undefined;
}
/** A configured provider returning undefined declares that support is unavailable. */
export type TradingCapabilitySource = TradingCapabilities | ((request: Readonly<TradingCapabilityRequest>) => TradingCapabilities | undefined);
export type TradingCapabilityResult = {
    supported: true;
} | {
    supported: false;
    reason: string;
};
/** Shared by host controls and the write boundary. Never grants broker authority. */
export declare function checkTradingCapability(source: TradingCapabilitySource | undefined, request: TradingCapabilityRequest): TradingCapabilityResult;
/** Raised only before delivery, so an unsupported write does not become ambiguous. */
export declare class TradingCapabilityError extends Error {
    readonly preflight: true;
    readonly operation: TradingOperation;
    constructor(operation: TradingOperation, reason: string);
}
export declare function assertTradingCapability(source: TradingCapabilitySource | undefined, request: TradingCapabilityRequest): void;
