/**
 * The chart (ARCHITECTURE.md §3.3): it owns the shared DataLayer and time
 * scale, the panes, the invalidate mask and the render loop, and it is the
 * API a host calls. Most of the work lives in the chart-*.ts collaborators;
 * this file holds the state they share and the methods that carry the
 * documented contracts.
 */
import { InvalidateMask } from './invalidate-mask.js';
import { type Pane } from './pane.js';
import { type ChartWatermarkOptions, type PlotRect, type ChartEventOptions, type AxisChromeOptions, type ExportSvgOptions, type ChartNavigationOptions, type ChartOptions, type AddSeriesOptions, type CrosshairMoveEvent, type PointerInfo, type AddIndicatorOptions, type ChartApplyOptions } from './chart-types.js';
export { compactVolume, PRICE_SCALE_MODES } from './chart-types.js';
export type { ZoomAnchor, DoubleClickAction, DoubleClickOptions, DoubleClickEvent, ChartWatermarkOptions, PlotRect, BrandingChangedEvent, ChartEventOptions, AxisChromeOptions, TimeLabelOptions, ValueTagOptions, WheelKeyOptions, ExportSvgOptions, ChartNavigationOptions, ChartOptions, AddSeriesOptions, CrosshairMoveEvent, PointerModifiers, PointerKind, PointerSample, PointerInfo, ChartEventClick, ChartDragEvent, ChartDragEndEvent, ContextMenuTargetKind, ContextMenuTarget, LayoutSetter, LayoutChangeEvent, ContextMenuEvent, RendererFallbackEvent, AddIndicatorOptions, ChartApplyOptions, } from './chart-types.js';
import { type PriceAxisPlacement, type PriceAxisSide, type PriceAxisSlot } from '../model/price-axis-layout.js';
import { type ChartTheme } from '../theme.js';
import { TimeScale } from '../scale/time-scale.js';
import type { LogicalRange } from '../scale/time-scale.js';
import type { PriceScaleOptions, PriceScaleMode } from '../scale/price-scale.js';
import { type TickMarkType } from '../render/axis.js';
import { type CanvasOptions, type GridOptions } from '../render/grid.js';
import { type RenderBackendKind } from '../render/backend.js';
import { DataLayer, type SessionCalendarSource } from '../model/data-layer.js';
import { type SeriesApi, type PriceScaleId } from '../model/series.js';
import { type SeriesType } from '../model/chart-type-registry.js';
import type { SeriesTransformSpec } from '../model/series-transform.js';
import { type IndicatorBarsProvider, type IndicatorBarsProviderAccess, type IndicatorSettings } from '../model/indicator-registry.js';
import { type IndicatorApi } from '../model/indicator-instance.js';
import { type IndicatorEditOptions } from '../model/indicator-policy.js';
import type { AlertsDocument } from '../alerts/types.js';
import type { ChartDataContext } from '../model/indicator-registry.js';
import type { ChartState, RestoreReport, ChartRestoreOptions } from '../model/chart-state.js';
import type { SeriesStyle } from '../render/series-style.js';
import type { Bar } from '../model/bar.js';
import type { CrosshairMode } from '../input/crosshair.js';
import { ShortcutManager } from '../input/shortcuts.js';
import { TradingController, type TradingColors, type TradingSettings } from './trading-controller.js';
import { type PickKind, type PickOptions, type PickHandle, type PickPoint } from '../input/pick.js';
import type { IPrimitive, PrimitivePlacement } from '../primitives/primitive.js';
import { PriceLine, type PriceLineOptions } from '../primitives/price-line.js';
import { EventMarkers, type ChartEvent, type EventGroup, type EventMarkersOptions } from '../primitives/event-markers.js';
import { type LegendStatusLineOptions } from '../primitives/pane-legend.js';
import type { ChartSettingsState } from '../model/chart-settings.js';
import { type LogoWatermarkOptions } from '../primitives/watermark.js';
import type { TickSchedule } from '../feed/tick-schedule.js';
import { type ChartEventMap } from './chart-events.js';
/**
 * Payload of the `click` event (`chart.on('click', ...)`). Its `pressure` is
 * the pressure at the press, not the release, which always reads 0.
 */
export interface ChartClickEvent extends PointerInfo {
    /** `externalId` of the hit primitive, or null on empty plot. */
    id: string | null;
    /** Price under the press on that pane, or null off the plot and beside a blank axis. */
    price: number | null;
    /** UTC seconds under the press, interpolated between bars and past the right edge. */
    time: number;
    paneIndex: number;
    /** Press position: container media x, pane-local media y. */
    point: {
        x: number;
        y: number;
    };
    /** Set on the release half of a press-drag-release while a host is placing a shape. */
    viaDrag?: boolean;
    /**
     * Shift at the click: the same state as `modifiers.shift`, in the flat form
     * the first click payloads carried.
     *
     * @deprecated Removed in 3.0.0. Read `modifiers.shift` (since 2.0.0), which carries the same state.
     */
    shiftKey: boolean;
    /** @deprecated Removed in 3.0.0. Read `modifiers.ctrl` (since 2.0.0), which carries the same state. */
    ctrlKey: boolean;
    /** @deprecated Removed in 3.0.0. Read `modifiers.meta` (since 2.0.0), which carries the same state. */
    metaKey: boolean;
}
/**
 * What a host needs to render a menu over one price axis: which items are on,
 * and which of them mean anything on this axis. See `Chart.priceAxisState`.
 */
