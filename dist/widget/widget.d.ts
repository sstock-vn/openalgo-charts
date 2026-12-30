/**
 * The widget shell: a chart with its chrome, built in one call.
 *
 * `createWidget(container, options)` puts a `.oac-widget` root into the
 * container with a top bar, a stage (the tool rail beside the chart) and a
 * status line, creates the chart and the drawing controller inside it, wires
 * the keymap, the overlay stack and the toasts, and hands every mounted piece
 * one `WidgetContext`. A host that wants the chart alone still has the engine;
 * this is for the host that wants the terminal.
 *
 * Three decisions worth recording:
 *
 * - **The shell owns the theme, the symbol and the interval; the chart owns
 *   everything else.** The engine has no instrument concept, so symbol and
 *   interval live here, drive the feed from here, and are published on the bus
 *   as `symbol` and `interval` for a host (or a link group) to follow.
 * - **Persisted state is validated field by field and applied to the dataset
 *   it was captured on.** A viewport is a range of bar indices and means
 *   nothing on different bars, so a saved layout landing on another symbol
 *   keeps its indicators and panes and drops its view. Its drawings belong
 *   to the symbol it was saved on (`drawingScope`): each instrument keeps its
 *   own, and a layout from before that attaches its drawings to its symbol.
 * - **Every chord goes through one keymap in the capture phase.** The rail,
 *   the editing keys and the tool chords register there with a scope, so a
 *   dialog being open or the focus being in the rail is decided once, not in
 *   every listener.
 */
import { AlertController, ChartObjects, DataLoadingController, type Chart, type ChartOptions, type ChartTheme, type DataFeed, type SeriesApi, type DataVariant, type RestoreReport, type ContextMenuEvent, type DataLoadingOptions, type TradingCapabilityRequest, type TradingCapabilitySource } from '../index.js';
import { DrawingController, type DrawingDocumentStore, type InstrumentDrawings } from '../draw/index.js';
import { type AsyncStorageLike, type StorageLike, type WidgetBusEvents, type WidgetContext } from './context.js';
import { type WidgetDialogOptions } from './dialog-dismiss.js';
import { type WidgetEditingOptions } from './widget-editing.js';
import { type TimeframePreferences } from './timeframe-preferences.js';
import { ChartHistory } from './history.js';
import { type WidgetKeyOptions } from './keymap.js';
import { type RailOptions, type RailPrefs } from './rail.js';
import { type MenuRow, type SymbolSearch } from './topbar.js';
import { type WidgetThemeName } from './tokens.js';
import { type WidgetDataStatusOptions } from './data-status.js';
import { type MenuEntry, type OrderRequest } from './dialogs/index.js';
import { type WidgetObjectsOptions } from './objects-panel.js';
import { type MobileMode } from './mobile.js';
import type { DrawingToolbarConfig } from './drawing-toolbar-config.js';
import { type DrawingTemplates } from './drawing-templates.js';
import type { DrawingTemplateStore } from '../workspace/index.js';
import { type WidgetTranslator } from './localization.js';
import { type EventDetailsPopupOptions } from './event-details.js';
import { type PanelDockState } from './panel-dock.js';
import { type DateNavigationResult, type DateNavigationTarget } from './date-navigator.js';
import { type WatchlistPanelOptions } from './watchlist-panel.js';
import { type NewsPanelOptions } from './news-panel.js';
import type { AccountStateSource } from '../trade/index.js';
import { type WidgetStartOptions } from './widget-persist.js';
import { type WidgetBottombarOptions } from './bottombar-shell.js';
import type { WorkspaceStore } from '../workspace/index.js';
import type { LayoutsController } from './layouts.js';
/** The intervals offered when the host names none: the registry's codes are appended. */
export declare const DEFAULT_INTERVALS: readonly string[];
/** Bars asked of the feed per load when the host names no lookback. */
export declare const DEFAULT_LOOKBACK_BARS = 500;
/** Debounce on writing the persisted layout, because drags fire per frame. */
export declare const SAVE_DEBOUNCE_MS = 250;
/** The storage entry the layout lives under. */
export declare const STATE_KEY = "state";
/**
 * Where each instrument's drawings live beside the layout: this prefix, then
 * the instrument's key (`instrumentDrawingsKey`), as in `drawings:NSE:INFY`.
 */
