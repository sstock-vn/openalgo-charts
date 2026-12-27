import type { Chart } from './chart.js';
import type { AddIndicatorOptions } from './chart-types.js';
import type { PreservedScaleFormats } from './chart-state.js';
import { type IndicatorSettings } from '../model/indicator-registry.js';
import { type IndicatorApi, type IndicatorHost } from '../model/indicator-instance.js';
import { type IndicatorEditOptions } from '../model/indicator-policy.js';
/**
 * The slice of the chart the study host reads, writes and drives. The chart
 * itself is the host: each member carries the name and the type of the chart's
 * own, so the moved code reads as it did in chart.ts, and a member the chart
 * renames or retypes fails to compile here. The two writable fields are the
 * chart's own, assigned here.
 */
export interface StudiesHost {
    readonly _panes: Chart['_panes'];
    readonly _primaryPane: Chart['_primaryPane'];
    readonly _indicators: Chart['_indicators'];
    readonly _indicatorRanges: Chart['_indicatorRanges'];
    readonly _ownedScaleRanges: Chart['_ownedScaleRanges'];
    readonly _indicatorRefreshes: Chart['_indicatorRefreshes'];
    readonly _indicatorReservedIds: Chart['_indicatorReservedIds'];
    readonly _seriesRecords: Chart['_seriesRecords'];
    readonly _seriesOwners: Chart['_seriesOwners'];
    readonly _seriesProvenance: Chart['_seriesProvenance'];
    readonly _firstDataId: Chart['_firstDataId'];
    readonly _dataLayer: Chart['_dataLayer'];
    readonly _loop: Chart['_loop'];
    readonly _legends: Chart['_legends'];
    readonly _legendActions: Chart['_legendActions'];
    readonly _studyLegends: Chart['_studyLegends'];
    readonly _timezone: Chart['_timezone'];
    readonly _dataContext: Chart['_dataContext'];
    readonly _barsProvider: Chart['_barsProvider'];
    readonly _barsRequests: Chart['_barsRequests'];
    readonly _barsProviderRevision: Chart['_barsProviderRevision'];
    readonly _requestedDataRevision: Chart['_requestedDataRevision'];
    readonly _destroyed: Chart['_destroyed'];
    readonly isDestroyed: Chart['isDestroyed'];
    _indicatorsDirty: Chart['_indicatorsDirty'];
    _scaleMutationDepth: Chart['_scaleMutationDepth'];
    /** The chart's other collaborators, whose methods this code calls directly. */
    readonly _series: Chart['_series'];
    readonly _primitives: Chart['_primitives'];
    readonly _layout: Chart['_layout'];
    readonly _legendStack: Chart['_legendStack'];
    _wallClock: Chart['_wallClock'];
    _primaryIndex: Chart['_primaryIndex'];
    _readoutIndex: Chart['_readoutIndex'];
    _policyAllows: Chart['_policyAllows'];
    seriesType: Chart['seriesType'];
    primarySeries: Chart['primarySeries'];
    hasSnapshotProvider: Chart['hasSnapshotProvider'];
    addPriceLine: Chart['addPriceLine'];
    removePrimitive: Chart['removePrimitive'];
    removePane: Chart['removePane'];
    invalidate: Chart['invalidate'];
    on: Chart['on'];
    _emit: Chart['_emit'];
    _bus: Chart['_bus'];
}
export declare class ChartStudies {
    private readonly _host;
    /** The chart itself, the key the replay window is registered under. */
    private readonly _chart;
    /** Guards indicator recompute against re-entry via its own `series.setData`. */
    private _recomputing;
    private _indicatorWork;
    private _indicatorProcessed;
    /** Instance id of the indicator whose colours are on the price bars, if any. */
    private _barColorOwner;
    private _barColors;
    constructor(chart: object, host: StudiesHost);
    /** The work of `Chart.addIndicator`, which carries the documented contract. */
    addIndicator(indicatorId: string, settings: Readonly<IndicatorSettings>, options: AddIndicatorOptions): IndicatorApi;
    /**
     * Give a repeated indicator its own colours. Three EMAs all in the
     * descriptor's default blue are indistinguishable on the chart *and* in the
     * legend, so the second and later instances rotate through a palette.
     *
     * Only fills colour keys the caller left unset, so an explicit colour always
     * wins, and the first instance is never touched: it keeps the colours the
     * descriptor chose.
     */
    private _distinctColors;
    /** The work of `Chart.indicators`, which carries the documented contract. */
    indicators(): readonly IndicatorApi[];
    /** The work of `Chart.moveIndicator`, which carries the documented contract. */
    moveIndicator(instanceId: string, paneIndex: number, options: IndicatorEditOptions): boolean;
    /** The work of `Chart.reorderIndicator`, which carries the documented contract. */
    reorderIndicator(instanceId: string, direction: -1 | 1, options: IndicatorEditOptions): boolean;
    _reorderIndicatorResources(): void;
    /** The work of `Chart.removeIndicator`, which carries the documented contract. */
    removeIndicator(instanceId: string, options: IndicatorEditOptions): boolean;
    private _forgetIndicator;
    private _requestState;
    _indicatorHost(preservedFormats?: PreservedScaleFormats): IndicatorHost;
    private _assignIndicatorScale;
    _reconcileIndicatorRanges(): void;
    /**
     * Take (or withdraw) the price bars' colour overlay on behalf of one
     * indicator instance.
     *
     * Only one overlay can be on the candles, so this is last writer wins. That is
     * deterministic rather than arbitrary: publishers run inside
     * `_flushIndicators`, in `addIndicator` order, so the same instance wins
     * every frame. Withdrawal is gated on ownership, or the first publisher's
     * teardown would wipe the second one's colours. If the *winner* is removed
     * while another publisher is still live, the bars go back to their own colours
     * until that publisher's next recompute.
     */
    private _setBarColors;
    /**
     * Republish the primary series with the overlay applied.
     *
     * The bars in the data layer are the **caller's own objects** (`setData` keeps
     * the references), so painting a colour onto them in place would reach back
     * into the host's array and outlive the indicator. Cloning the ones that
     * change is what keeps that from happening; unchanged bars are passed through,
     * and a pass where nothing changed writes nothing at all, which is the common
     * case on a live tick.
     */
    private _applyBarColors;
    /**
     * Mark every indicator stale after a source-data change, to be recomputed
     * once before the next paint.
     *
     * Recomputing straight from the data update instead costs a full pass over
     * every bar, for every indicator, for every tick. A busy symbol delivers ticks
     * in bursts far faster than the display refreshes, so most of those passes are
     * thrown away unseen: 50 ticks between two frames cost 50 recomputes per
     * indicator and blocked the main thread for over half a second on a ten
     * indicator chart. Deferring to the frame makes that one recompute, because
     * only the last one could ever have been shown.
     *
     * `flushIndicators` therefore has to run before anything that can observe a
     * value, which is the frame and the public `indicators()` accessor.
     */
    _invalidateIndicators(): void;
    /**
     * Recompute every stale indicator. Reentrant-guarded: an indicator writes its
     * plots with `series.setData`, or on a live tick with `series.update`, and
     * either re-enters the same data-mutation path that marked us dirty.
     */
    _flushIndicators(): void;
    /**
     * Repaint what recomputing these studies changed: every pane holding one of
     * their plots or primitives, which is each study's own pane and any pane
     * its output targets, at `Full` so each re-measures its scale. Nothing else
     * has changed, unless the pass moved the shared index or the time scale,
     * which every pane follows. `before` is `ChartSeries._sharedAxis` from
     * before the pass.
     *
     * Asked for here as well as by each plot's write, because not everything a
     * pass changes is a series: a level line or an attached primitive on a
     * pane with no plot of the study still widens that pane's range.
     */
    private _invalidateStudies;
    private _queueIndicatorDependents;
}
