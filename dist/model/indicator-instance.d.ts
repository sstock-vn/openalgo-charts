/**
 * Indicator runtime (ARCHITECTURE.md §8). Turns an `IndicatorDescriptor` into
 * live chart objects: one series per plot, optional reference levels, an
 * optional fixed pane range, and recomputes them when the source data or the
 * settings change.
 *
 * It adds **no rendering code**. Every plot names a registered chart type, so
 * indicators draw through the same Family-A renderers as any other series.
 */
import type { Bar } from './bar.js';
import { type IndicatorDependencyNode } from './indicator-dependencies.js';
import { type IndicatorEditOptions, type IndicatorPolicy } from './indicator-policy.js';
import type { PriceFormat, PriceScaleId, SeriesApi, SeriesDataState } from './series.js';
import type { PriceLine } from '../primitives/price-line.js';
import type { PaneLegend } from '../primitives/pane-legend.js';
import { SeriesMarkers } from '../primitives/markers.js';
import type { ChartTable } from '../primitives/table.js';
import type { IPrimitive } from '../primitives/primitive.js';
import { IndicatorFill as IndicatorFillPrimitive } from '../primitives/indicator-fill.js';
import { type IndicatorBarSource } from './indicator-bar-source.js';
import { type IndicatorStudySource, type IndicatorStudyOutput, type IndicatorBarsRequest, type IndicatorSnapshotRequest, type RequestedBarsSnapshot, type IndicatorRequestState, type ChartDataContext, type IndicatorDataChange, type IndicatorDataStatus, type IndicatorDescriptor, type IndicatorLineStyle, type IndicatorSettings, type IndicatorValues } from './indicator-registry.js';
/** Internal construction and restore validation, without evaluating caller accessors. */
export declare function parseIndicatorPlotPriceScales(descriptor: IndicatorDescriptor, input: unknown): Record<string, PriceScaleId>;
/** Internal preflight shared by construction and Chart restore before resources change. */
export declare function validateIndicatorScaleAssignment(descriptor: IndicatorDescriptor, priceScaleId: PriceScaleId | undefined, plotPriceScaleIds: Readonly<Record<string, PriceScaleId>> | undefined, paneIndex: number, pricePane?: number): void;
/** The slice of the chart the runtime needs. Keeps this module testable alone. */
export interface IndicatorHost {
    validateIndicatorSettings?(id: string, descriptor: IndicatorDescriptor, settings: Readonly<IndicatorSettings>): void;
    studyOutput?(source: IndicatorStudySource): Readonly<IndicatorStudyOutput> | undefined;
    indicatorOutputChanged?(id: string, refresh: boolean): void;
    indicatorRecompute?(id: string, refresh: boolean, fallback: () => void): void;
    assignIndicatorScale?(id: string, series: readonly {
        api: SeriesApi;
        scaleId: PriceScaleId;
    }[], primitives: readonly {
        primitive: IPrimitive;
        scaleId: PriceScaleId;
    }[], commit: () => void): boolean;
    bindIndicatorPrimitiveScale?(primitive: IPrimitive, scaleId: PriceScaleId): void;
    setIndicatorRange?(id: string, paneIndex: number, scaleId: PriceScaleId, range: {
        min: number;
        max: number;
    } | null, series: readonly SeriesApi[]): void;
    /** Forget a disposed instance, including disposal through its public handle. */
    indicatorRemoved?(instanceId: string, failedOwnedPane?: number): void;
    /** Optional instrument identity and source-range notifications. */
    dataContext?(): Readonly<ChartDataContext> | undefined;
    subscribeDataChanges?(listener: (change: IndicatorDataChange) => void): () => void;
    /** Add the pane-legend row (name + inline up/down/hide/maximize/close). */
    addIndicatorLegend(opts: {
        id: string;
        title: string;
        params: string;
        color?: string;
        row: number;
        paneIndex: number;
        /** The descriptor's `hasSource`, so the row can offer a source button. */
        hasSource?: boolean;
    }): PaneLegend;
    removeIndicatorLegend(legend: PaneLegend): void;
    /** How many legends already sit on this pane, so rows stack. */
    legendRowsOn(paneIndex: number): number;
    /** The instrument's own series, for a descriptor anchoring marks to price. */
    primarySeries?(): SeriesApi | null;
    /**
     * A series for one plot. The study writes it with `setData` for a whole pass
     * and, from 2.5.8, with `update` for the points a live tick moved (older
     * points included), so a host's own series must implement both as documented.
     */
    addIndicatorSeries(type: string, paneIndex: number, style: Record<string, unknown> | undefined, priceScaleId: string | undefined, 
    /** Axis/crosshair formatting for the scale this plot maps to. */
    priceFormat?: PriceFormat): SeriesApi;
    setIndicatorSeriesType?(series: SeriesApi, type: string): boolean;
    /**
     * Add a reference level. One options object rather than seven positional
     * arguments: the list grew a width and a dash style in 1.7.1, and a call site
     * of seven bare values is where the next one gets passed in the wrong slot.
     */
    addIndicatorLevel(level: {
        price: number;
        color: string;
        /**
         * Kept for hosts predating `lineStyle`; always `lineStyle === 'dashed'`.
         *
         * @deprecated Removed in 3.0.0. Read `lineStyle` (since 1.7.1), which
         * also carries `'dotted'`. The instance resolves it before calling the
         * host, so it is never absent.
         */
        dashed: boolean;
        lineWidth: number;
        lineStyle: IndicatorLineStyle;
        label: string;
        id: string;
    }, paneIndex: number): PriceLine;
    removeIndicatorLevel(line: PriceLine): void;
    /** Attach a band drawn behind the plots (an Ichimoku cloud). */
    addIndicatorFill(fill: IndicatorFillPrimitive, paneIndex: number): void;
    removeIndicatorFill(fill: IndicatorFillPrimitive): void;
    /**
     * Detach a signal-marker layer. There is no matching `add`: the layer comes
     * from `series.createMarkers()` on a plot's own series, or on the instrument's
     * for marks sent to the candles, so it already lands in the right pane.
     * Removing a series does not remove its primitives, hence this.
     */
    removeIndicatorMarkers(markers: SeriesMarkers): void;
    /** Attach a corner-pinned summary grid to a pane, and detach it again. */
    addIndicatorTable(paneIndex: number): ChartTable;
    removeIndicatorTable(table: ChartTable): void;
    /**
     * Attach an arbitrary primitive to a pane, and detach it again. Carries both
     * the descriptor's drawing layer and whatever a Tier-2 `attach` lifecycle
     * wants to paint, so those two do not need a host method each.
     *
     * Optional, like `timezone`, so a host predating it still satisfies this
     * interface: an indicator that draws simply draws nothing there.
     */
    addIndicatorPrimitive?(primitive: IPrimitive, paneIndex: number): void;
    removeIndicatorPrimitive?(primitive: IPrimitive): void;
    /**
     * Recompute whatever the host has marked stale, before a caller reads a value.
     *
     * Optional, like `timezone`, so a host predating it still satisfies this
     * interface: one that recomputes eagerly has nothing to flush.
     */
    flushIndicators?(): void;
    /**
     * Restore the host's study stack after settings replace series or attached
     * visuals. Also called from inside a calculation pass when that pass first
     * creates a layer for an output target (see `IndicatorOutputTarget`), so the
     * layer takes its study's place among the targeted layers instead of landing
     * above every later study's. During that call the instances report their
     * targeted layers alone, so nothing else moves. It must only restack:
     * recomputing studies from it would run them in the middle of another
     * study's pass.
     */
    resourcesChanged?(): void;
    /** A study's policy changed: the chart redraws its legend buttons and the inventory. */
    policyChanged?(): void;
    /** Bars of the primary price series: the calculation input. */
    sourceBars(): readonly Bar[];
    /**
     * The host's bars under a transformed primary series and the source bar each
     * of `sourceBars` was completed on (null when they are one to one), or null
     * when the chart draws its bars as given. Optional; without it a study on the
     * underlying bars computes on `sourceBars`, and one on the chart's bars is
     * never told they are transformed (`IndicatorCalcContext.transformed`).
     */
    underlyingBars?(): {
        bars: readonly Bar[];
        sourceIndex: readonly number[] | null;
    } | null;
    /** Optional mutation metadata; absent hosts retain the legacy timestamp heuristic. */
    sourceState?(): SeriesDataState | undefined;
    /** Selected candle after native or linked hover; absent means latest. */
    legendIndex?(): number | undefined;
    /** Index of a fresh pane for an indicator that wants its own. */
    nextPaneIndex(): number;
    /**
     * Current slot of the chart's price pane, where an on-chart study and every
     * `overlay` plot, band, table and price-anchored mark draws. Read at each
     * use, since the price pane can be moved below the studies. Optional so a
     * host predating it still satisfies this interface; absent means slot 0.
     */
    primaryPaneIndex?(): number;
    /**
     * The chart's configured IANA zone. Optional so a host predating the option
     * still satisfies this interface; absent means the shipped default.
     *
     * A descriptor is handed bars and settings and never the chart, so this is
     * how the calendar an anchor resets on (a VWAP session, a seasonality month)
     * reaches the calculation. See `IndicatorInstance._descriptorSettings`.
     */
    timezone?(): string;
    /**
     * The instrument and timeframe on screen, when the host knows them. The
     * host can supply an explicit `dataContext` instead. Without either hook,
     * a descriptor sees `undefined` rather than a guessed identity.
     */
    symbol?(): string | undefined;
    interval?(): string | undefined;
    /** Chart wall clock in UTC seconds. Absent means the system clock. */
    now?(): number;
    /**
     * Publish an indicator's per-bar colours onto the **primary price series**,
     * or withdraw them with `null`. `owner` is the instance id: a host holds one
     * overlay at a time and only lets its current owner withdraw it, so a second
     * publisher taking over does not get cleared by the first one's teardown.
     *
     * Optional, like `timezone`: a host that does not implement it simply gives a
     * `barColors` descriptor nowhere to publish, and the indicator's own plots are
     * unaffected.
     */
    setBarColors?(colors: readonly (string | null)[] | null, owner: string): void;
    /** Emit on the chart's event bus (indicator alerts, and `attach`'s own events). */
    emit?(event: string, payload: unknown): void;
    /**
     * Bars of another instrument or interval, from wherever the host keeps its
     * history. Optional: without it the attach context's `requestBars` rejects,
     * which a study reads as "not available on this chart".
     */
    requestBars?(request: IndicatorBarsRequest): Promise<readonly Bar[]>;
    requestSnapshot?(request: IndicatorSnapshotRequest): Promise<RequestedBarsSnapshot>;
    requestState?(): Readonly<IndicatorRequestState>;
    subscribeRequestChanges?(listener: () => void): () => void;
    /**
     * Tick size of the named pane's price scale, or undefined when none is set.
     * Optional so a host predating it still satisfies this interface.
     *
     * Per pane, and the panes genuinely differ: a pane that does not quote the
     * instrument has no tick to report. The price pane (`primaryPaneIndex`) is
     * the one to ask for the instrument's own step.
     */
    tickSize?(paneIndex: number): number | undefined;
    /**
     * Write a number the way the price axis of that pane writes it.
     *
     * The legend sits inches from the axis and names the same quantity, so the
     * two disagreeing is the reading a user has to reconcile themselves. Deriving
     * the format here from a tick got that wrong twice over: a study pane carries
     * no tick at all, so a percentage read `0.618` beside an axis saying `0.62`,
     * and a price pane's tick alone misses the precision floor and the host's own
     * formatter, so a volume study read seven digits where its axis said `1.20M`.
     *
     * Asking the scale removes the second opinion. Optional so a host driving
     * this module alone still works, falling back to the magnitude ladder.
     */
    formatPrice?(paneIndex: number, value: number, series?: SeriesApi): string | undefined;
    /** Pin a pane's price scale to a fixed range, or release it with `null`. */
    setPaneRange(paneIndex: number, range: {
        min: number;
        max: number;
    } | null): void;
}
/** Public handle returned by `chart.addIndicator(...)`. */
export interface IndicatorApi {
    /** Whole-study scale override, or null for descriptor assignments. */
    priceScaleId(): PriceScaleId | null;
    /**
     * Move local price resources together; null restores descriptor assignments.
     * False, and nothing changes, for a study whose policy is not `configurable`
     * unless `options.force` is set.
     */
    setPriceScale(scaleId: PriceScaleId | null, options?: IndicatorEditOptions): boolean;
    /** Effective scale for a declared plot, or null for an unknown key. */
    plotPriceScaleId(plotKey: string): PriceScaleId | null;
    /** Detached explicit per-plot assignments, before descriptor and study defaults. */
    plotPriceScaleIds(): Readonly<Record<string, PriceScaleId>>;
    /**
     * Atomically patch plot assignments; null clears an override. Invalid patches
     * return false, and so does a study that is not `configurable` unless forced.
     */
    setPlotPriceScales(assignments: Readonly<Record<string, PriceScaleId | null>>, options?: IndicatorEditOptions): boolean;
    /** The restrictions the host set, only the flags that are false. */
    policy(): Readonly<IndicatorPolicy>;
    /**
     * Replace the policy; null lifts every restriction. The host's act, never
     * restricted itself. Throws on a flag that is not a boolean.
     */
    setPolicy(policy: IndicatorPolicy | null): void;
    /** External data state, or null for a study without a managed lifecycle. */
    dataStatus(): Readonly<IndicatorDataStatus> | null;
    /** Observe changes; immediately receives the current managed status, if any. */
    subscribeDataStatus(listener: (status: Readonly<IndicatorDataStatus>) => void): () => void;
    /** Retry external history when the descriptor supplies a retry action. */
    retryData(): void;
    /** Unique instance id (several instances of one indicator can coexist). */
    readonly id: string;
    /** The descriptor id, e.g. `'macd'`. */
    readonly indicatorId: string;
    /** Display name. */
    readonly name: string;
    /** Pane the indicator drew into. */
    readonly paneIndex: number;
    /** Current settings (a copy). */
    settings(): IndicatorSettings;
    /**
     * Merge a settings patch, recompute, and restyle. False, and nothing changes,
     * when the study is removed, or is not `configurable` and `options.force` is not set.
     */
    setSettings(patch: Readonly<IndicatorSettings>, options?: IndicatorEditOptions): boolean;
    /** The series backing one plot key, for direct styling. */
    series(plotKey: string): SeriesApi | undefined;
    /** Latest computed values (a reference: do not mutate). */
    values(): IndicatorValues;
    /** Whether the plots are drawn (the legend's eye toggle). */
    visible(): boolean;
    /** Show or hide every plot without removing the instance. */
    setVisible(on: boolean): void;
    /** This indicator's legend row, or null if it has none. */
    legend(): PaneLegend | null;
    /** Refresh the legend readings for a bar index; omit for the latest bar. */
    updateLegendValues(index?: number): void;
    /** The bars it computes on: the chart's, or on a transformed chart the host's underlying bars. */
    barSource(): IndicatorBarSource;
    /**
     * Compute on the bars the chart draws (`'chart'`, the default) or the bars
     * the host feeds (`'underlying'`), whose values are then read at the bar
     * each drawn element was completed on. The two are the same bars on a chart
     * with no transform. False when unchanged, or for a study that is not
     * `configurable` unless `options.force` is set; any other value throws.
     */
    setBarSource(source: IndicatorBarSource, options?: IndicatorEditOptions): boolean;
    /**
     * Remove every series, level, and legend row this indicator created. False
     * when it is already gone, or is not `removable` and `options.force` is not set.
     */
    remove(options?: IndicatorEditOptions): boolean;
}
export declare class IndicatorInstance implements IndicatorApi {
    readonly id: string;
    readonly indicatorId: string;
    readonly name: string;
    /** Mutable: the chart re-indexes this when panes are moved or removed. */
    paneIndex: number;
    private readonly _host;
    private readonly _d;
    private readonly _ownPane;
    private _settings;
    private _scaleOverride;
    private _plotScaleOverrides;
    private _policy;
    /** Memo for `_descriptorSettings`, keyed on the zone and the settings identity. */
    private _zoned;
    private readonly _series;
    /** The chart type each plot is currently drawn as (settings can override). */
    private readonly _plotTypes;
    /** One band per declared fill, in descriptor order. */
    private readonly _fills;
    private _levels;
    /** Signature of the level list the price lines were built from. */
    private _levelSig;
    private _values;
    /** What each plot series holds, so a tick writes the points that moved. */
    private readonly _writes;
    private _barCount;
    /**
     * First and last bar times behind `_values`. `_barCount` alone cannot tell a
     * live tick from a symbol change or a page of history, and both of those can
     * land on a matching count. See `recompute`.
     */
    private _firstTime;
    private _lastTime;
    private _removed;
    private readonly _store;
    private readonly _attachedPrimitives;
    private _detach;
    private readonly _lifetime;
    private _dataStatus;
    private _dataRetry;
    private readonly _dataListeners;
    private _legend;
    private _markers;
    private _markerSeries;
    /** Marker layers for explicit targets, each with the series it was created on. */
    private readonly _markerLayers;
    private _table;
    private _tables;
    private _draws;
    /** Drawing layers for explicit targets: `null` is the price pane, a string names a plot. */
    private readonly _drawLayers;
    private _background;
    /** Shading layers for explicit targets, keyed as the drawing layers are. */
    private readonly _bgLayers;
    /**
     * Time of the newest bar the alerts have already judged. Bars at or before it
     * are history as far as this instance is concerned, so a full recompute (a
     * settings change, a page of older bars) re-fires nothing.
     */
    private _alertTime;
    private _alertRead;
    private readonly _alertPolicy;
    private _calculationEpoch;
    /** Set once a tail-only change lands, which is what a live feed looks like. */
    private _live;
    private _sourceId;
    private _sourceRevision;
    private _sourceHistoryRevision;
    private _sourceLastTime;
    private _visible;
    /** Set once the constructor's own recompute has passed; see `recompute`. */
    private _constructed;
    /** Whether the status currently published is a recompute failure of ours. */
    private _calcFailed;
    /** A successful cached calculation cannot settle an unfinished provider lifecycle. */
    private _lifecycleStatus;
    private readonly _generation;
    private _outputRevision;
    private _outputHistoryRevision;
    private _outputSource;
    private _studySnapshots;
    private _dependencyUnavailable;
    private _alertNeedsSeed;
    private _outputPending;
    private _publishedBarColors;
    private _barSource;
    /** Rebuilt by a restore, which brings back a study its inputs refuse on this chart as it was saved. */
    private readonly _restored;
    /** The bars a pass on the underlying bars computed on, while its values are read across onto the drawn ones. */
    private _sampled;
    constructor(host: IndicatorHost, descriptor: IndicatorDescriptor, settings?: Readonly<IndicatorSettings>, paneIndex?: number, instanceId?: string, reservedIds?: ReadonlySet<string>, priceScaleId?: PriceScaleId, plotPriceScaleIds?: Readonly<Record<string, PriceScaleId>>, policy?: IndicatorPolicy, barSource?: IndicatorBarSource, restored?: boolean);
    /**
     * Which pane a plot's series belongs on. Normally the indicator's own, but a
     * plot may force itself onto the price pane (`overlay`), so one descriptor can
     * put its study in a pane and its band on the candles.
     */
    private _plotPane;
    /**
     * The slot the chart's price pane holds right now. Asked each time, never
     * kept: the price pane can be moved below the studies, and a resource made
     * after the move has to land where it went.
     */
    private _pricePane;
    private _plotScale;
    private _localScale;
    private _fillScale;
    /**
     * The targeted layer an output belongs to: `undefined` for the study's own
     * layer, `null` for the price pane, or a declared plot key. It throws while
     * the outputs are being split, before any layer of that kind changes.
     */
    private _targetKey;
    /** Every target, in the order its layers stack: the price pane, then each plot. */
    private _targets;
    /**
     * Split outputs by target. A target that `join` accepts stays with the
     * untargeted outputs, in the order returned, and that list keeps its
     * identity when nothing is routed. Groups come out in target order rather
     * than the order a pass returned them in, so a pass creates layers in the
     * order the host stacks them and a later restack leaves the stack as that
     * pass left it.
     */
    private _route;
    /** A price-pane target, or one following a plot that draws on the candles, stays on the price pane. */
    private _overlayTarget;
    /**
     * Pane and scale of a targeted drawing layer. A price-pane shape is in the
     * instrument's units, so it binds no scale and measures on the one scale the
     * price pane quotes prices on, the candles' own (see `_syncDraws`): a fixed
     * id would strand it when the instrument sits on another axis, and would pin
     * that axis in place. It is read from the pane being drawn, never from the
     * candles' series, because the candles can live on another pane.
     */
    private _drawTarget;
    priceScaleId(): PriceScaleId | null;
    plotPriceScaleId(plotKey: string): PriceScaleId | null;
    plotPriceScaleIds(): Readonly<Record<string, PriceScaleId>>;
    canRelocate(paneIndex: number): boolean;
    /** Keep a uniform study assignment synchronized with a whole-axis move. */
    adoptPriceScale(scaleId: PriceScaleId): void;
    private _overlayScaleOverrides;
    policy(): Readonly<IndicatorPolicy>;
    barSource(): IndicatorBarSource;
    setBarSource(source: IndicatorBarSource, options?: IndicatorEditOptions): boolean;
    setPolicy(policy: IndicatorPolicy | null): void;
    /** Whether a call may make a change the policy reserves for the host. */
    private _allows;
    setPriceScale(scaleId: PriceScaleId | null, options?: IndicatorEditOptions): boolean;
    setPlotPriceScales(assignments: Readonly<Record<string, PriceScaleId | null>>, options?: IndicatorEditOptions): boolean;
    private _assignPriceScales;
    /**
     * The numeric/select inputs as a compact string (`14 close`), the way a
     * charting legend abbreviates an indicator's configuration. Colors are
     * excluded: the swatch already carries that. Booleans are excluded for the
     * same reason in reverse: a bare `true true true` names nothing, and what a
     * visibility toggle did is already visible on the chart.
     */
    private _paramSummary;
    /** First settings-driven plot color, for the legend swatch. */
    private _legendColor;
    /** Whether the indicator's plots are drawn. */
    visible(): boolean;
    /** Show or hide every plot without removing the instance (the eye button). */
    setVisible(on: boolean): void;
    /** The chart calls this when panes are reordered or one is removed. */
    shiftPane(delta: number): void;
    /** Owned render resources, with explicit price overlays left on the price pane. */
    renderResources(): {
        series: {
            api: SeriesApi;
            overlay: boolean;
        }[];
        primitives: {
            primitive: IPrimitive;
            overlay: boolean;
        }[];
    };
    /** Move the existing instance without rerunning its external attach lifecycle. */
    relocate(paneIndex: number): void;
    /**
     * Republish candle colors after a change in instance stacking order. After a
     * failed pass the hook is not run again: the values are that pass's, or none
     * at all when `calc` threw, and its colours wait for a pass that succeeds.
     */
    refreshBarColors(): void;
    /** Calculation order must not choose the visual color-overlay winner. */
    republishBarColors(): void;
    /** The legend row, for the host to add pane-level actions to the first one. */
    legend(): PaneLegend | null;
    /**
     * Show one reading per plot on the legend row, each in its plot's own color:
     * a multi-plot source (an MA ribbon, MACD) is unreadable as a single number.
     * `index` is the crosshair's bar; omit it for the latest bar.
     */
    updateLegendValues(index?: number): void;
    /** A band's colour: its settings key if it has one, else the declared value. */
    private _fillColor;
    /** Feed each band the two plots it spans, on the shared logical index. */
    private _syncFills;
    /**
     * Refresh the descriptor's signal markers. The layer is created lazily on the
     * first plot's series, so it shares the indicator's pane and price scale,
     * and is only created once the descriptor actually returns a marker, which
     * keeps the common no-marker indicator free of an extra primitive.
     */
    private _syncMarkers;
    /**
     * Refresh the descriptor's summary grid, created lazily on first use so an
     * indicator without the hook never costs an extra primitive.
     */
    private _syncTable;
    private _syncTables;
    /**
     * Refresh the descriptor's drawings. Rebuilt wholesale on every recompute,
     * the way markers are: a shape is derived geometry, so diffing it against the
     * previous frame would cost more than recreating the list.
     */
    private _syncDraws;
    /**
     * Keep one owned layer per target a pass returned, for shapes and shading
     * alike. A vacated target is released rather than kept empty, so a study
     * that stops routing somewhere leaves nothing behind there. Using the target
     * again creates a layer that the host restacks into study order. `make`
     * declines, with null, a target not worth a layer yet.
     */
    private _syncRouted;
    /**
     * A targeted layer created after the first pass is appended above every later
     * study on its pane. The host puts the targeted layers back in study order,
     * which it would otherwise only do on the next settings change or move. Only
     * those move (see `restacking`): series and every study's own layers are left
     * where they land, exactly as before targets existed.
     */
    private _restack;
    /**
     * Refresh the pane's per-bar shading, created lazily on first use the way the
     * drawing layer is. Hidden rather than detached when the indicator is hidden,
     * because a regime background is the cheapest layer here to keep around.
     *
     * The list form is told apart by its entries, since the plain form holds
     * colours and gaps only. A targeted layer is created lazily too, on the first
     * column with entries, and kept while its target is returned at all.
     */
    private _syncBackground;
    /**
     * Publish the descriptor's price-bar colours, or withdraw them while hidden.
     * The host owns the arbitration between two publishers (see `setBarColors`);
     * all this side does is state what this instance currently wants.
     */
    private _syncBarColors;
    /**
     * Fire the descriptor's alerts for bars that have appeared since the last
     * pass. The watermark is a bar **time**, not a count: a page of history
     * arriving at the left edge changes every index and would otherwise re-fire
     * the whole chart.
     *
     * Only a tail-only change fires, and each bar it appended is judged in turn,
     * as the newest, once per bar the study read: every element one bar under a
     * transform completed reads it. Any other change replaced history, and an
     * indicator dropped onto a loaded chart (or moved to another symbol) must not
     * announce every crossover of the last two years at once; it reseeds silently.
     */
    private _syncAlerts;
    /**
     * The optional fourth argument to `calc`, rebuilt per recompute because
     * `barState` is the whole reason it exists and it moves every tick.
     *
     * A known interval supplies the bar's duration or calendar boundary. Only
     * legacy hosts without an interval use the observed gap: a session break is
     * not the duration of the first candle after it. Count-driven bars cannot be
     * confirmed from a clock reading.
     */
    private _calcContext;
    /** The chart type to draw a plot as: the settings override, else declared. */
    private _plotType;
    private _plotColor;
    /**
     * The series style for a plot: its declared defaults, then the legacy
     * `colorKey`, then the generated appearance settings. Opacity folds into the
     * colour as an alpha, since a canvas stroke has no separate opacity channel.
     */
    private _plotStyle;
    /**
     * Run the descriptor's optional lifecycle (Tier-2 fetch / subscribe). Re-run
     * on every settings change so an indicator whose data depends on a setting
     * can reload; `_store` persists across the cycle, so a descriptor that caches
     * there can no-op when nothing data-affecting actually changed.
     */
    private _attach;
    /**
     * Publish the instance's data status once per change. Shared by the attach
     * context's `setDataStatus` and by the recompute guard, so a study's own
     * lifecycle and a failed calculation report through one channel.
     */
    private _publishStatus;
    dataStatus(): Readonly<IndicatorDataStatus> | null;
    subscribeDataStatus(listener: (status: Readonly<IndicatorDataStatus>) => void): () => void;
    retryData(): void;
    dependencyNode(): IndicatorDependencyNode;
    invalidateStudyOutput(): void;
    private _validatedSettings;
    studyOutput(plotKey: string): Readonly<IndicatorStudyOutput> | undefined;
    private _studyBindings;
    private _requestRecompute;
    private _clearUnavailableOutput;
    settings(): IndicatorSettings;
    /**
     * Settings as a *descriptor* sees them: the chart's zone rides along under
     * the reserved `timezone` key, because a `calc` is handed settings and never
     * the chart.
     *
     * It is deliberately not folded into `_settings`. That object is the user's
     * own values, it is what `settings()` returns and what `getState()` persists,
     * and baking the zone into it would mean a layout saved on a New York chart
     * kept computing on New York after being restored onto an IST one, silently
     * out of step with the axis beside it.
     *
     * The default zone returns `_settings` untouched, so every existing caller
     * allocates nothing and computes exactly what it computed before.
     */
    private _descriptorSettings;
    series(plotKey: string): SeriesApi | undefined;
    values(): IndicatorValues;
    setSettings(patch: Readonly<IndicatorSettings>, options?: IndicatorEditOptions): boolean;
    /**
     * Recompute from the host's source bars. Uses the descriptor's `calcTail`
     * when only the tail moved (a live tick) and it declares one; otherwise a
     * full `calc`.
     */
    recompute(refresh?: boolean): void;
    /**
     * `calc` is what the study computes on and `bars` what it draws on: the same
     * bars unless it computes on the bars under a transform, when `sourceIndex`
     * reads its values across and the tail path, which splices by calculation
     * index, is not taken.
     */
    private _recompute;
    /**
     * The bar the last pass ended on, dated again at `time`: a transformed
     * chart's forming element moved forward by a newer source bar. It is the
     * same bar, so what the alerts and `barState.isNew` said of it holds there;
     * `own` when the calculation runs on these bars, not the ones under them,
     * which are never dated again and keep a study's checkpoints where they were.
     */
    private _redate;
    /**
     * Rebuild the reference levels. Runs after every `calc` so a data-derived
     * level (the previous day's high, a session VWAP band) follows the data, but
     * the great majority of levels are constants, so a signature compare keeps a
     * live tick from detaching and reattaching a price line per level per bar.
     */
    private _applyLevels;
    private _applyRange;
    remove(options?: IndicatorEditOptions): boolean;
}