export declare const DRAWINGS_KEY_PREFIX = "drawings:";
export declare const WIDGET_STATE_VERSION = 1;
/**
 * The options of a chart under a grid's own
 * bottom bar, which carries Go to and the market status for every chart. Such
 * a chart shows neither in its own bars, and opens its go-to panel in the
 * context this gives, over the whole grid. Internal: the tier does not export it.
 */
export declare const GRID_BAR_CHARTS: WeakMap<WidgetOptions, (ctx: WidgetContext) => WidgetContext>;
/** Named lists and their quotes for the docked watchlist. A chosen row charts that instrument. */
export type WidgetWatchlistOptions = Omit<WatchlistPanelOptions, 'onSelect' | 'normalize'>;
/** The news source for the docked reader, which follows the chart's instrument. */
export type WidgetNewsOptions = NewsPanelOptions;
export interface WidgetOptions extends Omit<ChartOptions, 'theme'>, WidgetBottombarOptions, WidgetDialogOptions, WidgetKeyOptions, WidgetStartOptions, WidgetEditingOptions, WidgetObjectsOptions, WidgetDataStatusOptions {
    /** Docked Data and Objects panels. False retains the original Objects dialog. Default true. */
    panels?: boolean;
    /**
     * The `?` panel lets the user change the widget's and the chart's chords,
     * kept in `storage` when `persist` is on. False lists them only and applies
     * no saved chords. Default true.
     */
    shortcutsEditor?: boolean;
    /**
     * A docked watchlist: named lists from a store (a `WatchlistRepository` from
     * `@sstock/charts/workspace`), with prices only from `quotes`. Needs `panels`.
     */
    watchlist?: WidgetWatchlistOptions;
    /** A docked reader for the chart instrument's news. Needs `panels`. */
    news?: WidgetNewsOptions;
    /** Event marker clicks open details. Set false to provide a host-owned view. */
    eventDetails?: false | EventDetailsPopupOptions;
    /** Where bars come from. Without one the chart shows what the host sets on `widget.series` itself. */
    feed?: DataFeed | undefined;
    /** Shared history, paging and recovery options. `now` here uses UTC seconds. */
    loading?: DataLoadingOptions;
    symbol?: string | undefined;
    /** Exchange passed to the feed with the symbol. Default `''`. */
    exchange?: string | undefined;
    /** Interval code the registry knows (a built-in token or one passed to `registerInterval`). Default `1d`. */
    interval?: string | undefined;
    /**
     * Which of the feed's series to show: a session, an adjustment, a currency
     * or a unit. Default: the feed's own default series. The feed must declare
     * it through `dataVariants`, or the chart reports it unsupported.
     */
    variant?: DataVariant | undefined;
    /** Offered intervals, each a known code. Default: `DEFAULT_INTERVALS` plus every registered code. Favorites and the current interval appear as pills. */
    intervals?: readonly string[];
    /** Share favorites and custom choices across host-owned chart panes. */
    timeframePreferences?: TimeframePreferences;
    /** Host capability validation, including derivable intervals. */
    canSelectInterval?: (code: string) => boolean;
    /**
     * Primary chart type. Default `candlestick`. A registered renderer, or a
     * transform the chart applies (`registeredSeriesTransforms`, once the
     * transform tier is imported).
     */
    chartType?: string | undefined;
    /** `dark` (default), `light`, or a full `ChartTheme`; the chrome derives its palette from it. */
    theme?: WidgetThemeName | ChartTheme;
    /** The drawing rail. `false` hides it; an object restricts its tools or seeds its pins. Default on. */
    rail?: boolean | RailOptions;
    topbar?: boolean;
    /**
     * A full screen button at the end of the top bar. Off by default, since
     * only the element that enters full screen stays on the display: `true`
     * takes the widget (a chart grid whole when the widget is one of its
     * cells), and an element takes that element, for a host whose own order
     * ticket or dialogs are drawn outside the widget and must come along.
     * Left out wherever the page may not enter full screen.
     */
    fullscreen?: boolean | HTMLElement;
    statusline?: boolean;
    /** Narrow controls. Auto activates when the container is at most 640 CSS px wide, or, with a coarse primary pointer, at most 960 px wide and under 600 px tall (a phone on its side); a tablet or a touch laptop keeps the desktop chrome. Default auto. */
    mobile?: MobileMode;
    /**
     * Keep the layout, the rail preferences, the symbol, the interval and the
     * theme between visits. `true` uses one shared namespace; a string names one,
     * so two widgets on a page keep separate layouts. Default off.
     */
    persist?: boolean | string;
    /**
     * The store behind `persist`. Default: IndexedDB where the page has it
     * (since 2.5.10), else the page's `localStorage`. Over an asynchronous
     * store (one with `entries`, such as `createIndexedDbWidgetStorage`) the
     * saved layout lands when `ready` settles; a synchronous one, such as
     * `localStorage` passed here, applies it before `createWidget` returns.
     */
    storage?: StorageLike | AsyncStorageLike | null;
    /**
     * Whose drawings the chart shows. `'instrument'` (default): each symbol and
     * exchange keeps its own, saved when the chart moves to another instrument
     * and brought back when it returns, which is what a trader drawing levels
     * expects. `'chart'`: one drawing set that stays on screen whatever
     * instrument is loaded, as earlier releases did, for a host that wants
     * drawings to follow the chart.
     */
    drawingScope?: 'instrument' | 'chart';
    /**
     * Where the drawings of each instrument are kept in `'instrument'` scope.
     * Default: beside the layout in `storage` when `persist` is on
     * (`DRAWINGS_KEY_PREFIX`), else in memory for the life of the widget.
     */
    drawingStore?: DrawingDocumentStore;
    /** Saved drawing looks, a tool's default and named templates: a `DrawingTemplateRepository` from `@sstock/charts/workspace`. */
    drawingTemplates?: DrawingTemplateStore;
    /**
     * Saved layouts and indicator templates: a `WorkspaceRepository` from
     * `@sstock/charts/workspace`, or a host's own `WorkspaceStore`. It adds the
     * Layouts menu (top bar, and the More sheet on a phone) and templates in the
     * indicator picker, and reopens the layout that was active when the page
     * last closed. Taken as a type only: the workspace tier loads with the store.
     */
    workspaces?: WorkspaceStore;
    /** What the Layouts menu drives: default a controller over this widget; false for no menu. A chart grid decides what its charts get (`ChartGridOptions.layouts`). */
    layouts?: LayoutsController | false;
    /** The floating toolbar over the selected drawings on a desktop layout, or (since 2.7.5) its layout. Default: shown with the rail. */
    drawingToolbar?: boolean | DrawingToolbarConfig;
    /**
     * More rows at the end of the capture menu, read each time it opens; a
     * string starts a group. The chart grid adds its whole-grid capture here.
     */
    captureRows?: () => ReadonlyArray<MenuRow | string>;
    /** BCP 47 tag for the numbers on the status line. Default: the runtime's. */
    locale?: string;
    /** Host translations for widget chrome and dialogs, with English fallback. */
    translate?: WidgetTranslator;
    /** Show the Indicators button. Default true. */
    indicators?: boolean;
    /** Symbol lookup for the top bar's box, called as the user types. Default: the feed's `searchSymbols`, when it has one. */
    symbolSearch?: SymbolSearch;
    /** How many bars a load asks the feed for. Default `DEFAULT_LOOKBACK_BARS`. */
    lookbackBars?: number;
    /**
     * The widget's wall clock, in epoch milliseconds: the history load window,
     * the loading controller's clock (unless `loading.now` gives it one, in UTC
     * seconds), the status line and the bottom bar's clock and ranges. Default
     * `Date.now`. It shadows `ChartOptions.now`, the chart's animation clock
     * (monotonic, `performance.now` by default), which the widget does not pass
     * to its chart: its kinetic animation runs on the real clock.
     */
    now?: () => number;
    /** Order entry from the right-click menu. Without it the menu draws no trade rows. */
    onOrder?: (order: OrderRequest) => void;
    /** Supported host order routes, optionally resolved again for each request. */
    tradingCapabilities?: TradingCapabilitySource;
    /** The requested execution mode when the host capabilities constrain it. */
    tradingMode?: TradingCapabilityRequest['mode'];
    /** Locks order entry during host replay selection or workspace transitions. */
    tradingLocked?: () => boolean;
    /**
     * Rows the host appends to the right-click menu, built for each event: the
     * event names the pane, the price and the object under the pointer. A hook
     * that throws adds no rows and leaves the menu's own rows in place.
     */
    contextMenuItems?: (event: ContextMenuEvent) => MenuEntry[];
    /**
     * Account state for the status line, usually a trade-tier `AccountManager`.
     * Omitted shows no account; a source whose provider declares no accounts is
     * shown disabled with the reason. It only reads and switches accounts.
     */
    account?: AccountStateSource;
    /** Host CSP nonce for the widget and dialog stylesheet, assigned before insertion. */
    styleNonce?: string;
    /**
     * Which widget answers the keyboard when a host shows several. True sends
     * chords here as if the chart had focus, false silences this widget and its
     * chart's shortcuts, and undefined leaves the pointer and the focus to
     * decide, as they do for a lone widget. The chart grid supplies it per cell.
     */
    keyboardRoute?: () => boolean | undefined;
}
export type WidgetChartState = ReturnType<Chart['getState']>;
/** What `getState` returns and `restoreState` takes. JSON-safe. */
export interface WidgetState {
    version: typeof WIDGET_STATE_VERSION;
    symbol: string;
    exchange: string;
    interval: string;
    chartType: string;
    theme: WidgetThemeName;
    /** The data variant, absent for the feed's default. Optional in older records. */
    variant?: DataVariant;
    chart: WidgetChartState;
    rail: RailPrefs | null;
    /** Optional in older records. Width is bounded when restored. */
    panels?: PanelDockState | undefined;
    /**
     * The library version that wrote the state (since 2.6.3). Absent in older
     * records, which wrote every navigation option whether chosen or not.
     */
    savedBy?: string;
}
export interface WidgetRestoreReport {
    applied: boolean;
    reason?: string | undefined;
    /** The engine's own report for the chart half, when it was reached. */
    chart?: RestoreReport;
}
export type WidgetEventName = 'symbol' | 'interval' | 'variant' | 'theme' | 'layout' | 'data' | 'status';
export interface Widget {
    /** Managed data owner, or null when the host supplies series data directly. */
    readonly dataController: DataLoadingController | null;
    readonly chart: Chart;
    readonly draw: DrawingController;
    /**
     * What keeps the drawings per instrument, or null in `'chart'` scope. A
     * host reads another instrument's drawings through it (`document`), or
     * writes them now (`save`).
     */
    readonly instrumentDrawings: InstrumentDrawings | null;
    /** The template store's catalog as the widget holds it, or null without a `drawingTemplates` store. */
    readonly drawingTemplates: DrawingTemplates | null;
    /** The controller behind the Layouts menu, or null without one (`workspaces`, `layouts`). */
    readonly layouts: LayoutsController | null;
    readonly alerts: AlertController;
    /**
     * Settles once the persisted layout has been applied and the first load
     * has started (since 2.5.10). At once without `persist` or over a
     * synchronous store; over an asynchronous one (IndexedDB, the default)
     * when it has been read, and until then the widget stays out of sight and
     * shows the defaults. Never rejects: a store that fails is reported on the
     * status line and the widget opens on its defaults. A host that reads or
     * edits the restored layout (`getState`, the indicators, the view) awaits it.
     */
    readonly ready: Promise<void>;
    /** Shared inventory and supported actions for drawings, indicators and registered profiles. */
    readonly objects: ChartObjects;
    /**
     * One undo timeline for the chart: studies, their settings, the chart type,
     * price scales, panes and drawings. Ctrl+Z, Ctrl+Y, the rail and the mobile
     * controls all walk it. A host's own change that should not be a step goes
     * through `history.ignore`; loading a layout with `restoreState` clears it.
     */
    readonly history: ChartHistory;
    /** The `.oac-widget` element. */
    readonly root: HTMLElement;
    /** What every mounted piece was handed; a host mounting its own panel wants the same. */
    readonly context: WidgetContext;
    /** The primary series; its handle stays stable across chart-type changes. */
    readonly series: SeriesApi;
    symbol(): string;
    exchange(): string;
    interval(): string;
    /** The data variant in use, undefined for the feed's default series. */
    variant(): Readonly<DataVariant> | undefined;
    chartType(): string;
    theme(): WidgetThemeName;
    setSymbol(symbol: string, exchange?: string): void;
    setInterval(code: string): void;
    /**
     * Show another of the feed's series for the same instrument. A change is a
     * new source: the load in flight is cancelled, the bars are cleared and the
     * variant is loaded, or reported unsupported when the feed does not declare
     * it. Undefined returns to the default. Throws a TypeError for a malformed one.
     */
    setDataVariant(variant: DataVariant | undefined): void;
    /**
     * Select a chart type while retaining series state: a renderer, or a
     * transform the chart applies to the bars the widget loads (Heikin Ashi,
     * Renko, range bars, line break, point and figure, Kagi). A widget whose host
     * feeds `series` itself keeps point and figure and Kagi as renderers over the
     * elements that host prepares, as before.
     */
    setChartType(id: string): void;
    setTheme(theme: WidgetThemeName | ChartTheme): void;
    /** Open the settings dialog. False when the dialog tier has not registered one. */
    openSettings(): boolean;
    openIndicatorPicker(): boolean;
    /** Open the searchable object inventory. False after destruction. */
    openObjects(): boolean;
    /** Show candle and study readings. False when panels are disabled or after destruction. */
    openDataWindow(): boolean;
    /** Open trader alerts and their lifecycle states. False after destruction. */
    openAlerts(): boolean;
    /** Open the docked watchlist. False without a `watchlist` source, with panels off, or after destruction. */
    openWatchlist(): boolean;
    /** Open the docked news reader. False without a `news` source, with panels off, or after destruction. */
    openNews(): boolean;
    /** Open the Layouts menu. False without a `workspaces` store (or `layouts` controller), or after destruction. */
    openLayouts(): boolean;
    getState(): WidgetState;
    restoreState(state: unknown): WidgetRestoreReport;
    /** Load (or reload) bars from the feed for the current symbol and interval. */
    reload(): Promise<void>;
    /**
     * Show a date, or an explicit UTC range, after loading the older history it
     * needs through the feed. Waits for a load in flight; a newer request, a
     * symbol or interval change, a pan or zoom while history loads, or
     * destruction settles it `cancelled`.
     */
    goTo(target: DateNavigationTarget): Promise<DateNavigationResult>;
    /** Open the go-to panel. False after destruction or on an interval without time buckets. */
    openDateNavigation(): boolean;
    /** Show a preset range (`WidgetOptions.ranges`): its interval, its span in view, and the history that needs. One wider than the plot keeps its latest bars in view (`clipped`). */
    setRange(id: string): Promise<DateNavigationResult>;
    /** The preset range in force, or null: none was set, or the interval has changed since. */
    range(): string | null;
    on<K extends WidgetEventName>(event: K, cb: (payload: WidgetBusEvents[K]) => void): () => void;
    off<K extends WidgetEventName>(event: K, cb?: (payload: WidgetBusEvents[K]) => void): void;
    destroy(): void;
    readonly isDestroyed: boolean;
}
/**
 * The saved chart state without what describes the old view: the viewport
 * and every pinned price range go, the indicators, drawings and pane weights
 * stay. For a layout about to land on a different dataset.
 */