export interface PriceAxisState {
    paneIndex: number;
    scaleId: PriceScaleId;
    /** Current visible side; hidden scales report 'right'. Read priceAxisPlacement for hidden state. */
    side: 'right' | 'left';
    /** Some series on the pane maps to this scale. */
    active: boolean;
    /** Auto-fit: the range tracks the data rather than staying where it was put. */
    autoFit: boolean;
    inverted: boolean;
    mode: PriceScaleMode;
    /** False while the scale still sits on its 0..1 placeholder (nothing measured). */
    scaled: boolean;
    lockRatio: boolean;
    /**
     * Whether `movePriceAxis` would do anything: something to move, and a free side.
     *
     * @deprecated Removed in 3.0.0, with {@link Chart.movePriceAxis}, the only operation it describes. Placement
     * through {@link Chart.setPriceAxisPlacement} (since 2.5.4) needs no such check.
     */
    movable: boolean;
}
export declare class Chart {
    private readonly _container;
    private readonly _doc;
    private readonly _pixelRatio;
    private _theme;
    private readonly _panes;
    /**
     * The primary price pane, held by identity. It is the pane the chart is
     * built with, and it can sit in any slot: `_panes` is the visual order, so
     * "the price pane" is wherever this is, never simply slot 0. See
     * `primaryPaneIndex`.
     */
    private _primaryPane;
    private readonly _loop;
    /** The frame scheduler, kept for the one-shot re-measure after construction. */
    private readonly _raf;
    /** Whether the host supplied `raf`, and so owns every frame, the resize ones included. */
    private readonly _rafInjected;
    private _remeasureHandle;
    private readonly _dataLayer;
    private readonly _timeScale;
    private _timeScaleMutationDepth;
    private readonly _priceAxisWidth;
    private readonly _timeAxisHeight;
    private _pending;
    /** While a frame steps the glides and the studies: what they invalidate is painted by that frame. */
    private _framing;
    private _scaleMutationDepth;
    /** Size and device-pixel-ratio observation; see chart-pixels.ts. */
    private readonly _pixels;
    /** The device pixel ratio the canvases were last sized at. */
    private _layoutRatio;
    private _width;
    private _height;
    private _hasFitContent;
    /** Layout setters running inside another one, or inside a restore: only the outermost announces. */
    private _layoutDepth;
    private _crosshairMode;
    private _crosshairSnapToBar;
    private _priceOnlyAutoScale;
    private _indicatorLegendCollapsed;
    private _shortcuts;
    private _trading;
    private _tickSchedule;
    /** Pointer, wheel and keyboard routing, hover, and the gesture state they keep; see chart-input.ts. */
    private readonly _input;
    private readonly _now;
    private readonly _conflate;
    private readonly _conflationFactor;
    /**
     * One backend per pane; see `ChartOptions.renderer` and `renderBackend`.
     * Replaced by the 2D factory after a session fallback, so a pane added
     * later matches the ones already on screen.
     */
    private _backendFactory;
    /**
     * The kind the first pane got. A factory may decline per pane, so this is
     * what the chart actually paints with rather than what was asked for.
     */
    private _rendererKind;
    /** What the `renderer` option asked for, so a decline can be reported once. */
    private readonly _requestedRenderer;
    private _gridVert;
    private _gridHorz;
    /** The Canvas option block: overrides of the theme, never a copy of it. */
    private readonly _canvas;
    /** Status-line switches pushed onto every pane legend, host-added ones included. */
    private readonly _statusLine;
    /** Legend action-button side in media px; undefined leaves the primitive's default. */
    private _legendIconSize;
    /** Axis-strip chrome switches. Empty is the shipped chart: neither drawn. */
    private readonly _axisChrome;
    /**
     * The corner clock's object form, kept across an off/on toggle. A switch that
     * turns the clock off must not also throw away the `showOffset` a host chose
     * for it: switching it back on would silently be a different clock, and
     * nothing on the switch could put the choice back.
     */
    private _sessionClockForm;
    /** Wall-clock UTC seconds for the two axis readings, injectable for tests. */
    private _wallClock;
    /**
     * Trade-layer colours held here rather than on the controller, so reading or
     * setting them never has to instantiate one. `chart.trading` hands them over
     * when the controller is finally created.
     */
    private readonly _tradingSettings;
    /** Chart-owned event strip (see `setEvents`), plus which types it draws. */
    private _events;
    private _eventMarkers;
    private _eventPane;
    /** Attaching, stacking and re-homing primitives, and the event strip's type switches; see chart-primitives.ts. */
    private readonly _primitives;
    private readonly _navigation;
    private _liveRegion;
    private _lastDragX;
    private _lastDragT;
    private _dragVelocity;
    /** Kinetic pan, the zoom glide and the autoscale easing they start; see chart-motion.ts. */
    private readonly _motion;
    private readonly _animZoom;
    private readonly _zoomAnchor;
    private readonly _doubleClick;
    /** `movablePrimaryPane`: without it the price pane stays pinned at slot 0. */
    private readonly _movablePrimaryPane;
    private readonly _firstDataId;
    /** Handle + record of the primary price series (see `primarySeries`). */
    private _primary;
    private readonly _seriesRecords;
    private readonly _seriesProvenance;
    private readonly _indicators;
    /**
     * Where the price source sits among the studies of its pane: undefined until
     * something places it (the source then stays where it was added, as it
     * always did), null at the back of the series band, or the instance id of
     * the study it paints directly above.
     */
    private _sourceAbove;
    /**
     * Each study legend row's own buttons, before its study's policy withholds
     * any, and the list the chart last gave the row. A row showing any other
     * list was set by the host since, and that list becomes its own.
     */
    private readonly _legendActions;
    /** Saving and restoring the chart state; see chart-state.ts. */
    private readonly _persistence;
    private readonly _indicatorRanges;
    private readonly _ownedScaleRanges;
    private readonly _seriesOwners;
    /** Making series and the data paths behind their handles; see chart-series.ts. */
    private readonly _series;
    private _dataContext;
    private _barsProvider;
    private _barsRequests;
    private _barsProviderRevision;
    private _requestedDataRevision;
    /** Adding, moving and recomputing studies, and the host they talk to; see chart-studies.ts. */
    private readonly _studies;
    private _indicatorsDirty;
    private readonly _indicatorRefreshes;
    private readonly _indicatorReservedIds;
    /** Opaque drawing-tier payload, round-tripped through get/restoreState. */
    private _drawingState;
    private _alertState;
    /** Making, removing, moving, maximizing and folding panes, and their layout; see chart-panes.ts. */
    private readonly _layout;
    /**
     * Panes folded to a header strip. Held by pane identity, like `_pricePanes`,
     * so the fold follows its pane through a move or a removal above it without
     * any index to patch.
     */
    private readonly _collapsed;
    /** Legend rows per pane, so new ones stack below existing ones. */
    private readonly _legends;
    private readonly _studyLegends;
    /** Legend row stacking and offsets, the study count toggle, and legend button presses; see chart-legends.ts. */
    private readonly _legendStack;
    /**
     * Pane holding the primary price series (only this pane gets magnet
     * snapping). By identity, for the reason `_primaryPane` is: a move changes
     * its slot and nothing else about it.
     */
    private _firstPane;
    private _historyLoader;
    private _loadingHistory;
    private _priceFormatter;
    private _priceScaleOptions;
    /**
     * The panes whose numbers are the instrument's price, which is what decides
     * whether a chart-wide `minMove` reaches them (see `_scalePatchFor`).
     *
     * Held by pane identity rather than by index, for the reason spelled out in
     * `_createSeries`: `removePane` splices the array and `movePane` swaps two
     * entries, so a pane's slot number is not the pane. Weak because a removed
     * pane is destroyed and nothing else keeps it alive.
     */
    private readonly _pricePanes;
    /** Which scales a price-scale setting reaches, and one axis' state; see chart-scales.ts. */
    private readonly _scales;
    private _timeFormatter;
    private _timezone;
    private readonly _timeMarks;
    private _leftAxisWidth;
    private _rightAxisWidth;
    private _axisColumnWidth;
    private _emptyPriceAxis;
    private _timeNav;
    private _schedulingTimeNav;
    /** Pane the navigator is currently attached to, so it can follow the bottom. */
    private _timeNavPane;
    private _branding;
    /** Branding options, the background text, the option batch and the exports; see chart-appearance.ts. */
    private readonly _appearance;
    private readonly _readByCollaborators;
    constructor(container: HTMLElement, options?: ChartOptions);
    /** Register a callback fired when the user pans near the left (oldest) edge. */
    setHistoryLoader(loader: () => void): void;
    /** Call after a history-paging load resolves to re-enable the trigger. */
    historyLoadComplete(): void;
    get dataLayer(): DataLayer;
    /**
     * Lay the time axis past the last bar out in these trading hours, or drop
     * them with null, and repaint every pane, so a drawing already placed past
     * the last bar moves to the time it now means.
     *
     * This is the call for a host setting hours on its own: a `SessionCalendar`
     * or an `Instrument` it holds, or any object with `sessionFrom`.
     * `Instrument.applyTo` and `SessionCalendar.applyTo` come here too.
     * `chart.dataLayer.setSessionCalendar` sets the same hours and asks for no
     * frame, for a host about to load bars or move the view anyway, either of
     * which repaints.
     */
    setSessionCalendar(calendar: SessionCalendarSource | null): void;
    /**
     * The primary series' bars as drawn, without allocating a history copy on each live
     * update: a transformed series' elements, which its handle's `getData` does not return.
     */
    primaryBars(): readonly Bar[];
    /** Whether the price axes quote nothing: asked for, and the primary series has no bar. What they hold is an earlier range. */
    private _axesBlank;
    get timeScale(): TimeScale;
    /** Restore a saved logical range (e.g. preserve the user's zoom across a data reload). */
    setVisibleLogicalRange(range: LogicalRange): void;
    /** The current visible logical range. */
    getVisibleLogicalRange(): LogicalRange;
    /** Fit all bars into view (no-arg convenience; bar count from the data). */
    fitContent(): void;
    /** Current navigation preferences, safe to save as JSON. */
    navigationOptions(): Readonly<ChartNavigationOptions>;
    /**
     * A new default count or spacing immediately restores that view without dropping history.
     * `getState` saves these preferences, so the change is announced with `layout:change`;
     * a pan or zoom switch also fires `objects:change`, as it always has.
     */
    setNavigationOptions(patch: Partial<ChartNavigationOptions>): void;
    private _fitDefaultView;
    /** The keyboard shortcut manager (null when shortcuts are disabled). */
    get shortcuts(): ShortcutManager | null;
    /**
     * The data-driven trading layer: push positions/orders/trades and the chart
     * renders pills + markers, emitting `trading:*` events on interaction. Created
     * on first access.
     */
    get trading(): TradingController;
    /**
     * Whether the trade layer exists yet. Reading `chart.trading` creates one,
     * which subscribes to clicks and drags and so makes every `ns-resize` price
     * line draggable, so anything that merely inspects the chart (a settings
     * dialog) asks this first.
     */
    hasTrading(): boolean;
    /**
     * Trade-layer colours, whether or not the controller has been created. Once
     * it exists it is the single answer (a host may set colours on it directly);
     * before that, the held patch is folded onto the defaults. The fold is needed
     * because the two shapes name a colour differently: the patch says
     * `longColor`, the resolved palette says `long`.
     */
    tradingSettings(): TradingColors;
    /**
     * Recolour the trade layer. Safe before it exists: the patch is held and
     * handed over the moment `chart.trading` builds the controller.
     */
    setTradingSettings(patch: TradingSettings): void;
    /**
     * Announce that a setter changed the saved layout, unless it ran inside
     * another one or inside a restore: the outer call is the one announced.
     */
    private _layoutChanged;
    /** Run `fn` with the layout setters it calls counted as part of the caller's change. */
    private _withinLayoutChange;
    /** Add a series and return its data handle. */
    addSeries(type: SeriesType, options?: AddSeriesOptions): SeriesApi;
    /** Live renderer type, or null for a foreign, removed or destroyed series handle. */
    seriesType(series: SeriesApi): SeriesType | null;
    /** Frozen style snapshot, including renderer defaults, or null for an unavailable handle. */
    seriesStyle(series: SeriesApi): Readonly<SeriesStyle> | null;
    /**
     * Assign a host-owned series to a scale on its current pane without replacing it.
     * Both scales retain their configuration. Explicit series formatting applies to
     * the target as it does when adding a series, including a shared target scale.
     * Returns false for invalid IDs, unchanged assignments, unavailable handles or
     * indicator-owned plots, whose pane-bound visuals must move with the whole study.
     */
    setSeriesPriceScale(series: SeriesApi, scaleId: PriceScaleId): boolean;
    /**
     * Change a live series' renderer without replacing its handle, data or attachments.
     * Explicit styles survive; inherited renderer defaults give way to the new type.
     * It never transforms data: a `point-figure` or `kagi` renderer draws the bars
     * it is given, which is how a host that prepares its own elements keeps
     * working, and `setSeriesTransform` is how the chart applies one itself.
     * Returns false for an unchanged type or a foreign, removed or destroyed handle.
     * An unregistered type throws before any state changes.
     */
    setSeriesType(series: SeriesApi, type: SeriesType): boolean;
    /**
     * Have the chart apply a price-driven transform (Heikin Ashi, Renko, range
     * bars, line break, point and figure or Kagi, once `@sstock/charts/transform`
     * is imported) to a series, or draw its bars as given again with null. The
     * series keeps taking the host's own bars through `setData`, `update` and
     * `prependData`, and `getData` hands those back; the chart draws the elements
     * and forms them again on every tick. Studies read the elements unless one is
     * set to the underlying bars (`IndicatorApi.setBarSource`). A new transform
     * type selects its renderer; `setSeriesType` afterwards keeps the transform.
     * Returns false for an unchanged choice or an unavailable handle. An unknown
     * type or an invalid option throws before anything changes.
     */
    setSeriesTransform(series: SeriesApi, spec: SeriesTransformSpec | null): boolean;
    /** The transform a series was given, or null for none and for a handle not live on this chart. */
    seriesTransform(series: SeriesApi): SeriesTransformSpec | null;
    /**
     * The primary price series: the first one added, and the one the magnet
     * crosshair, the OHLC legend, the market-replay controller and a settings
     * dialog's Symbol tab all describe. Null until a price series exists.
     */
    primarySeries(): SeriesApi | null;
    /**
     * Type and live style of the primary series, for a settings dialog: the type
     * decides which controls apply (a candle has borders, a line has a dash), and
     * the style is the object `applyOptions` patches.
     */
    primarySeriesInfo(): {
        type: SeriesType;
        style: Readonly<SeriesStyle>;
    } | null;
    /**
     * Add a horizontal price line (order/SL/TP/alert/level) to a pane. Omitting
     * the pane means the primary price pane, wherever it sits.
     */
    addPriceLine(opts: PriceLineOptions, paneIndex?: number): PriceLine;
    /** Add an earnings/dividend/split event-marker strip to a pane, the primary price pane by default. */
    addEventMarkers(paneIndex?: number, options?: Partial<EventMarkersOptions>): EventMarkers;
    /**
     * Hand the chart the corporate-action / news calendar and let it own the
     * strip. The difference from `addEventMarkers` is who filters: holding the
     * full list here is what lets `setEventOptions` (the settings dialog's Events
     * switches) turn a type off and back on without the host re-supplying data.
     */
    setEvents(events: readonly ChartEvent[], paneIndex?: number): void;
    /** The chart-owned strip, or null before events or strip options are supplied. */
    eventMarkers(): EventMarkers | null;
    /** Configure clustering without replacing event data or group visibility. */
    setEventMarkerOptions(options: Partial<EventMarkersOptions>): void;
    setEventGroups(groups: readonly EventGroup[]): void;
    setEventGroupVisible(id: string, visible: boolean): void;
    /** Turn event types on/off. Unlisted types stay visible. */
    setEventOptions(patch: ChartEventOptions): void;
    eventOptions(): ChartEventOptions;
    /**
     * Add a registered indicator. Built-in descriptors live in the lazy
     * `@sstock/charts/indicators` tier: import it (or register your own with
     * `registerIndicator`) before calling this.
     *
     * `'onchart'` indicators overlay the price pane; `'pane'` indicators get a new
     * pane of their own unless `paneIndex` says otherwise. The returned handle
     * recomputes automatically whenever the source data changes.
     *
     * ```ts
     * import '@sstock/charts/indicators';
     * const macd = chart.addIndicator('macd', { fastPeriod: 8 });
     * macd.setSettings({ fastPeriod: 12 });
     * macd.remove();
     * ```
     *
     * `options.policy` restricts what the user may do with the study (see
     * `IndicatorPolicy`); the host keeps changing it with `{ force: true }`.
     *
     * `options.instanceId` gives the study that id instead of a new one, so a
     * host that brings a removed study back (an undo) brings back its identity:
     * the studies that read its output and the alerts that name it find it
     * again. An id a study on this chart holds now throws, since two studies
     * cannot answer to one id; the id of a removed study is free to take back.
     *
     * `options.barSource` `'underlying'` has a study on a transformed chart
     * compute on the host's bars rather than the elements drawn (see
     * `IndicatorApi.setBarSource`).
     */
    addIndicator(indicatorId: string, settings?: Readonly<IndicatorSettings>, options?: AddIndicatorOptions): IndicatorApi;
    /**
     * Every live indicator instance, in renderer stacking order.
     *
     * Flushes any pending recompute first. Indicator maths is deferred to the
     * frame, so a caller that updates a bar and reads a value back in the same
     * turn would otherwise see the previous tick's numbers.
     */
    indicators(): readonly IndicatorApi[];
    /**
     * Move an existing study to an existing pane or a new pane at panes().length.
     * A study whose policy is not `movable` stays unless `options.force` is set.
     */
    moveIndicator(instanceId: string, paneIndex: number, options?: IndicatorEditOptions): boolean;
    /**
     * Change study stacking order among studies on the same pane. A study whose
     * policy is not `movable` stays unless `options.force` is set.
     */
    reorderIndicator(instanceId: string, direction: -1 | 1, options?: IndicatorEditOptions): boolean;
    /** Whether a call may make a change a study's policy reserves for its host. */
    private _policyAllows;
    /**
     * The series band of a pane, back to front: `'source:primary'` where the
     * price source is on this pane, and `'indicator:<id>'` for each study that
     * lives on it and plots a series here, in the order they paint. The same
     * ids as the object inventory. Host series and a study's plots placed on
     * another pane paint in the band too, in their own slots, but are not
     * entries of it.
     */
    seriesStack(paneIndex?: number): string[];
    /**
     * Move a source or study directly above or below another entry of the same
     * pane's series band (see `seriesStack`). A study keeps its other bands'
     * layers in the new study order, so its fills, levels and markers follow.
     * The drawings placed above an entry travel with it. False, with nothing
     * changed, for an entry of another pane, a move that changes nothing, or a
     * study whose policy is not `movable` unless `options.force` is set.
     */
    moveInSeriesStack(id: string, target: string, where: 'above' | 'below', options?: IndicatorEditOptions): boolean;
    /**
     * Paint an attached primitive inside the series band of its pane, directly
     * above the source or study `above` names (an id from `seriesStack`), or
     * pass null to return it to its own z-order band. While that entry plots
     * no series on the primitive's pane it paints in its own band. A drawing
     * layer is the case this exists for. False for a primitive on no pane.
     */
    setPrimitiveStackAbove(primitive: IPrimitive, above: string | null): boolean;
    /**
     * Remove one indicator instance by its handle id. Returns true if it existed
     * and went; a study whose policy is not `removable` stays unless
     * `options.force` is set.
     */
    removeIndicator(instanceId: string, options?: IndicatorEditOptions): boolean;
    /** Optional instrument identity supplied by the host, never inferred from bars. */
    getDataContext(): Readonly<ChartDataContext> | undefined;
    /** Instrument capability from the host. A missing bar reading does not change it. */
    get hasOpenInterest(): boolean | undefined;
    /** Clear the previous source bars before changing context, then load the new source. */
    setDataContext(context: ChartDataContext | undefined): void;
    /**
     * Register, replace or remove (`null`) the provider indicators reach through
     * `requestBars`. Read at request time, so an indicator added before the
     * provider was set is served once one exists.
     */
    setBarsProvider(provider: IndicatorBarsProvider | IndicatorBarsProviderAccess | null): void;
    private _cancelBarsRequests;
    /** Announce changed requested data without replacing a provider or price bars. */
    invalidateRequestedData(): void;
    /** Whether the configured provider supplies explicit availability snapshots. */
    hasSnapshotProvider(): boolean;
    /** Whether a bars provider is registered, so a host can grey what needs one. */
    hasBarsProvider(): boolean;
    /** Replace chart-owned branding. Manually attached primitives are independent. */
    setBranding(options: boolean | LogoWatermarkOptions): void;
    /** Host branding options, excluded from saved chart state. */
    brandingOptions(): false | LogoWatermarkOptions;
    /** Patch background text preferences. Boolean input changes visibility only. */
    setWatermarkOptions(options: boolean | ChartWatermarkOptions): void;
    /** JSON-safe preferences. Automatic text remains blank in this snapshot. */
    watermarkOptions(): Readonly<ChartWatermarkOptions>;
    /**
     * The `IndicatorHost` a study instance talks to; see chart-studies.ts. Kept
     * here by name because the restore and tests build a host through it.
     */
    private _indicatorHost;
    /**
     * Subscribe to clicks on hit-testable primitives (markers, events, lines),
     * with the primitive's `externalId`. Every subscriber hears every click, the
     * trade layer's among them; the function returned unsubscribes this one.
     *
     * Before 2.6.0 each call replaced the previous callback, so a host that
     * subscribes again on the same chart calls the returned function first.
     */
    subscribeClick(cb: (externalId: string) => void): () => void;
    /**
     * Subscribe to crosshair movement for an OHLC legend / tooltip. The callback
     * fires with the hovered bar of the primary price series on every move, and
     * with all-null fields when the pointer leaves the plot. A linked crosshair
     * also updates the readout, with source 'linked' and no pointer coordinates.
     * Several may subscribe, as with `subscribeClick`; the function returned
     * unsubscribes this one.
     */
    subscribeCrosshairMove(cb: (e: CrosshairMoveEvent) => void): () => void;
    /**
     * Update the readout under a link group's separately drawn crosshair. The
     * physical pointer takes precedence. This never emits a pointer move event,
     * so hosts do not interpret it as drawing input or echo it to another group.
     */
    setLinkedCrosshairIndex(index: number | null): void;
    private _readoutIndex;
    /**
     * Subscribe to drags of draggable primitives (order / SL / TP lines, drawing
     * handles). Fires per move and on release.
     *
     * `time` is the UTC seconds under the cursor, interpolated between bars and
     * extrapolated past the right edge, so a two-axis drag (a trendline endpoint,
     * a projection) has a usable time even where the gapless axis has no bar.
     * Price-only consumers can simply ignore it.
     *
     * Several may subscribe, as with `subscribeClick`; the function returned
     * unsubscribes this pair. While any subscription holds, a price line whose
     * cursor is `ns-resize` drags instead of panning the chart.
     */
    subscribeDrag(onDrag: (externalId: string, price: number, time: number) => void, onDragEnd?: (externalId: string, price: number, time: number) => void): () => void;
    /**
     * Guarantee a pane's price scale has a real range before converting between y and price.
     * Autoscaling normally happens during paint, so every coordinate API (and
     * the price carried by click/drag events) used to answer with the default
     * 0..1 (or ±Infinity) until the first frame had run. Callers cannot be asked
     * to wait for a paint, so scale on demand.
     */
    private _ensureScaled;
    /** Container-relative x (media px) to UTC seconds on the (gapless) time axis. */
    private _xToTime;
    /** UTC seconds to container-relative x (media px). The inverse of `_xToTime`. */
    timeToCoordinate(time: number): number;
    /** Container-relative x (media px) to UTC seconds. */
    coordinateToTime(x: number): number;
    private readonly _bus;
    /** Subscribe to a chart event, typed by its {@link ChartEventMap} name. Returns an unsubscribe function. */
    on<K extends keyof ChartEventMap>(event: K, cb: (payload: ChartEventMap[K]) => void): () => void;
    /** @deprecated Removed in 3.0.0. Use a {@link ChartEventMap} name, or add yours to it by declaration merging (since 2.6.0). */
    on(event: string, cb: (payload: unknown) => void): () => void;
    /** Subscribe to the next occurrence of an event, then unsubscribe. Returns a function that cancels it first. */
    once<K extends keyof ChartEventMap>(event: K, cb: (payload: ChartEventMap[K]) => void): () => void;
    /** @deprecated Removed in 3.0.0. Use a {@link ChartEventMap} name, or add yours to it by declaration merging (since 2.6.0). */
    once(event: string, cb: (payload: unknown) => void): () => void;
    /** Remove one listener, or (when `cb` is omitted) every listener for an event. */
    off<K extends keyof ChartEventMap>(event: K, cb?: (payload: ChartEventMap[K]) => void): void;
    /** @deprecated Removed in 3.0.0. Use a {@link ChartEventMap} name, or add yours to it by declaration merging (since 2.6.0). */
    off(event: string, cb?: (payload: unknown) => void): void;
    /**
     * Put an event on the chart's bus, for every listener of that name.
     *
     * @deprecated Removed in 3.0.0. The bus carries the chart's own events. Announce an
     *   instrument with `setDataContext`, drive a link group with `LinkGroup.setSymbol`,
     *   `setInterval` and `setChartType` (all three since 2.5.10), and keep events of your own on your own emitter.
     */
    emit(event: string, payload: unknown): void;
    /** @internal The engine's own emit, checked against {@link ChartEventMap}. */
    _emit<K extends keyof ChartEventMap>(event: K, payload: ChartEventMap[K]): void;
    /** Keep internal intermediate ranges from repainting or interrupting a gesture. */
    private _mutateTimeScale;
    /** Emit a viewport event ('pan' | 'zoom') carrying the visible time + logical range. */
    private _emitViewport;
    /**
     * Emit a viewport event for a change whose kind is not known up front, and
     * only if the window actually moved.
     *
     * The gesture paths know exactly what happened (a wheel is a zoom, a drag is
     * a pan) and emit directly. The programmatic paths do not: restoring a saved
     * range, fitting content or pressing an arrow key can move the window, resize
     * it, or do nothing at all because the scale was already there or clamped.
     * The span is the discriminator a listener cares about, and the no-move check
     * matters because a linked grid would otherwise re-broadcast on every no-op.
     */
    private _emitViewportIfMoved;
    /**
     * Public: attach any primitive (indicators, profiles, custom overlays) to a
     * pane, the primary price pane when none is named, or to a chart anchor.
     */
    addPrimitive(primitive: IPrimitive, where?: number | PrimitivePlacement): void;
    /**
     * Map a price to a container-relative Y in media (CSS) px, for positioning DOM
     * overlays (order panels, tooltips) over a pane. Returns null if the pane
     * doesn't exist or is collapsed to its header strip, which plots no price.
     * The inverse is `coordinateToPrice`.
     */
    priceToCoordinate(price: number, paneIndex?: number): number | null;
    /**
     * Map a container-relative media-px Y back to a price on a pane (inverse of
     * priceToCoordinate). Null where that is, for the same panes. Both default
     * to the primary price pane wherever it sits. A conversion, not a quote: it
     * answers beside a blank axis too, where drawings still have their place.
     */
    coordinateToPrice(y: number, paneIndex?: number): number | null;
    /**
     * A pane's plot in container px: `left` and `top` from the container's
     * top-left corner, inside the price axis columns and above the time axis,
     * and the size a primitive on that pane paints into. What a host lays an
     * overlay against, and what a drawing pinned to the screen is a fraction of.
     * Null for a pane with no plot on screen: one collapsed to its header
     * strip, one hidden behind a maximized pane, or no pane at that index.
     *
     * The pane is scaled first, the way a price conversion scales it: a caller
     * that places something on the plot reads the pane's prices next, and a
     * pane no frame has painted yet (just made, or just moved) still holds its
     * placeholder range.
     */
    plotRect(paneIndex: number): PlotRect | null;
    /**
     * Grid lines at runtime: visibility of each axis, plus its colour, dash,
     * width and spacing. Omitted fields keep their current value. Repaints every
     * pane.
     */
    setGridOptions(opts: Partial<GridOptions>): void;
    /** Current grid options, visibility first (it is the one field always set). */
    gridOptions(): {
        vertLines: boolean;
        horzLines: boolean;
    } & Partial<GridOptions>;
    /**
     * The Canvas option block (grid, crosshair, scale text/lines, plot margins).
     * Each sub-block merges field by field, so setting one grid colour leaves the
     * rest of the grid alone.
     */
    setCanvasOptions(patch: CanvasOptions): void;
    /** The Canvas option block as it stands (theme fallbacks are not folded in). */
    canvasOptions(): CanvasOptions;
    /**
     * Price-scale options for every pane (mode, inverted, tick size, margins),
     * and the default new panes inherit.
     *
     * `scope` says how far a chart-wide setting reaches:
     *  - `'primary'` (default): each pane's right scale only. A mode change
     *    wants this: rebasing a volume overlay quotes percent change in lots.
     *  - `'axes'`: every scale that draws a ladder, so the left axis moves with
     *    the right. Plot margins want this.
     *  - `'all'`: the hidden overlay scales too. Almost nothing should: an
     *    overlay's margins are its creator's placement, see `Pane.axisScales`.
     *
     * `minMove` is the one field no scope carries onto a pane that does not quote
     * the instrument, whichever scope is asked for: see `_scalePatchFor`. Every
     * other field is a property of the axis and reaches exactly as far as `scope`
     * says.
     */
    setPriceScaleOptions(patch: Partial<PriceScaleOptions>, scope?: 'primary' | 'axes' | 'all'): void;
    /**
     * The chart-wide price-scale defaults: every field `setPriceScaleOptions`,
     * the `priceScale` construction option and the canvas margins have set, and
     * what a pane added later starts from. `priceScaleOptions()` reads the price
     * pane's own scale instead, which a change made to that one axis moves and
     * this does not, so the two together tell a chart-wide change from a
     * one-axis one. `minMove` here reaches only the panes that quote the
     * instrument. A detached copy; empty when nothing was ever set.
     */
    priceScaleDefaults(): Partial<PriceScaleOptions>;
    /** The primary pane's price-scale options (what the Scales tab reads), wherever it sits. */
    priceScaleOptions(): PriceScaleOptions;
    /**
     * Put every pane's price axis back under autoscale, or pin it where it is.
     * `PriceScale.setAutoScale` alone changes nothing on screen until something
     * else asks for a frame; this re-measures and repaints.
     */
    setAutoScale(on: boolean): void;
    /** Whether only the primary series contributes to autoscale on its current scale. */
    priceOnlyAutoScale(): boolean;
    /** Keep manual ranges and ratio locks while choosing which data auto-fit measures. */
    setPriceOnlyAutoScale(on: boolean): void;
    /**
     * State of one price axis, for a host rendering a menu over it: what is
     * currently on, and which items are worth offering. Null for a pane that does
     * not exist.
     *
     * `active` false is a scale no series maps to: the ladder on an empty chart,
     * or the side a menu was raised on before anything was plotted there. That is
     * a row to render disabled with its state visible, not one to leave out.
     */
    priceAxisState(paneIndex?: number, scaleId?: PriceScaleId): PriceAxisState | null;
    /** Detached visible placement. Hidden named scales retain their independent range. */
    priceAxisPlacement(paneIndex: number, scaleId: PriceScaleId): PriceAxisPlacement | null;
    /** Move or reorder a scale without changing its ID, sources, formatter or range. */
    setPriceAxisPlacement(paneIndex: number, scaleId: PriceScaleId, side: PriceAxisSide, order?: number): boolean;
    /** Active price columns in pane CSS coordinates, ordered nearest the plot on each side. */
    priceAxisLayout(paneIndex?: number): readonly PriceAxisSlot[];
    private _priceAxisPane;
    /**
     * Options for one pane's scale (mode, invert, tick size, margins) rather than
     * every pane's. The four modes are one field, so picking one drops the
     * previous by construction: a menu renders them as a single choice.
     */
    setPriceAxisOptions(paneIndex: number, scaleId: PriceScaleId, patch: Partial<PriceScaleOptions>): void;
    /**
     * Auto-fit one axis: its range tracks the data again, or stays where the user
     * left it. Turning it on releases any ratio lock on that axis, for the reason
     * given in `setAutoScale`.
     */
    setPriceAxisAutoFit(paneIndex: number, scaleId: PriceScaleId, on: boolean): void;
    /**
     * Pin one axis' price-per-bar ratio: zooming the time axis then rescales the
     * prices with it, so a trend drawn at 45 degrees stays at 45 degrees. The
     * axis goes manual, because auto-fit would re-fit the data every frame and
     * undo the ratio being held.
     *
     * Returns whether the axis is now in the state asked for. Locking fails on a
     * scale nothing has measured: there is no ratio to hold on an empty pane, or
     * on one whose series plot no values at all.
     */
    setPriceAxisLockRatio(paneIndex: number, scaleId: PriceScaleId, on: boolean): boolean;
    /**
     * Move a pane's price axis to the other strip, taking the series that map to
     * it and everything the axis was set to. Returns false when that side carries
     * nothing, or when the other side is already occupied: one strip draws one
     * axis (see `Pane.moveSeriesScale`), which is what `movable` reports.
     *
     * @deprecated Removed in 3.0.0. Use {@link Chart.setPriceAxisPlacement} (since 2.5.4), which moves a scale's
     * column and keeps its id; this method instead swaps the built-in side scales and reassigns their series and
     * studies.
     */
    movePriceAxis(paneIndex: number, from: 'right' | 'left', to: 'right' | 'left'): boolean;
    /**
     * Per-field status-line switches, applied to every pane legend on the chart:
     * the host's symbol row and the indicator rows alike, which is what makes one
     * switch mean the same thing everywhere. Merges field by field.
     */
    setStatusLineOptions(patch: LegendStatusLineOptions): void;
    statusLineOptions(): LegendStatusLineOptions;
    /** Whether study legend rows are replaced by their applied-instance count. */
    indicatorLegendCollapsed(): boolean;
    /** A display preference only; studies retain visibility, calculation and subscription state. */
    setIndicatorLegendCollapsed(on: boolean): void;
    /**
     * How large a legend's action buttons are drawn, in media px.
     *
     * Chart-wide rather than per legend: the rows stack against the height the
     * buttons need, so two sizes on one pane would stack against two different
     * heights and overlap. The primitive holds it to a range it can actually
     * draw.
     */
    setLegendIconSize(size: number): void;
    legendIconSize(): number | undefined;
    /**
     * Turn the axis-strip chrome on or off, and hand it a clock. Merges field by
     * field, so switching the countdown on leaves the corner clock alone.
     */
    setAxisChromeOptions(patch: AxisChromeOptions): void;
    /** The axis-chrome switches as they stand. */
    axisChromeOptions(): AxisChromeOptions;
    /** Crosshair behaviour ('normal' or 'magnet'). Set it via `applyOptions`. */
    crosshairMode(): CrosshairMode;
    /** Whether the vertical crosshair snaps to an existing primary bar's center. */
    crosshairSnapToBar(): boolean;
    /**
     * Whether the price pane may leave the top of the stack, see
     * `ChartOptions.movablePrimaryPane`. False unless the host opted in, and
     * while it is false the price pane stays at slot 0 for the life of the chart.
     */
    movablePrimaryPane(): boolean;
    /** The active palette. Swap it with `setTheme`. */
    theme(): ChartTheme;
    /**
     * Flatten every pane's base + overlay canvas into one opaque canvas (device
     * px). The chart renders as stacked layered canvases, so the browser's native
     * right-click "Save image" only captures the layer under the pointer (usually
     * the transparent crosshair overlay): use this to export the full chart.
     */
    takeScreenshot(): HTMLCanvasElement;
    /**
     * The chart as a standalone SVG document: every pane's base and overlay
     * paint, in the order the DOM stacks them, run once into a serialising
     * context at pixel ratio 1. Text stays text (selectable, searchable) and
     * lines stay lines, so the file scales without the blur a PNG picks up.
     *
     * Nothing transient is in it: no crosshair, no hover state, no drag. What is
     * in it is exactly what the renderers, primitives and drawing tools draw,
     * because it is the same code drawing. A primitive that paints through a
     * call with no vector form (a bitmap logo, a shadow) is simply thinner in
     * the export; see `SvgContext` for the list.
     *
     * Returns the string only. Saving it is the host's job, the way
     * `downloadScreenshot` is the host-facing half of `takeScreenshot`:
     * `new Blob([svg], { type: 'image/svg+xml' })` and an anchor is all it takes.
     */
    exportSVG(options?: ExportSvgOptions): string;
    /** Chart-anchored primitives, re-homed by `_rehomeAnchored`. */
    private readonly _anchored;
    /** Remove a primitive from whichever pane holds it. */
    removePrimitive(primitive: IPrimitive): void;
    /**
     * A host for the (lazy-loaded) trade layer to attach/detach its primitives
     * on a pane. Without an index it follows the primary price pane, resolved at
     * each attach, so an order line drawn after the price pane moved still lands
     * beside the candles.
     */
    tradeHost(paneIndex?: number): {
        addPrimitive(p: IPrimitive): void;
        removePrimitive(p: IPrimitive): void;
    };
    /**
     * The render backend the chart is painting series with right now: what the
     * first pane was given, which is the `renderer` option unless its factory
     * declined (no WebGL2 on this device) and the 2D backend stood in, and
     * `canvas2d` from the moment a GPU backend degrades ('renderer:fallback').
     */
    get rendererKind(): RenderBackendKind;
    /**
     * The name `rendererKind` shipped under; the same value.
     *
     * @deprecated Removed in 3.0.0. Use {@link Chart.rendererKind} (since 2.0.0), which reports the same backend.
     */
    get renderer(): RenderBackendKind;
    /** A backend for one more pane, with the 2D one standing in for a refusal. */
    private _newBackend;
    /**
     * Leave the GPU backend for good. Every pane is switched in the same call
     * so the chart never paints half its panes on each path, later panes get
     * the 2D factory, and the frame that noticed is repainted on the new
     * backends (the one just painted went through the old backend's own 2D
     * path, so nothing was blank in between).
     */
    private _fallbackToCanvas2d;
    /**
     * Set a custom price formatter for every pane's axis labels, last-price tag,
     * and price-line labels at runtime (e.g. switch to a currency format). Pass
     * null to restore the default tick-size-aware formatting.
     */
    setPriceFormatter(fn: ((price: number) => string) | null): void;
    /**
     * Set a custom time-axis + crosshair label formatter (UTC seconds -> string)
     * at runtime. Pass undefined to go back to the default labels, which follow
     * the chart's `timezone` (IST unless set).
     */
    setTimeFormatter(fn: ((utcSeconds: number, tickMark?: TickMarkType) => string) | undefined): void;
    /** The IANA zone the chart labels time in. */
    timezone(): string;
    /**
     * Change the zone the time axis and crosshair label in, without rebuilding the
     * chart: a terminal switching from an NSE symbol to a US one needs exactly
     * this. Throws on a name the runtime does not recognise, rather than quietly
     * labelling in the old zone, because a chart showing the wrong hours is the
     * kind of wrong nobody notices until it costs money.
     */
    setTimezone(zone: string): void;
    /**
     * Turn pointer gestures into anchor placement instead of panning. A host arms
     * this while a drawing tool is active: a press no longer scrolls the chart, and
     * a press-drag-release is reported as two `click` events (press point, then
     * release point, the latter tagged `viaDrag`) so a two-point shape can be drawn
     * in one gesture. `DrawingController` drives this for you.
     */
    setPlacementMode(active: boolean): void;
    /**
     * Arm the next plot click to answer with a price, a bar time, or both as a
     * `'point'`, handed to `cb`. Returns a cancel function; arming another pick
     * on this chart cancels the pending one. `pick:start` and `pick:end` bracket
     * it so a host can show its own cursor while the pick is live. A target's
     * pane limits where the click counts and its scale is the one a price, a
     * point's included, is read on. See `input/pick` for why this does not touch
     * placement mode.
     */
    beginPick(kind: 'point', cb: (value: PickPoint) => void, options?: PickOptions): PickHandle;
    beginPick(kind: PickKind, cb: (value: number) => void, options?: PickOptions): PickHandle;
    /** Swap the palette at runtime (dark/light toggle) without recreating the chart. */
    setTheme(theme: ChartTheme): void;
    /**
     * Apply a subset of chart options at runtime (theme, grid, formatters,
     * crosshair mode) without recreating the chart.
     */
    applyOptions(opts: ChartApplyOptions): void;
    panes(): readonly Pane[];
    /**
     * Capture the chart's serialisable state: viewport, grid, crosshair mode,
     * pane weights and price scales, indicator instances, and a `drawings` slot
     * the drawing tier fills. JSON-safe.
     *
     * Series **data** is not captured: the app owns that (it knows the symbol,
     * the timeframe, and the feed). Series *descriptors* are, so an app that
     * rebuilds its own series can re-apply their styling and placement.
     */
    getState(): ChartState & ChartSettingsState & {
        timezone: string;
    };
    /**
     * Re-apply a state captured by `getState`. Restores grid, crosshair mode,
     * pane weights and price scales, indicators, and the viewport: everything
     * the chart is the source of truth for.
     *
     * It does **not** recreate series: the chart has no way to know their data.
     * The returned report lists the series descriptors it saw so the caller can
     * rebuild them (`addSeries(s.type, { paneIndex: s.paneIndex, style: s.style })`)
     * and then feed them.
     *
     * Restore the viewport *after* your data lands: logical ranges index bars, so
     * a range applied to an empty chart means nothing. Call `restoreState` again
     * (or `setVisibleLogicalRange`) once the series are populated.
     */
    restoreState(state: unknown, options?: ChartRestoreOptions): RestoreReport;
    /**
     * The opaque `drawings` slot in the chart state. The base engine only
     * round-trips it; the drawing tier reads and writes it.
     */
    drawingState(): unknown;
    setDrawingState(value: unknown): void;
    /**
     * A price rounded to the tick the pane's own axis is written with, or, on
     * the price pane of an instrument with a tick schedule, to the tick of the
     * band the price falls in.
     *
     * A dragged alert's price comes from a pointer, and a pixel maps to a price
     * with a dozen decimals behind it: dropped where the axis reads 1255.90 it
     * was stored as 1255.8706204379562, a price the instrument cannot trade at
     * and a number nothing in the interface could show. The scale already knows
     * the tick, because it is the one the axis is written with, so this is the
     * chart's answer rather than something every host works out again.
     *
     * A scale holds one tick, and with a schedule that is the grid every band
     * lies on: 105.87 is on a 0.01 grid and still no price in a 0.25 band. So
     * the price pane, whose prices are the instrument's, asks the schedule.
     * Another pane is in a study's own units, which no schedule describes.
     *
     * A scale with no declared tick rounds nothing: there is no tick to round to
     * and inventing one would move a price somebody chose.
     */
    snapPrice(paneIndex: number, price: number): number;
    /**
     * The instrument's tick schedule, or null for a constant tick, the default.
     * `Instrument.applyTo` sets it from the instrument's `tickBands`.
     */
    tickSchedule(): TickSchedule | null;
    /**
     * Hand the chart the instrument's price-dependent ticks, for a host that
     * keeps its own instrument metadata rather than calling
     * `Instrument.applyTo`. Price alerts and anything else rounding through
     * {@link snapPrice} on the price pane then land in the band a price falls
     * in, and the trading layer's order and bracket drags take the same
     * schedule, now or when it is built. Null restores the constant tick. It
     * describes the loaded instrument, so it is not part of the saved state.
     */
    setTickSchedule(schedule: TickSchedule | null): void;
    /** Detached JSON state, also available when no alert controller is attached. */
    alertState(): AlertsDocument | undefined;
    /** Runtime snapshot. JSON safety of opaque payloads is checked when state is read. */
    setAlertState(document: AlertsDocument | undefined): void;
    private _reserveAlertStudyIds;
    invalidate(build: (mask: InvalidateMask) => void): void;
    applySize(width: number, height: number): void;
    /** Stays on the chart by name: its callers here and tests read the bottom pane through it. */
    private _bottomPaneIndex;
    /**
     * Set a pane's relative height weight. Panes share the chart height in
     * proportion to their weights, so only the ratio matters.
     */
    setPaneWeight(index: number, weight: number): void;
    paneWeight(index: number): number;
    /**
     * Remove a pane, everything drawn in it, and any indicator that lives there.
     * The primary price pane is never removable, in whatever slot it sits:
     * removing it would leave the chart with no price series to describe and
     * nothing for a series, a price line or an on-chart study to default to. A
     * study pane is removable in any slot, the top one included.
     *
     * Returns false when the index is out of range or names the primary pane,
     * and when it holds a study whose policy is not `removable` unless
     * `options.force` is set.
     */
    removePane(index: number, options?: IndicatorEditOptions): boolean;
    /**
     * Move a pane up or down one slot, swapping it with its neighbour.
     *
     * By default the primary price pane is pinned at the top, as it always was:
     * a move that would take it off slot 0, or put a study pane above it, is
     * refused, so a host that means the price pane when it passes 0 keeps
     * meaning it. With `movablePrimaryPane` on, any pane moves, the price pane
     * included, and any pane can displace it: the price pane is then an identity
     * rather than a slot (see `primaryPaneIndex`), and everything that means
     * "the price pane" follows it. Returns false for an unknown slot, a
     * direction other than -1 or 1, a move off either end, or a pinned price pane.
     */
    movePane(index: number, direction: -1 | 1): boolean;
    /**
     * Where the primary price pane sits in the stack, counted from the top. The
     * primary pane is the one the chart is built with. It holds the price series
     * a host adds without naming a pane and the on-chart studies, and it is what
     * every call that defaults to "the price pane" means: `addSeries`,
     * `addPriceLine`, `addEventMarkers`, `addPrimitive`, `tradeHost`, the
     * coordinate calls, comparisons, and a drawing magnet or price alert. It is
     * 0 until something moves it, and always 0 on a chart without
     * `movablePrimaryPane`; it is never removed and never collapsed.
     */
    primaryPaneIndex(): number;
    /**
     * Move the primary price pane to another slot, for example below its
     * studies. It goes one adjacent move at a time, so each step is an ordinary
     * `movePane` with its own `paneMoved` event: drawings, alerts and anything a
     * host keys by slot follow it the way they follow any other move. Weights,
     * scales, a fold or a maximize stay with the panes that own them. Returns
     * false for a slot that does not exist or the slot it already holds, and
     * always false on a chart built without `movablePrimaryPane`, where the price
     * pane stays at the top: that option is the one switch for every move.
     */
    setPrimaryPaneIndex(index: number): boolean;
    /** The primary pane's slot; 0 once the chart is torn down and there are no panes. */
    private _primaryIndex;
    /**
     * Expand one pane to fill the chart, hiding the others. Calling it again (or
     * on another pane) puts the stack back exactly as it was, since the stored
     * weights were never disturbed.
     */
    maximizePane(index: number): boolean;
    /** The maximized pane index, or null when none is. */
    maximizedPane(): number | null;
    /**
     * Fold a pane to a header strip, or open it again. A collapsed pane keeps
     * everything it holds: its series still take data, its studies still
     * recompute, and its drawings, scales and stored weight are untouched, so
     * opening it brings back exactly the height it had. The strip shows one
     * legend row, the pane's first study row with the control that opens it,
     * ahead of any row the host placed there, and on the bottom pane the time
     * axis; nothing else in it paints or answers the pointer, and no coordinate
     * conversion maps a price onto it.
     *
     * The primary price pane stays open in whatever slot it sits, top, middle or
     * bottom: it carries the price the chart exists to show, and a chart always
     * keeps one open pane for its furniture and the time navigator. Collapse is
     * a property of a pane rather than a slot, so a fold travels with its pane
     * through a move, and a study pane moved above the price pane, to slot 0,
     * folds like any other. Collapsing the maximized pane ends the maximize,
     * since a strip cannot fill the chart; maximizing a collapsed pane shows it
     * whole until the maximize ends. Returns false for the primary pane, an
     * unknown index, a value that is not a boolean, or no change.
     */
    setPaneCollapsed(index: number, collapsed: boolean): boolean;
    /** Whether a pane is collapsed to its header strip. The primary price pane never is. */
    paneCollapsed(index: number): boolean;
    /** Stays on the chart by name: the pointer release and tests route a legend press through it. */
    private _handleLegendAction;
    /** Stays on the chart by name: its callers here and tests read the pane boxes through it. */
    private _paneLayout;
    /**
     * Keyboard hints for the navigator tooltips, read from the live keymap so a
     * rebind shows up in the tooltip instead of a stale hardcoded string. The
     * one-bar steps have no default binding, so they get no hint until bound.
     */
    private _navHints;
    /**
     * Keep the navigator on the lowest open pane: it belongs just above the time
     * axis, and adding, removing or collapsing a pane moves which one that is.
     * Its current pane is found by identity: a pane removed above it shifts the
     * slot it was added at, and removing it from that stale slot missed it and
     * attached it a second time.
     */
    private _syncTimeNavPane;
    /**
     * Push the pointer to the navigator and keep painting while it fades, so the
     * animation runs even when nothing else on the chart is changing.
     */
    private _feedTimeNav;
    /** How one pane paints and hit-tests right now: the bottom one carries the time axis. */
    private _renderContext;
    /**
     * The corner clock's options, or undefined when it is off. Built per frame so
     * a zone change reaches it without the pane holding a stale copy.
     */
    private _sessionClockOptions;
    /** The countdown row's options, or undefined when it is off or there is nothing to count. */
    private _barCountdownOptions;
    private readonly _onPixelRatio;
    private readonly _checkPixelRatio;
    /**
     * Run the pending frame now rather than on the next animation frame, for
     * the callbacks that clear a canvas once this frame's animation callbacks
     * have run: a resize observed before the browser paints, a new pixel ratio.
     * Waiting would show the cleared canvas for a frame.
     *
     * Not with a scheduler the host injected (`raf`): that host owns every frame
     * the chart paints, as with the kinetic glide, so the frame already asked
     * for runs when the host runs it.
     */
    private _paintNow;
    private _onFrame;
    private _paintFrame;
    private readonly _onPointerEnter;
    private readonly _onContextMenu;
    private readonly _onPointerDown;
    private readonly _onPointerMove;
    private readonly _onPointerUp;
    private readonly _onPointerUpNative;
    private readonly _onPointerCancel;
    private readonly _onLostPointerCapture;
    private readonly _onPointerLeave;
    private readonly _onWheel;
    private readonly _onDblClick;
    private readonly _onKeyDown;
    /** Stays on the chart by name: the navigator's buttons and tests run a command through it. */
    private _runShortcut;
    /** Stays on the chart by name, for the frame and for tests; the pointer handlers set it. */
    private get _cursor();
    /** Bring the latest bar back on screen, at the gap the chart opens with and the zoom it has. */
    scrollToLatest(): void;
    /**
     * Restore the preferred visible bar count and re-enable
     * auto-scaling on every price axis (undoing any pan/zoom or manual axis drag).
     * Same as double-clicking the chart.
     */
    resetScale(): void;
    /**
     * Composite the full chart (all panes + overlays) and trigger a PNG download.
     * This is what the screenshot keyboard shortcut runs; call it from a toolbar
     * button for a reliable "save image": the browser's native right-click
     * "Save image as…" captures only the topmost (transparent overlay) canvas.
     */
    downloadScreenshot(filename?: string): void;
    /** Refresh the polite live-region summary screen readers announce. */
    private _updateAccessibleSummary;
    private _maybeLoadHistory;
    /** Stays on the chart by name: the pointer release and tests start a glide through it. */
    private _startKinetic;
    /**
     * True once `destroy()` has run. Anything holding a chart it did not create
     * (a link group, a controller, a host cache) needs to know the object is a
     * corpse before it calls into it: inferring it from a side effect such as an
     * empty pane list works only for as long as nothing else can empty one.
     */
    get isDestroyed(): boolean;
    private _destroyed;
    private _destroying;
    destroy(): void;
}
/** Create a chart inside the given container element. */
export declare function createChart(container: HTMLElement, options?: ChartOptions): Chart;
