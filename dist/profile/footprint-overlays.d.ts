/**
 * Footprint layers drawn across bars rather than inside one column: zones that
 * extend right, unfinished auction lines, the visible-range profile, and the
 * flip markers. Kept apart from the column renderer, which they only read.
 */
import type { PrimitiveRenderContext } from '../index.js';
import type { FootprintAuction, FootprintZone } from './footprint-signals.js';
import type { FootprintBar } from './profile-model.js';
export interface OverlayColors {
    stackedBuy: string;
    stackedSell: string;
    node: string;
    absorption: string;
    auctionHigh: string;
    auctionLow: string;
}
/** Zones from the origin bar's right edge to the left edge of the bar that ended them, else to the plot edge. */
export declare function drawZones(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext, zones: readonly FootprintZone[], colors: OverlayColors, bottom: number): void;
/** Dash-dot lines on the outer edge of an unfinished extreme, `edge` giving that edge's y for a bar and side. */
export declare function drawAuctions(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext, auctions: readonly FootprintAuction[], colors: OverlayColors, edge: (auction: FootprintAuction) => number): void;
/** A filled triangle pointing up (buy) or down (sell) with its tip at `tipY`. */
export declare function drawFlip(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext, x: number, tipY: number, size: number, up: boolean, color: string): void;
/**
 * Volume at price over the visible bars, against the left edge: a label column
 * with the row total, then the ask volume bar and the bid volume bar joined to it.
 */
export declare function drawVisibleProfile(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext, bars: readonly FootprintBar[], step: number, width: number, bottom: number, buy: string, sell: string, bg: string, text: string, poc: string, format: (v: number) => string, font: number): void;
