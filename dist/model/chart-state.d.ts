/**
 * Serialisable chart state: the keystone the persistence-shaped features hang
 * off (saved layouts, templates, an objects panel, favourites, drawings).
 *
 * The rule that shapes this type: **the chart serialises what the chart owns.**
 * Series *data* is the application's (it knows the symbol, the timeframe, and
 * the feed), so `restoreState` never recreates series. It restores the things
 * the chart is the source of truth for (viewport, grid, panes, price scales,
 * indicators) and reports the series it saw so an app can rebuild them itself
 * and re-apply their styling.
 */
import type { SeriesStyle } from '../render/series-style.js';
import type { PriceScaleId } from './series.js';
import type { IndicatorSettings } from './indicator-registry.js';
import { type PriceScaleMode } from '../scale/price-scale.js';
import type { AlertsDocument } from '../alerts/types.js';
import { type PriceAxisPlacement } from './price-axis-layout.js';
import type { IndicatorPolicy } from './indicator-policy.js';
import type { SeriesTransformSpec } from './series-transform.js';
import type { IndicatorBarSource } from './indicator-bar-source.js';
/**
 * The newest state version this build reads and writes. Bumped when the shape
 * changes incompatibly; `restoreState` ignores unknown versions.
 *
 * Version 2 adds `primaryPane`. `getState` writes it only for a chart whose
 * price pane has moved from the top, and writes every other state as version
 * 1, unchanged, so a reader from before the move still opens it. A reader
 * that predates version 2 refuses a moved layout instead of laying the price
 * pane's scales, studies and drawings onto the study pane in slot 0.
 */
export declare const CHART_STATE_VERSION = 2;
export interface PriceScaleState {
    marginTop: number;
    marginBottom: number;
    minMove: number;
    /** Optional in older snapshots, which used the current scale's precision floor. */
    minPrecision?: number;
    mode: PriceScaleMode;
    inverted: boolean;
    /** False when the user (or an indicator's fixed range) pinned the scale. */
    autoScale: boolean;
    /** The pinned range, present only when `autoScale` is false. */
    range?: {
        min: number;
        max: number;
    };
    /** The declared auto-fit band, independent of a temporary manual range. */
    fixedRange?: {
        min: number;
        max: number;
    } | null;
    /** Study default ownership; manual records a host view override without losing the default. */
    indicatorRange?: {
        instanceId: string;
        manual: boolean;
    };
    /** Geometry paired with the saved range, so reopening at another size preserves its proportion. */
    ratioLock?: {
        barSpacing: number;
        height: number;
    };
    /** Independent axis side and order. Omission restores the scale identity's default placement. */
    placement?: PriceAxisPlacement;
}
export interface PaneState {
    /** Relative height weight among panes. */
    weight: number;
    priceScale: PriceScaleState;
    /** Secondary scales only; the right scale remains in priceScale for older readers. */
    scales?: Partial<Record<PriceScaleId, PriceScaleState>>;
    /**
     * Folded to its header strip. Omission restores the pane open; the primary
     * price pane (see `ChartState.primaryPane`) is always open, whatever it says.
     */
    collapsed?: boolean;
}
/** Validate and detach a pane snapshot before either a chart or workspace accepts it. */
export declare function parsePaneState(input: unknown, allowLegacyPartial?: boolean): PaneState;
/** A series descriptor: enough to rebuild the shell, never the data. */
export interface SeriesState {
    type: string;
    style: SeriesStyle;
    paneIndex: number;
    priceScaleId: PriceScaleId;
    /**
     * The transform the chart applies to the series (`Chart.setSeriesTransform`),
     * written only for a series that has one, so every other series saves what it
     * always did. Like the rest of this descriptor it is the host's to reapply.
     */
    transform?: SeriesTransformSpec;
}
export interface IndicatorState {
    indicatorId: string;
    /** Stable workspace identity. Dependency templates remap it when copied. */
    instanceId?: string;
    /** Settings keys carrying declared study references, for portable template remapping. */
    studyInputs?: readonly string[];
    /** Whole-study scale override. Omission retains the descriptor's plot assignments. */
    priceScaleId?: PriceScaleId;
    /** Explicit plot assignments, including plots drawn on the price pane. */
    plotPriceScaleIds?: Readonly<Record<string, PriceScaleId>>;
    settings: IndicatorSettings;
    paneIndex: number;
    /** Omitted by older layouts, which restore the indicator as visible. */
    visible?: boolean;
    /**
     * The restrictions its host set, written only when a flag is false, so an
     * unrestricted study saves exactly what it always did. Omission restores it
     * unrestricted.
     */
    policy?: IndicatorPolicy;
    /**
     * `'underlying'` for a study computing on the bars under a transformed chart,
     * written only then, so a study on the chart's bars saves what it always did.
     * Omission restores it on the chart's bars.
     */
    barSource?: IndicatorBarSource;
}
export interface ChartState {
    version: number;
    /** Visible logical range at save time. */
    viewport?: {
        from: number;
        to: number;
    } | undefined;
    barSpacing?: number | undefined;
    grid?: {
        vertLines: boolean;
        horzLines: boolean;
    };
    crosshairMode?: 'normal' | 'magnet';
    crosshairSnapToBar?: boolean;
    /** Only the primary series contributes to its scale's auto-fit. Omission preserves the current preference. */
    priceOnlyAutoScale?: boolean;
    /** Collapse only study legend rows. Omission preserves the current preference. */
    indicatorLegendCollapsed?: boolean;
    panes?: PaneState[] | undefined;
    /**
     * Slot in `panes` of the primary price pane, present only when it is not the
     * first (version 2). Every `paneIndex` in the state, of a pane, a series, a
     * study or a drawing, is a visual slot counted from the top, so this says
     * which of them is the price pane. Omitted with `panes` present means slot
     * 0, the only place a price pane could be before it could move. Needs
     * `panes`, and must name one of them.
     */
    primaryPane?: number;
    /** Informational: `restoreState` does not recreate these (it has no data). */
    series?: SeriesState[];
    indicators?: IndicatorState[];
    /**
     * Instance id of the study the price source paints directly above, present
     * only when the source was moved over a study on its pane. Omission, as in
     * every layout from before the source could move, paints the source behind
     * the studies. Read with `indicators`: a restore without them leaves it be.
     */
    sourceAbove?: string;
    /**
     * Opaque slot the drawing tier fills. The base engine round-trips it
     * untouched, so an app that persists state keeps drawings for free once the
     * tier is loaded.
     */
    drawings?: unknown;
    alerts?: AlertsDocument | undefined;
}
/** Runtime choices for restoring configuration without serializing callbacks. */
export interface ChartRestoreOptions {
    /**
     * Keep the current formatter callback or default formatter on selected live
     * scales while recreating study series. Numeric saved scale settings still
     * apply. Selectors must name existing panes/scales; no callbacks are serialized.
     */
    preserveScaleFormats?: readonly {
        paneIndex: number;
        scaleId: PriceScaleId;
    }[];
}
/** What `restoreState` actually applied, so a caller can finish the job. */
export interface RestoreReport {
    /** True when the payload was a recognised, applicable state object. */
    applied: boolean;
    /** Series descriptors found in the state: the app rebuilds these itself. */
    series: SeriesState[];
    /** Indicator instances recreated. */
    indicators: number;
    /** Set when the payload was rejected. */
    reason?: string;
}
