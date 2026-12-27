/** Footprint columns, volume profiles and cluster ladders from classified trades. */
import type { IPrimitive, PrimitiveHost, PrimitiveRenderContext, PrimitiveHit, ZOrder } from '../index.js';
import { type FootprintBar, type FootprintCell } from './profile-model.js';
import { type FootprintTextColorMode } from './footprint-colors.js';
import { type FootprintSignals, type FootprintZone, type FootprintZoneEnd } from './footprint-signals.js';
import { type SessionWindow } from './market-profile.js';
export type FootprintStatRow = 'volume' | 'bidVolume' | 'askVolume' | 'delta' | 'minDelta' | 'maxDelta' | 'deltaPct' | 'cvd' | 'trades' | 'cumVolume' | 'cvdRatio' | 'session';
/**
 * `bidask` shades both sides by volume; `imbalance` leaves cells plain and fills
 * only diagonal imbalances, shading the candle body's rows; `delta`, `deltaPct`,
 * `volume`, `volumeDelta` and `deltaShadedVolume` print one value per row.
 * `deltaShadedVolume` (since 2.6.4) prints the row's volume on a cell coloured
 * and shaded by its delta.
 */
export type FootprintDisplayMode = 'bidask' | 'imbalance' | 'delta' | 'deltaPct' | 'volume' | 'volumeDelta' | 'deltaShadedVolume';
/** The zones `showZones` extends: stacked imbalances, multiple nodes and absorption. */
export type FootprintZoneGroup = 'stacked' | 'node' | 'absorption';
/** A zone that price came back to after it became active (since 2.6.4). */
export interface FootprintZoneAlert {
    zone: FootprintZone;
    /** Time of the bar whose range came back to the zone. */
    time: number;
}
export type FootprintCellStyle = 'heatmap' | 'profile' | 'ladder';
export type { FootprintTextColorMode } from './footprint-colors.js';
export interface FootprintOptions {
    /** Preferred full column width in media px, capped to the available bar slot. */
    cellWidth?: number;
    /** Fraction of the bar slot occupied by the column and candle. Default 0.9. */
    widthFactor: number;
    /** Effective price step (tickSize * rowTicks). Overrides bar.rowSize. */
    tickSize?: number;
    font: number;
    minTextHeight: number;
    textFade: number;
    displayMode: FootprintDisplayMode;
    /** Display quantities divided by this positive value; 1 shows raw units. Stats remain raw. */
    volumeDivisor: number;
    /** Abbreviate quantities to three significant figures (12.3K). False prints whole numbers. Default true. */
    compactNumbers: boolean;
    /** Intensity cells, volume-proportional bars, or square high-contrast cells. */
    cellStyle: FootprintCellStyle;
    /** Shade against each bar's busiest row, or against the busiest row on screen so clusters stand out. */
    intensityScope: 'bar' | 'visible';
    /** Text comparisons are independent of the cell background. */
    textColorMode: FootprintTextColorMode;
    textColor?: string;
    buyTextColor?: string;
    sellTextColor?: string;
    imbalanceRatio: number;
    imbalanceThreshold: number;
    /** Adjacent same-side imbalance run length. 0 disables brackets and stacked zones. */
    stackedImbalances: number;
    statsRows: readonly FootprintStatRow[];
    /** Ordered rows for a separate table below the footprints. Empty disables it (default). */
    tableRows: readonly FootprintStatRow[];
    /** Fixed table label column width in media px. Default 150. */
    tableLabelWidth: number;
    statsRowHeight: number;
    /** Fixed pane footer or labeled cards beneath each bar. */
    statsPosition: 'bottom' | 'bar';
    /** Cumulative delta preceding the supplied bars, for a rolling window. */
    cvdOffset: number;
    /** `'session'` restarts cumulative delta and cumulative volume at each session open. */
    cvdReset: 'none' | 'session';
    /** Session that letters and resets count from; omitted means local midnight. */
    sessionWindow?: SessionWindow;
    /** IANA zone for the session calendar; defaults to Asia/Kolkata. */
    timezone?: string;
    /** Length of one session-letter period in minutes. Default 30. */
    tpoMinutes: number;
    /** Draw real OHLC if supplied; legacy bars show a neutral range line. */
    showCandle: boolean;
    showPoc: boolean;
    pocStyle: 'marker' | 'outline';
    showValueArea: boolean;
    /** Fraction of volume in the contiguous value area around the POC. */
    valueAreaPercent: number;
    valueAreaColor?: string;
    /** Highlight the POC when this many consecutive bars share it. 0 (default) disables. */
    multipleNodeBars: number;
    nodeColor: string;
    /** Outline a big limit order of at least this many average cells. 0 (default) disables. */
    bigOrderMultiple: number;
    bigOrderColor: string;
    /** Band rows where bid and ask both reach this many average cells. 0 (default) disables. */
    absorptionMultiple: number;
    absorptionColor: string;
    /** Bars the average cell is taken over. Default 10. */
    signalLookback: number;
    /** Rows from the high or low a big order or absorption must be within. Default 3. */
    nearExtremeRows: number;
    /** Mark an aggressive delta flip after this many opposite bars. 0 (default) disables. */
    flipBars: number;
    flipMinDeltaPct: number;
    /** Extend stacked imbalances, multiple nodes and absorption to the right as zones. Default false. */
    showZones: boolean;
    /** Which of them `showZones` extends and alerts on (since 2.6.4). Default all three. */
    zoneKinds: readonly FootprintZoneGroup[];
    zoneEnd: FootprintZoneEnd;
    zoneActiveAfter: number;
    /** Zones start only in the newest this many bars (since 2.6.4). 0, the default, takes every bar. */
    zoneLookback: number;
    /** Dash-dot line at a high or low that traded on both bid and ask. Default false. */
    showUnfinishedAuctions: boolean;
    auctionHighColor?: string;
    auctionLowColor?: string;
    /** Bar delta printed under each column. Default false. */
    showDeltaLabels: boolean;
    /** Box the delta label when it disagrees with the bar's direction. Default false. */
    markDivergence: boolean;
    divergenceColor: string;
    /** Volume at price of the visible bars against the left edge. Default false. */
    showVisibleProfile: boolean;
    profileWidth: number;
    /**
     * Draw a 0 x 0 row at every row step a bar's trades skipped, so each column
     * spans its whole range. Display only: imbalances, the POC, value area and
     * signals still read the traded rows. Default true.
     */
    showEmptyRows: boolean;
    /** Fill the newest bar's last-price row with this colour. Omitted draws nothing. */
    lastPriceColor?: string;
    /** The newest bar is still forming, so it cannot close a zone or set an unfinished auction. Default true. */
    formingLastBar: boolean;
    buyColor?: string;
    sellColor?: string;
    /** Imbalanced cells, stacked imbalance brackets and stacked zones. */
    imbalanceBuyColor?: string;
    imbalanceSellColor?: string;
    /** Cells in the `volume` display mode, which otherwise take the colour of the side that traded more. */
    volumeColor?: string;
    /** The candle beside each column, and the body rows the `imbalance` mode shades. */
    candleUpColor?: string;
    candleDownColor?: string;
    /** Ask and bid bars of the visible-range profile. */
    profileAskColor?: string;
    profileBidColor?: string;
    /** Session letters in the table and the statistics cards. */
    sessionColor?: string;
    /** Background of the statistics table. */
    tableBackground?: string;
    pocColor: string;
    radius: number;
}
export declare const DEFAULT_FOOTPRINT_OPTIONS: FootprintOptions;
export interface FootprintBarStats {
    time: number;
    volume: number;
    bidVolume: number;
    askVolume: number;
    delta: number;
    /** Intrabar running delta extremes, including initial zero; null without trade-path metadata. */
    minDelta: number | null;
    maxDelta: number | null;
    deltaPct: number;
    cvd: number;
    /** Cumulative volume over the loaded bars, restarting with `cvdReset: 'session'`. */
    cumVolume: number;
    /** Cumulative delta divided by cumulative volume; 0 before any volume. */
    cvdRatio: number;
    /** Session letter of the period the bar opens in: A for the first `tpoMinutes`, and so on. */
    session: string;
    /** Null when a legacy input does not include an actual trade count. */
    trades: number | null;
    poc: number;
    vah: number;
    val: number;
}
export interface FootprintHover {
    time: number;
    /** The exact bucket price; null over a statistics card/table. */
    price: number | null;
    cell: FootprintCell | null;
    stats: FootprintBarStats;
}
/** Three significant figures, preserving fractional quantities and suffix rollover. */
export declare function compactVol(v: number): string;
export declare class Footprint implements IPrimitive {
    private _bars;
    private _opts;
    private _host;
    private _stats;
    private _signals;
    /** Only visible painted rows/cards are interactive, in media pixels. */
    private _cols;
    private _rc;
    private _inferredStep;
    private _primed;
    /** Time of the newest bar at the last `setBars`: touches from it on are live. */
    private _liveFrom;
    private readonly _alertHandlers;
    /** Zones already reported or already touched when first seen, by kind, origin and low. */
    private readonly _alerted;
    constructor(opts?: Partial<FootprintOptions>);
    attached(host: PrimitiveHost): void;
    detached(): void;
    zOrder(): ZOrder;
    private _validateOptions;
    private _signalOptions;
    setBars(bars: readonly FootprintBar[]): void;
    setOptions(patch: Partial<FootprintOptions>): void;
    options(): FootprintOptions;
    /**
     * Called once for each zone that `showZones` extends (so nothing is reported
     * while it is off) when a bar's range comes back to it after it became active
     * (since 2.6.4), the moment to raise an alert or play a sound. The first bars
     * a footprint is given are history and report nothing; each later `setBars`
     * is read as the live tail, so a touch in the bar that was newest at the
     * previous call, or in any bar after it, is reported. `setBars([])`, or bars
     * that start again from an older bar, begin a new history. Returns the
     * unsubscribe.
     */
    onZoneAlert(handler: (alert: FootprintZoneAlert) => void): () => void;
    private _reportTouches;
    stats(): readonly FootprintBarStats[];
    /**
     * Multiple nodes, big orders, absorption, flips, divergence, zones and
     * unfinished auctions for the loaded bars, under the current options. Zones
     * carry `activeTime` and `endTime`, so a host can raise its own alerts.
     */
    signals(): FootprintSignals;
    private _step;
    autoscaleInfo(): {
        min: number;
        max: number;
    } | null;
    private _recomputeStats;
    /** Price boundaries, not a minimum pixel size: tiny rows must never overlap. */
    private _bounds;
    /** Quantity text: compact by default, otherwise whole numbers with separators. */
    private _format;
    /** The value a cell is shaded by in a single-value mode, and the peak it is measured against. */
    private _cellMeasure;
    private _peak;
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
    /** Zones and unfinished auctions sit behind the columns. */
    private _drawAcross;
    /** Imbalance-mode fill: stronger as the ratio passes two and three times the threshold, full against zero. */
    private _imbalanceStrength;
    private _drawColumn;
    /** Row prices of the drawn cells between the bar's open and close rows, inclusive. */
    private _bodyRows;
    /** The row price holding `price`: the nearest row, which on the row grid is the one whose span contains it. */
    private _rowOf;
    private _outlineBody;
    private _drawValueArea;
    private _drawBrackets;
    /** Lowest painted edge of a column: its bottom row or its candle's low. */
    private _columnBottom;
    /** Delta label and flip marker under (or, for a selling flip, over) the column. */
    private _drawUnder;
    private _drawCandle;
    private _cell;
    private _drawCard;
    private _drawFooter;
    private _statColor;
    private _metric;
    private _statText;
    hitTest(x: number, y: number): PrimitiveHit | null;
    hoverAt(x: number, y: number, rc?: PrimitiveRenderContext): FootprintHover | null;
}