export declare function stripView(state: WidgetChartState): WidgetChartState;
/** Resolve a theme option to the engine palette and the chrome mode. */
export declare function resolveTheme(t: WidgetThemeName | ChartTheme | undefined): {
    theme: ChartTheme;
    name: WidgetThemeName;
};
/** The window the feed is asked for: `lookback` bars back from now, or five years for a non-time bucketing. */
export declare function loadWindow(interval: string, lookback: number, nowSec: number): {
    from: number;
    to: number;
};
declare class WidgetImpl implements Widget {
    readonly dataController: DataLoadingController | null;
    readonly chart: Chart;
    readonly draw: DrawingController;
    readonly instrumentDrawings: InstrumentDrawings | null;
    readonly drawingTemplates: DrawingTemplates | null;
    readonly objects: ChartObjects;
    readonly alerts: AlertController;
    readonly history: ChartHistory;
    readonly root: HTMLElement;
    readonly context: WidgetContext;
    readonly ready: Promise<void>;
    private readonly _series;
    private readonly _doc;
    private readonly _opts;
    private readonly _bus;
    private readonly _storage;
    private readonly _timeframePreferences;
    private readonly _keymap;
    private readonly _toasts;
    private readonly _chartEl;
    private _rail;
    private _topbar;
    private _statusline;
    private _mobile;
    private _drawbar;
    private _objectsPanel;
    private _dock;
    private _quickEntry;
    private _alertsPanel;
    private _goToPanel;
    private _layouts;
    private readonly _navigator;
    /** The ranges, the load window and the bar's controls (bottombar-shell.ts). */
    private readonly _bottombar;
    /** Bumped by every go-to request and every context change, so a waiting request knows it lost. */
    private _navigation;
    private _loading;
    /** Set while the widget itself moves the view for arriving data, which is not the user moving on. */
    private _anchoring;
    private readonly _intervals;
    private _symbol;
    private _exchange;
    private _interval;
    private _variant;
    private _chartType;
    private _chartTypeRequest;
    private _themeName;
    private _chartTheme;
    /** Not private: only the keyboard code in widget-keys.ts writes and reads it. */
    _pointerInside: boolean;
    private _pointerInChart;
    private readonly _dataStatus;
    private _displayedBars;
    private _dataState;
    private _initialView;
    private _pendingView;
    private _keepView;
    private _saveTimer;
    /** An asynchronous store has not answered yet: saves wait, and the first load is held. */
    private _restoring;
    /** Until the store answers, the drawings follow no instrument. */
    _holdDrawings: boolean;
    /** A save was asked for while restoring; the one change worth writing once the store answers. */
    _saveWanted: boolean;
    /** The host restored a whole state while restoring, which the stored one does not overwrite. */
    _stateGiven: boolean;
    /** The stored layout was refused, and stays stored until the host restores one: nothing is saved over it. */
    _keepSaved: boolean;
    /** The stored layout as this shell last read or wrote it, to tell when another tab has stored one since. */
    _layoutText: string;
    private _destroyed;
    private readonly _cleanups;
    private _initTimeframes;
    constructor(container: HTMLElement, options: WidgetOptions);
    /** The context every piece of chrome reads, over the furniture the constructor has just built. */
    private _createContext;
    get series(): SeriesApi;
    get layouts(): LayoutsController | null;
    get isDestroyed(): boolean;
    symbol(): string;
    exchange(): string;
    interval(): string;
    variant(): Readonly<DataVariant> | undefined;
    chartType(): string;
    /**
     * The transform a chart type applies, with the options a saved chart state
     * gave it, or null for a renderer. Point and figure and Kagi are both. A
     * widget that loads its own bars applies the transform. One whose host feeds
     * `widget.series` keeps them a renderer, which is the 2.5.x contract for a
     * host that prepares its own elements, so none is transformed twice.
     */
    private _transformFor;
    theme(): WidgetThemeName;
    /** The engine palette in force, for the context's `chartTheme` getter. */
    chartThemeInUse(): ChartTheme;
    on<K extends WidgetEventName>(event: K, cb: (payload: WidgetBusEvents[K]) => void): () => void;
    off<K extends WidgetEventName>(event: K, cb?: (payload: WidgetBusEvents[K]) => void): void;
    setSymbol(symbol: string, exchange?: string): void;
    setInterval(code: string): void;
    setDataVariant(variant: DataVariant | undefined): void;
    setChartType(id: string): void;
    /** `setChartType`, and a restore bringing the transform options its state saved. */
    private _selectChartType;
    setTheme(theme: WidgetThemeName | ChartTheme): void;
    openSettings(): boolean;
    openIndicatorPicker(): boolean;
    openObjects(): boolean;
    openDataWindow(): boolean;
    openAlerts(): boolean;
    openWatchlist(): boolean;
    openNews(): boolean;
    openLayouts(): boolean;
    /** Whether the dock carries this source: the option was given and panels are on. */
    private _docked;
    private _openDocked;
    openDateNavigation(): boolean;
    setRange(id: string): Promise<DateNavigationResult>;
    range(): string | null;
    private _openGoTo;
    private _openAlerts;
    private _openObjects;
    private _openDialog;
    private _publishDataContext;
    reload(): Promise<void>;
    goTo(target: DateNavigationTarget): Promise<DateNavigationResult>;
    private _cancelNavigation;
    /** One reach of the managed controller, translated into what the navigator can decide on. */
    private _loadHistory;
    private _applyData;
    getState(): WidgetState;
    restoreState(state: unknown): WidgetRestoreReport;
    private _scheduleSave;
    private _saveNow;
    /** The engine's own test for its shortcuts: the pointer over the chart, or the focus in it. */
    private _inChart;
    /** Every change that lands in `getState` schedules a save and a layout notice. */
    private _followChart;
    destroy(): void;
}
/** For the host types of widget-keys.ts and widget-persist.ts; the tier entry does not export it. */
export type { WidgetImpl };
/**
 * Build a widget inside `container`: an element, or a selector (or id)
 * resolved against `options.document` or the page.
 */
export declare function createWidget(container: HTMLElement | string, options?: WidgetOptions): Widget;
