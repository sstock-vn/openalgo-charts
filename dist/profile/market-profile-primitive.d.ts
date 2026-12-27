/**
 * Market Profile / TPO renderer (ARCHITECTURE.md §8, §6A). Draws the output of
 * `computeMarketProfile` on-chart: per-session TPO letter columns, the Point of
 * Control / Value Area lines, Initial Balance, single prints and tails, poor
 * highs / lows, the developing POC-VA track, naked prior levels, day / open type
 * labels and an optional volume sub-profile.
 *
 * A pane primitive: it overlays the price range rather than driving it (though
 * `autoscaleInfo` reports its extent so a profile-only chart still frames).
 *
 * **Letters degrade to bricks automatically.** A TPO row is only as tall as the
 * price scale makes it, so at some zoom level a letter stops fitting. Rather
 * than clip glyphs or make the user toggle a setting, the renderer crossfades:
 * the block is always drawn and the letter fades in over `letterFade` px above
 * `minLetterHeight`, so zooming through the threshold reads as one continuous
 * change instead of a jump.
 */
import type { IPrimitive, PrimitiveHit, PrimitiveHost, PrimitiveRenderContext, ZOrder } from '../index.js';
import type { MarketProfileResult, MarketProfileSessionResult, MarketProfileLevel } from './market-profile.js';
/**
 * `auto` crossfades letters into bricks as rows get short (the default).
 * `compact` keeps high-contrast letters, using a pixel font in short rows.
 * The remaining modes pin the choice.
 */
export type MpBlockDisplay = 'auto' | 'compact' | 'blocks+letters' | 'letters' | 'blocks';
/**
 * What drives a block's colour.
 * `period`: one hue per TPO period, so the session's shape over time is visible.
 * `valueArea`: inside vs outside the value area.
 * `count` / `volume`: heat by TPO count or traded volume at that row.
 * `uniform`: a single colour.
 */
