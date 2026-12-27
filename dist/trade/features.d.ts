/**
 * Declarations for the trading operations that came after place, modify and
 * cancel: account reads, order preview, durations, leverage, and the native
 * position commands.
 *
 * The rule here is the opposite of the original capability flags. Those treat
 * an omission as "the legacy route still works", because a provider written
 * before they existed must keep placing orders. Nothing written before this
 * file can carry an account, a duration or a close, so an omission here means
 * unsupported. A host that assumed otherwise would drop the field on the wire
 * and send the order somewhere the user did not choose, or dress an opposite
 * order up as a native close.
 */
import type { TradingCapabilityResult } from '../index.js';
import type { OrderType } from './types.js';
/** Time in force for a new order. `GTD` needs an expiry. */
export type OrderDuration = 'DAY' | 'IOC' | 'FOK' | 'GTC' | 'GTD';
/** Every duration the request schema understands, in display order. */
export declare const ORDER_DURATIONS: readonly OrderDuration[];
export type TradingFeature = 'accounts' | 'executions' | 'orderHistory' | 'preview' | 'duration' | 'leverage' | 'close' | 'partialClose' | 'reverse' | 'brackets';
/** What a provider declares. Omitted, false and `'unknown'` all refuse. */
export interface TradingFeatures {
    /** Account list, snapshots, positions and selection. */
    readonly accounts?: boolean | 'unknown';
    readonly executions?: boolean | 'unknown';
    readonly orderHistory?: boolean | 'unknown';
    readonly preview?: boolean | 'unknown';
    /** Durations accepted on new orders. Omitted: no explicit duration may be sent. */
    readonly durations?: readonly OrderDuration[];
    readonly leverage?: boolean | 'unknown';
    readonly close?: boolean | 'unknown';
    readonly partialClose?: boolean | 'unknown';
    readonly reverse?: boolean | 'unknown';
    /** Brackets whose stop and target legs the provider itself links. */
    readonly brackets?: boolean | 'unknown';
}
export interface TradingFeatureRequest {
    readonly feature: TradingFeature;
    readonly symbol?: string | undefined;
    readonly exchange?: string | undefined;
    readonly account?: string | undefined;
    readonly mode?: 'live' | 'analyzer' | undefined;
    readonly type?: OrderType | undefined;
    readonly duration?: OrderDuration | undefined;
}
/** A configured provider returning undefined, throwing or answering late declares nothing. */
export type TradingFeatureSource = TradingFeatures | ((request: Readonly<TradingFeatureRequest>) => TradingFeatures | undefined);
/** The words a refusal uses for a feature, shared so every surface says the same thing. */
export declare function tradingFeatureLabel(feature: TradingFeature): string;
/** Shared by host controls, the order engine, the account manager and the simulated broker. */
export declare function checkTradingFeature(source: TradingFeatureSource | undefined, request: TradingFeatureRequest): TradingCapabilityResult;
