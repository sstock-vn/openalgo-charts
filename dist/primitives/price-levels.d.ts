/**
 * Price-level family, built on the primitive API (ARCHITECTURE.md §8). A price
 * level is a horizontal line at a meaningful price **and** a matching tag on the
 * price axis, and the two halves toggle independently.
 *
 * WHY one options group per level instead of a list of lines and a list of
 * labels: the two halves of a level are one idea. Reference terminals split them
 * across separate menus, so a level's line and its label drift apart and a user
 * ends up with an axis tag for a line that is not drawn. Here `line` and `label`
 * are two flags on the same group, which cannot come apart.
 *
 * WHY the session comes from the bar gaps and never from a calendar midnight:
 * the overnight break is the only thing in the data that says where a trading
 * day ends, and a fixed midnight lands mid-session for half the world's
 * exchanges. `sessionStartFlags` already reads it back (and falls back to the
 * calendar only when the series shows no readable break, which is the right
 * answer for daily bars). That bug was fixed in 1.2.0; this file does not
 * reintroduce it.
 *
 * WHY levels with no data draw nothing rather than drawing at zero: extended
 * hours need a phase the historical feed does not carry, and bid/ask need a live
 * quote it does not carry either. A missing value is `null`, never `0`, so the
 * level stays inert and a host can render its control disabled with the state
 * still visible (`available(kind)`), which is what the UI standard asks for.
 *
 * WHY there is no `autoscaleInfo`: a previous close a gap away from the session
 * in view would stretch the range and flatten the bars the user is actually
 * looking at. A reference level that scrolls off the top is the lesser harm, and
 * it is what the last-price line already does.
 */
import type { IPrimitive, PrimitiveHost, PrimitiveRenderContext, ZOrder } from './primitive.js';
import type { Bar } from '../model/bar.js';
import type { SeriesStyle } from '../render/series-style.js';
import { type CanvasLineStyle } from '../render/grid.js';
export type PriceLevelKind = 'previousClose' | 'sessionHigh' | 'sessionLow' | 'lastPrice' | 'preMarketOpen' | 'preMarketClose' | 'postMarketOpen' | 'postMarketClose' | 'bid' | 'ask';
/** Every level, in the order a settings panel should list them. */
export declare const PRICE_LEVEL_KINDS: readonly PriceLevelKind[];
/** One level's appearance. `line` and `label` are the two independent toggles. */
export interface PriceLevelStyle {
    /** Draw the horizontal line across the plot. */
    line: boolean;
    /** Draw the matching tag on the price axis. */
    label: boolean;
    /** Line and tag colour. Unset falls through to the theme (see `defaultColor`). */
    color?: string;
    /** Line width in media px. Default 1. */
    lineWidth?: number;
    /** Line dash. Default per kind. */
    lineStyle?: CanvasLineStyle;
    /** Axis tag text. Default: the price, formatted by the scale. */
    text?: string;
    /**
     * Fraction of the plot width the line spans, measured from the price axis.
     * 1 = full width (default), the same meaning `PriceLine` gives it.
     */
    extentFromRight?: number;
}
/**
 * Which part of the trading day a bar belongs to. Only a host knows this: the
 * OHLC feed carries no phase, and guessing it from the clock would be wrong for
 * every exchange but the one guessed for.
 */
export type MarketPhase = 'pre' | 'regular' | 'post';
/** Classify a bar into a market phase; null/undefined means "unknown". */
export type MarketPhaseFn = (bar: Bar) => MarketPhase | null | undefined;
/** A live top-of-book quote. Either side may be absent. */
export interface PriceLevelQuote {
    bid?: number | null;
    ask?: number | null;
}
export interface PriceLevelsOptions {
    /** Per-level overrides, merged over the defaults. */
    levels?: Partial<Record<PriceLevelKind, Partial<PriceLevelStyle>>>;
    /** IANA zone for the calendar fallback when the bars show no session break. */
    timezone?: string;
    /** Extended-hours classifier. Absent leaves the four extended levels inert. */
    marketPhase?: MarketPhaseFn | null;
    /** Live quote, as a value or a callback read each frame. Absent leaves bid/ask inert. */
    quote?: PriceLevelQuote | (() => PriceLevelQuote | null | undefined) | null;
}
/** Each level's price for the current context, or null when it has no data. */
export type PriceLevelValues = Record<PriceLevelKind, number | null>;
export interface PriceLevelInput {
    bars: readonly Bar[];
    /**
     * UTC seconds at the right edge of the viewport: the session containing it is
     * "the session in view", and the level before it is its previous session.
     * Default (and anything past the last bar) anchors on the last bar.
     */
    anchorTime?: number;
    timezone?: string;
    marketPhase?: MarketPhaseFn | null;
    quote?: PriceLevelQuote | null;
}
/**
 * Every level's price for one viewport, or null where the data cannot say.
 *
 * Pure, so the levels are testable without a canvas, and callable by a host that
 * wants the numbers for a readout rather than for a line.
 */
export declare function computePriceLevels(input: PriceLevelInput): PriceLevelValues;
/**
 * The last-price level as the series style already expresses it.
 *
 * That level is not duplicated here: `priceLineVisible` and `lastValueVisible`
 * are exactly this family's `line` and `label` under older names, and the pane
 * draws them. These two functions are the translation, so a host can present the
 * last price in the same shape as every other level and write the answer back to
 * the series it belongs to.
 */
export declare function lastPriceLevelFromSeriesStyle(style: Pick<SeriesStyle, 'priceLineVisible' | 'lastValueVisible'>): Pick<PriceLevelStyle, 'line' | 'label'>;
/** The series-style patch a last-price level group means. */
export declare function seriesStyleForLastPriceLevel(level: Pick<PriceLevelStyle, 'line' | 'label'>): Pick<SeriesStyle, 'priceLineVisible' | 'lastValueVisible'>;
export declare class PriceLevels implements IPrimitive {
    private readonly _levels;
    private _timezone;
    private _phase;
    private _quote;
    private _values;
    private _host;
    constructor(options?: PriceLevelsOptions);
    attached(host: PrimitiveHost): void;
    detached(): void;
    zOrder(): ZOrder;
    /** One level's resolved style, for a host rendering its controls. */
    level(kind: PriceLevelKind): Readonly<PriceLevelStyle>;
    /** Patch one level. The two toggles move independently: neither implies the other. */
    setLevel(kind: PriceLevelKind, patch: Partial<PriceLevelStyle>): void;
    /** Patch several levels, plus the shared options, in one repaint. */
    setOptions(options: PriceLevelsOptions): void;
    /** Feed a live top-of-book quote; null clears it and the bid/ask levels go inert. */
    setQuote(quote: PriceLevelQuote | null): void;
    /**
     * Level prices as of the last frame. Values depend on the viewport, so they
     * are computed while drawing; before the first frame every level reads null.
     * A host that needs them without a chart calls {@link computePriceLevels}.
     */
    values(): Readonly<PriceLevelValues>;
    /**
     * Whether a level has data in the current context. False is the signal to
     * render its control disabled rather than to hide it: "no previous session
     * yet" is information, an absent checkbox is not.
     */
    available(kind: PriceLevelKind): boolean;
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
}
