/**
 * Order flow signals read across footprint bars: multiple nodes, big limit
 * orders, absorption, aggressive delta flips, price/delta divergence, zones that
 * extend right until price deals with them, and unfinished auctions. Pure, so a
 * host can drive alerts or a scanner from it without a chart.
 */
import type { FootprintBar } from './profile-model.js';
/**
 * When a zone stops extending: `'closeInside'` once a closed bar closes inside
 * it or any bar trades right through it, `'traverse'` only when a bar trades
 * through it, `'touch'` as soon as any bar trades into it.
 */
export type FootprintZoneEnd = 'closeInside' | 'traverse' | 'touch';
export type FootprintZoneKind = 'stackedBuy' | 'stackedSell' | 'node' | 'absorption';
export interface FootprintSignalOptions {
    imbalanceRatio: number;
    /** Minimum dominant-side quantity for a diagonal imbalance, raw units. */
    imbalanceThreshold: number;
    /** Adjacent same-side imbalances that form a stacked zone. 0 disables. */
    stackedImbalances: number;
    /** Consecutive bars whose highest-volume row sits at one price. 0 disables, otherwise at least 2. */
    multipleNodeBars: number;
    /** A big limit order is at least this many times the average cell. 0 disables. */
    bigOrderMultiple: number;
    /** Absorption needs bid and ask each at least this many times their average cell. 0 disables. */
    absorptionMultiple: number;
    /** Bars, the current one included, that the average cell is taken over. */
    signalLookback: number;
    /** How near the bar's high or low, in rows, a big order or absorption must be. */
    nearExtremeRows: number;
    /** Bars of opposite delta before an aggressive flip. 0 disables. */
    flipBars: number;
    /** Minimum |delta| of the flip bar, as a percentage of its volume. */
    flipMinDeltaPct: number;
    zoneEnd: FootprintZoneEnd;
    /** Whole bars that must trade completely beyond a zone before it is active for alerts. */
    zoneActiveAfter: number;
    /** Zones start only in the newest this many bars (since 2.6.4). 0, the default, takes every bar. */
    zoneLookback: number;
    /**
     * The newest bar is still forming: its close is not final, so it cannot end a
     * zone by closing inside it, and its high and low are not final, so it gets no
     * unfinished auction yet.
     */
    formingLastBar: boolean;
}
export declare const DEFAULT_FOOTPRINT_SIGNAL_OPTIONS: FootprintSignalOptions;
export interface FootprintZone {
    kind: FootprintZoneKind;
    /** Time of the bar the zone starts after. */
    time: number;
    /** Price span, from the outer edge of its lowest row to the outer edge of its highest. */
    low: number;
    high: number;
    /** Time of the bar that ended it, or null while it still extends. */
    endTime: number | null;
    /** Time of the bar that made it active for alerts, or null. */
    activeTime: number | null;
    /**
     * Time of the first bar after it became active whose high to low range
     * reached it, which is when an alert fires (since 2.6.4), or null. A bar that
     * jumps across the zone reaches it too, as it would trigger a stop there.
     */
    touchTime: number | null;
}
export interface FootprintAuction {
    /** Time of the bar whose extreme traded on both bid and ask. */
    time: number;
    side: 'high' | 'low';
    price: number;
    /** Time of the first later bar that traded beyond the price, or null. */
    endTime: number | null;
}
export interface FootprintBarSignals {
    time: number;
    /** Its highest-volume row matches a neighbour's: part of a multiple node. */
    node: boolean;
    /** Row price of a big limit order on the bid (near the low) or the ask (near the high). */
    bigBid: number | null;
    bigAsk: number | null;
    /** Row price spans where heavy volume traded on both sides near an extreme. */
    absorption: {
        low: number;
        high: number;
    }[];
    /** +1 aggressive buying flip, -1 aggressive selling flip, 0 none. */
    flip: -1 | 0 | 1;
    /** An up bar with negative delta or a down bar with positive delta. */
    divergence: boolean;
}
export interface FootprintSignals {
    bars: FootprintBarSignals[];
    zones: FootprintZone[];
    auctions: FootprintAuction[];
}
/** Signals for `bars`, oldest first, using {@link DEFAULT_FOOTPRINT_SIGNAL_OPTIONS} for anything not given. */
export declare function footprintSignals(bars: readonly FootprintBar[], options?: Partial<FootprintSignalOptions>): FootprintSignals;
