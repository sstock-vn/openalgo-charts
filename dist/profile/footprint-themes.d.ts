/**
 * Named colour sets for a footprint (since 2.6.4). Each is a plain options
 * patch, so a host spreads one under its own choices:
 * `new Footprint({ ...FOOTPRINT_THEMES.ocean, displayMode: 'bidask' })`.
 * Daylight is for a light chart; the others are for a dark one. A theme sets
 * colours only, never the chart's background.
 */
import type { FootprintOptions } from './footprint-primitive.js';
export type FootprintThemeName = 'ocean' | 'ember' | 'forest' | 'neon' | 'monochrome' | 'daylight';
/** The colours a theme sets, each an optional `FootprintOptions` colour. */
export type FootprintThemeColors = Readonly<Pick<FootprintOptions, 'buyColor' | 'sellColor' | 'volumeColor' | 'candleUpColor' | 'candleDownColor' | 'textColor' | 'imbalanceBuyColor' | 'imbalanceSellColor' | 'lastPriceColor' | 'pocColor' | 'nodeColor' | 'divergenceColor' | 'bigOrderColor' | 'absorptionColor' | 'auctionHighColor' | 'auctionLowColor' | 'profileAskColor' | 'profileBidColor' | 'sessionColor' | 'tableBackground'>>;
export declare const FOOTPRINT_THEMES: Readonly<Record<FootprintThemeName, FootprintThemeColors>>;
