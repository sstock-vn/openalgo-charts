/**
 * Multi-symbol comparison: put a second instrument on the primary one's pane
 * and read them together (NIFTY against BANKNIFTY, a stock against its index).
 *
 * Headless, in the spirit of `DrawingController` (src/draw/controller.ts) and
 * `ReplayController`: it owns the series, the alignment and the scales, and
 * ships no DOM, so the host draws its own symbol chips and legend rows from
 * `list()`.
 *
 * Three decisions carry the design:
 *
 * 1. **Each comparison owns a scale.** A free legacy overlay or left scale
 *    preserves the first source's placement; additional sources use named
 *    hidden scales so their different price units cannot affect one another.
 *
 * 2. **Comparability comes from the scale, not from the data.** The bars handed
 *    over are stored as the instrument's own prices, so the legend, the
 *    crosshair and any live update still speak in real prices. What makes the
 *    lines readable together is the pane mode: `percentage` and
 *    `indexed-to-100` give every scale its own baseline (its first visible
 *    close, or an explicit common timestamp), and `_mirror` gives it the same
 *    band of percent the primary's axis is showing. Without that mirror each
 *    scale would autoscale to its own data and a 1% mover would look exactly
 *    like a 10% mover, both filling the pane.
 *
 * 3. **Alignment is by timestamp** and lives in `./align`, which documents what
 *    happens in each direction of mismatch.
 *
 * Each comparison owns a scale and baseline. Further instruments use keyed
 * hidden scales so their absolute prices cannot change another source's units.
 */
import { type PriceScale } from '../scale/price-scale.js';
import type { SeriesApi } from '../model/series.js';
import { type SeriesType } from '../model/chart-type-registry.js';
import type { SeriesStyle } from '../render/series-style.js';
import type { Bar, SeriesDataItem } from '../model/bar.js';
import type { IPrimitive } from '../primitives/primitive.js';
import type { AddSeriesOptions } from '../core/chart.js';
import { type ComparisonAlignment } from './align.js';
/**
 * How the pane quotes prices while a comparison is on it. The two rebasing
 * modes are the reason the lines are comparable at all; `none` leaves the
 * pane's own mode alone, for a host that wants the raw overlay.
 */
export type ComparisonMode = 'percentage' | 'indexed-to-100' | 'none';
/** Independent first-visible closes, or the first visible timestamp shared by all visible sources. */
export type ComparisonBaseline = 'first-visible' | 'common';
export interface ComparisonOptions {
    /** Instrument label, e.g. 'BANKNIFTY'. Carried on the handle for the host's UI. */
    symbol: string;
    /** The instrument's own bars. Aligned to the primary series, see `./align`. */
    bars: readonly SeriesDataItem[];
    /** Line colour shorthand; `style.color` wins if both are given. */
    color?: string;
    /** Style overrides merged onto the chart type's defaults. */
    style?: SeriesStyle;
    /** Renderer for the comparison. Default 'line'. */
    type?: SeriesType;
    /** Pane to draw on. Default: the price pane, wherever it sits (`Chart.primaryPaneIndex`). */
    paneIndex?: number;
}
export interface ComparisonControllerOptions {
    /** Pane mode applied while any comparison is on it. Default 'percentage'. */
    mode?: ComparisonMode;
    /** Baseline policy. Default 'first-visible' preserves existing integrations. */
    baseline?: ComparisonBaseline;
}
/** What `addComparison` hands back: one instrument on the chart. */
export interface ComparisonHandle {
    readonly symbol: string;
    /**
     * The series this comparison draws through, for style patches and markers.
     * Data set on it directly skips alignment (use `setBars`), and removing it
     * directly leaves the pane rebased with nothing on it (use `remove`).
     */
    readonly series: SeriesApi;
    /** The slot of the pane it draws on, read live: it follows that pane through a move. */
    readonly paneIndex: number;
    /** The hidden scale it maps to. Never the pane's own price axis. */
    priceScale(): PriceScale;
    /** How the last alignment against the primary's bars went. */
    alignment(): ComparisonAlignment;
    /** Eligible aligned bar in its own price units; null for gaps, suppressed baselines or forming replay candles. */
    barAt(time: number): Readonly<Bar> | null;
    /** Replace the instrument's bars (a longer history, a refreshed fetch). */
    setBars(bars: readonly SeriesDataItem[]): void;
    /** Take this instrument off the chart. Safe to call twice. */
    remove(): void;
    /** Every comparison on this chart, in the order they were added. */
    list(): readonly ComparisonHandle[];
}
/**
 * The slice of a pane the controller reads. Declared structurally, like
 * `ReplayViewport`, so nothing here depends on `Pane` beyond the two members
 * that decide where a comparison can go.
 */