export type MpColorMode = 'period' | 'valueArea' | 'count' | 'volume' | 'uniform';
/** Default period palette: 12 hues that stay distinct on a dark background. */
export declare const TPO_PERIOD_COLORS: readonly string[];
export interface MarketProfilePrimitiveOptions {
    /** `auto` fades letters to bricks; `compact` preserves small pixel glyphs. */
    blockDisplay: MpBlockDisplay;
    /** Row height (px) below which a letter no longer fits and bricks take over. */
    minLetterHeight: number;
    /** Height (px) over which the letter fades in above `minLetterHeight`. */
    letterFade: number;
    /** Width of one TPO column in media px. */
    letterWidth: number;
    /** Letter font size in media px. Auto-shrinks to fit short rows. */
    font: number;
    colorMode: MpColorMode;
    /** Period palette for `colorMode: 'period'`. */
    periodColors: readonly string[];
    color: string;
    vaColor: string;
    opacity: number;
    /** Dim blocks outside the value area to this alpha (1 = no dimming). */
    outsideVaOpacity: number;
    zOrder: ZOrder;
    /** Draw each period in its own column slot instead of packing rows left. */
    split: boolean;
    /** Lowercase `o` beside each session's opening-price row. */
    showSessionOpen: boolean;
    sessionOpenColor: string;
    /** `#` beside the latest close, on the newest supplied session only. */
    showLastPrice: boolean;
    lastPriceColor: string;
    /** Gap in px between session profiles. */
    profileSpacing: number;
    showPoc: boolean;
    pocColor: string;
    pocThickness: number;
    showPocLabel: boolean;
    showValueArea: boolean;
    vahColor: string;
    valColor: string;
    showValueAreaLabels: boolean;
    fillValueArea: boolean;
    valueAreaFillColor: string;
    valueAreaFillOpacity: number;
    showInitialBalance: boolean;
    ibColor: string;
    showSinglePrints: boolean;
    singlePrintColor: string;
    /** Buying / selling tails, when the model promoted them (`tailEdges`). */
    showTails: boolean;
    buyTailColor: string;
    sellTailColor: string;
    /** Mark a session high / low that printed more than one TPO. */
    showPoorHighLow: boolean;
    poorColor: string;
    /** Extend untraded prior POC / VAH / VAL to the right edge. */
    showNakedLevels: boolean;
    nakedColor: string;
    /** Trace the POC / value area as they developed through the session. */
    showDevelopingPoc: boolean;
    developingPocColor: string;
    showDevelopingVa: boolean;
    developingVaColor: string;
    /** Per-level TPO count column, drawn just past the blocks. */
    showTpoCounts: boolean;
    countColor: string;
    /** Session label / day type / open type text above each profile. */
    showSessionLabel: boolean;
    showDayType: boolean;
    showOpenType: boolean;
    labelColor: string;
    showVolumeProfile: boolean;
    volumeProfileWidth: number;
    volumeProfileSide: 'left' | 'right';
    volumeColor: string;
    /** Print volume per row; compact mode uses pixel digits down to 5 physical px. */
    showVolumeValues: boolean;
}
export declare const DEFAULT_MARKET_PROFILE_PRIMITIVE_OPTIONS: MarketProfilePrimitiveOptions;
/** Hover payload for a TPO row, for a host-drawn tooltip. */
export interface MarketProfileHover {
    sessionIndex: number;
    price: number;
    level: MarketProfileLevel;
    session: MarketProfileSessionResult;
    isPoc: boolean;
    inValueArea: boolean;
    isSinglePrint: boolean;
}
export declare class MarketProfile implements IPrimitive {
    private _result;
    private _opts;
    private _host;
    /** Session x-extents from the last paint, for hit-testing (media px). */
    private _boxes;
    private _rowH;
    private _rc;
    private readonly _sessionSplits;
    constructor(result?: MarketProfileResult | null, opts?: Partial<MarketProfilePrimitiveOptions>);
    attached(host: PrimitiveHost): void;
    detached(): void;
    zOrder(): ZOrder;
    options(): MarketProfilePrimitiveOptions;
    autoscaleInfo(): {
        min: number;
        max: number;
    } | null;
    setData(result: MarketProfileResult): void;
    setOptions(patch: Partial<MarketProfilePrimitiveOptions>): void;
    /** Effective display for an index in the current result; false if missing. */
    isSessionSplit(sessionIndex: number): boolean;
    /** Split/unsplit one session. Null restores its global default. */
    setSessionSplit(sessionIndex: number, split: boolean | null): boolean;
    private _sessionKey;
    /** Report the session under the pointer so a host can show a tooltip. */
    hitTest(x: number, y: number): PrimitiveHit | null;
    /**
     * Full hover payload for `(x, y)` in media px. `rc` defaults to the context of
     * the last paint, so a crosshair handler can just call `hoverAt(p.x, p.y)`.
     */
    hoverAt(x: number, y: number, rc?: PrimitiveRenderContext): MarketProfileHover | null;
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
    /**
     * How opaque the letter is at this row height: 0 below the threshold, 1 well
     * above, linear between. The block stays visible throughout, so the change
     * reads as a fade rather than a swap.
     */
    private _letterAlpha;
    private _blockColor;
    /**
     * One session's paint. The layers go down in this order, and the order is
     * what decides what covers what: the value-area wash, the volume bars
     * (`_drawVolume`), the TPO blocks and their letters, the counts, the single
     * prints, tails and initial balance along the left edge, the value-area,
     * POC and poor high or low lines, the developing track (`_drawDeveloping`),
     * the open and last price markers (`_drawPriceMarker`), and the header.
     * Kept as one method on purpose: per-layer methods cost bytes in the tier,
     * since method names and the fields they would share survive minification.
     */
    private _drawSession;
    private _drawPriceMarker;
    private _drawVolume;
    /** Step-plot one developing series across the session. */
    private _drawDeveloping;
    /** Untraded prior POC / VAH / VAL, extended to the right edge. */
    private _drawNaked;
}