export interface ComparisonPane {
    readonly priceScale: PriceScale;
    series(): readonly {
        readonly scaleId: string;
        readonly style?: SeriesStyle;
    }[];
}
/**
 * The slice of the chart this controller needs. `Chart` satisfies it; declaring
 * it structurally keeps the controller testable against a stub.
 */
export interface ComparisonChartHost {
    addSeries(type: SeriesType, options: AddSeriesOptions): SeriesApi;
    panes(): readonly ComparisonPane[];
    addPrimitive(primitive: IPrimitive, paneIndex?: number): void;
    removePrimitive(primitive: IPrimitive): void;
    primarySeries(): SeriesApi | null;
    /** Avoids allocating a primary history copy when the host provides it. */
    primaryBars?(): readonly Bar[];
    getVisibleLogicalRange?(): {
        from: number;
        to: number;
    };
    on?(event: string, callback: (payload: unknown) => void): () => void;
    /** The shared logical axis locates visible primary bars even when another series adds times. */
    readonly dataLayer: {
        readonly length: number;
        indexToTime?(index: number): number | undefined;
    };
    /** Slot of the price pane, the default target. Absent means slot 0. */
    primaryPaneIndex?(): number;
}
export declare class ComparisonController {
    private readonly _chart;
    private _mode;
    private _baseline;
    private readonly _panes;
    /** Insertion-ordered, and the handle is the key so `remove` is a lookup. */
    private readonly _items;
    /** Axis length plus primary identity and boundaries avoid scanning history each frame. */
    private _alignedAt;
    /** Guards `realign` against re-entry through its own `setData` repaint. */
    private _realigning;
    private _nextScale;
    private _syncing;
    private _alignedPrimary;
    private _primaryLength;
    private _primaryFirst;
    private _primaryLast;
    private readonly _off;
    private _destroyed;
    constructor(chart: ComparisonChartHost, options?: ComparisonControllerOptions);
    /** Put an instrument on the chart alongside the primary series. */
    add(options: ComparisonOptions): ComparisonHandle;
    /** Take one instrument off. Returns false if it was already gone. */
    remove(handle: ComparisonHandle): boolean;
    /** Every comparison on the chart, in the order they were added. */
    list(): readonly ComparisonHandle[];
    /** Take them all off, putting every pane back the way it was found. */
    clear(): void;
    /**
     * Change the mode the panes are held in while comparisons are on them.
     * Panes that already have one switch immediately.
     */
    setMode(mode: ComparisonMode): void;
    get mode(): ComparisonMode;
    /** Select a shared timestamp without changing the instruments' stored price units. */
    setBaseline(baseline: ComparisonBaseline): void;
    get baseline(): ComparisonBaseline;
    /**
     * Shared baseline timestamp, or null for no overlap, no visible sources, or
     * independent baselines. Asks about the price pane unless a slot is named.
     */
    baselineTime(paneIndex?: number): number | null;
    /**
     * Re-project onto the primary's current bars. Chart handles data replacement
     * and replay automatically. A structural host without data events or primary
     * history identity can call this after replacing its timestamps.
     */
    realign(): void;
    /**
     * Bring the overlay scales in line with the primary axis, re-aligning first
     * if the shared time axis has moved under us (a live bar, history paged in,
     * a replay step). Runs once per base paint through the per-pane hook.
     *
     * Re-aligning here writes series data mid-frame, which is safe because the
     * hook is a `bottom` primitive: it runs after the pane has autoscaled and
     * before any series is drawn, so the frame that notices the change is also
     * the frame that draws it. The repaint that write asks for lands on the next
     * frame, or re-enters this one on a host that runs frames synchronously,
     * which is what `realign`'s guard is for.
     */
    sync(): void;
    /** Remove every comparison and forget the chart. */
    destroy(): void;
    private _dispose;
    private _needsAlignment;
    /**
     * Keep every comparison on the primary's bars. A live bar appended at the
     * right edge is the change a session brings, and aligning that bar alone is
     * what spares a long history a full alignment and rewrite per bar. Anything
     * else (history paged in or replaced, a replay step) aligns in full.
     */
    private _follow;
    /** One primary bar appended at `time`: its item, as `alignToPrimary` would have made it. Counts 1 for a print there. */
    private _append;
    /**
     * The instrument's prints later than `after`, read from where they can
     * start: past the last of the prints in time order at the front of its array
     * that is not later. A history in time order, the usual kind, then costs an
     * append its new prints rather than a read of every one.
     */
    private _later;
    private _rememberAlignment;
    /**
     * Preserve the first comparison's legacy placement when the scale is free.
     * Additional comparisons need their own baselines, and an occupied volume
     * or left scale must keep its source and units.
     */
    private _scaleIdFor;
    private _openPane;
    private _closePane;
    private _applyMode;
    private _restoreScale;
    private _restoreMode;
    /**
     * Give the overlay the same band of percent the primary axis is showing, so
     * equal moves land on equal pixels and the divergence between two
     * instruments is the thing you see.
     *
     * Each scale has its own price baseline, and rebasing maps price to the
     * ratio `price / baseline`. So the
     * two scales agree exactly when their ranges hold the same ratios, which is
     * one multiplication: the primary's range times `baseline_overlay /
     * baseline_primary`. It holds for `indexed-to-100` and `percentage` alike,
     * since they are one ladder a hundred points apart.
     *
     * A null baseline means this scale is not rebasing (linear, logarithmic, or
     * a pane with nothing visible on it yet). Then there is no shared ladder to
     * join and the overlay keeps its own autoscale, which is what mode 'none'
     * asks for: two instruments each filling the pane, comparable in shape only.
     *
     * The overlay stays under autoscale throughout, even though the range it
     * measures is overwritten here every frame. That measurement is one pass over
     * bars the renderer is about to walk anyway, and paying for it buys the
     * failure mode we want: a chart that stops calling `sync` falls back to an
     * independently scaled overlay instead of freezing on a stale range.
     */
    private _mirror;
    /**
     * Widen the primary's range to hold each shown comparison's relative moves
     * over `bars`, the primary's bars in view. The primary autoscales on its own
     * series alone, and every overlay is that band times its baseline ratio, so
     * a comparison that moved further than the primary was drawn off the pane
     * whichever baseline it was measured from.
     */
    private _fit;
    private _primaryBars;
    private _record;
    private _visible;
    private _visiblePrimary;
    private _commonAnchor;
    private _setSuppressed;
    private _write;
    private _align;
    /**
     * Ask for a full repaint after a mode change. The pane hands a rebasing scale
     * its baseline during the autoscale pass, so a `Light` repaint (all a
     * primitive's `requestUpdate` raises) would paint the new mode before it has
     * anything to quote against. `applyOptions` is the series handle's own route
     * to a Full invalidation, and an empty patch changes no style. Several of
     * them coalesce into one frame, so asking every comparison costs nothing.
     */
    private _repaint;
}
/** Exporting data must not create a controller or subscribe to chart events. */
export declare function existingComparisonHandles(chart: ComparisonChartHost): readonly ComparisonHandle[];
/**
 * The controller for a chart, created on first use. Use it to change the mode
 * for the whole chart, to list what is on it, or to clear it.
 *
 * A chart has one, so a later call returns the same controller, with the `mode`
 * and `baseline` it passes applied through `setMode` and `setBaseline`. An
 * attach helper merges a repeated request this way; a controller that owns
 * state a second owner would fight over (alerts, a replay group) refuses one.
 */
export declare function comparisonController(chart: ComparisonChartHost, options?: ComparisonControllerOptions): ComparisonController;
/**
 * Put an instrument on the chart next to the primary one:
 *
 * ```ts
 * const bn = addComparison(chart, { symbol: 'BANKNIFTY', bars, color: '#f0b90b' });
 * ```
 *
 * The pane switches to percentage while any comparison is on it and goes back
 * to the mode it had when the last one leaves.
 */
export declare function addComparison(chart: ComparisonChartHost, options: ComparisonOptions): ComparisonHandle;
