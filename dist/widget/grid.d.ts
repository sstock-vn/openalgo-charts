/**
 * The chart grid: several widgets in one workspace.
 *
 * `createChartGrid(container, options)` lays one widget out per cell on a rows
 * by columns grid, puts splitters between the tracks, keeps one cell active,
 * links the charts through the engine's link groups, and reads and writes the
 * portable payload of `@sstock/charts/workspace`, so a saved desk opens here
 * with the geometry, weights, focus and links it was saved with.
 *
 * Decisions worth recording:
 *
 * - **Every cell is an ordinary widget.** The grid adds layout, focus and
 *   linking around them and reaches each one through its public API, so a
 *   cell loads, cancels and tears down its own feed exactly as a lone widget.
 * - **One active cell answers the keyboard.** Every widget listens on the
 *   document, so without a referee one chord reaches each chart the pointer or
 *   the focus happens to touch. Other cells are silenced through
 *   `keyboardRoute`, and a key pressed with the focus on the page itself goes
 *   to the active chart while the pointer is over the grid.
 * - **Applying a workspace is all or nothing.** The new cells are built and
 *   restored off to the side; the first failure destroys them, which cancels
 *   their history requests, and the charts on screen are never touched.
 * - **A view set by data is not a pan.** A chart fitting bars it has just
 *   received moves its window, and broadcasting that to a follower on another
 *   timeframe would squeeze the follower's data into a sliver. Data-driven
 *   moves stay local; linked views converge on the next real pan or zoom.
 * - **Each chart keeps drawings per instrument, for itself.** A cell's store
 *   is its own, keyed by its pane id: two cells on one symbol writing one
 *   shared document would each overwrite the other's lines. The documents of
 *   the instruments a cell is not showing are saved beside the workspace,
 *   whose own payload carries only what each chart shows.
 * - **Maximizing is a view, not a layout.** It shows the active chart alone
 *   the way the compact width does, keeps every other chart alive behind it,
 *   and is not saved: a desk reopens as the grid it is.
 * - **The grid's chrome is the host's choice.** The bar over the charts and
 *   the one under them are off unless asked for, so a host with controls of
 *   its own keeps its page as it was, and each chart keeps its own Go to and
 *   market status until a bar under the grid takes them over.
 *
 * The grid's state is one object, `GridState`, that the functions here share
 * with the parts split out of this file: grid-persist.ts (the saved desk),
 * grid-tracks.ts (the tracks and their splitters) and grid-capture.ts (one
 * picture of every chart).
 */
import type { ChartTheme, DataFeed, LinkChart, LinkOptions, ResolvedLinkOptions } from '../index.js';
import type { WorkspacePayload, WorkspaceStore } from '../workspace/index.js';
import type { DrawingsDocument } from '../draw/index.js';
import { WidgetBus, type AsyncStorageLike, type OverlayStack, type StorageLike, type TipController, type WidgetStorage } from './context.js';
import { type BottombarHandle } from './bottombar.js';
import type { LayoutsController } from './layouts.js';
import { type WidgetTranslationOptions } from './localization.js';
import { type WidgetThemeName } from './tokens.js';
import { type Widget, type WidgetOptions } from './widget.js';
import { type TimeframePreferences } from './timeframe-preferences.js';
import type { GridSaved } from './grid-saved.js';
import { type ChartDrawings } from './grid-payload.js';
import { type ChartGridLayoutId } from './grid-layouts.js';
import { GridLinks, type ChartGridLinkGroup, type GridGroup } from './grid-links.js';
import type { GridBarHandle, GridBarHost } from './grid-bar.js';
/** The grid bar, fetched when a grid shows it, and its menus, fetched when one first opens (lazy.ts). Internal. */
export declare const gridBarPart: import("./lazy.js").LazyPart<typeof import("./grid-bar.js")>;
export declare const gridMenusPart: import("./lazy.js").LazyPart<typeof import("./grid-menus.js")>;
export { CHART_GRID_PRESETS, type ChartGridPreset } from './grid-layouts.js';
export interface ChartGridOptions extends Omit<WidgetOptions, 'persist' | 'storage' | 'keyboardRoute' | 'feed' | 'drawingStore' | 'captureRows'> {
    /**
     * Where the charts load bars: one feed for every chart, or a function that
     * builds each chart's feed from its pane id and the `historyPeriod` its
     * workspace pane carries, for a host whose source answers by period.
     */
    feed?: DataFeed | ((chart: {
        readonly id: string;
        readonly historyPeriod?: string | undefined;
    }) => DataFeed);
    /** The layout to start with when nothing is restored: a preset or any `CHART_GRID_LAYOUTS` id. Default `1x1`. */
    preset?: ChartGridLayoutId;
    /** Link channels the first group starts with, and every new group. Default: crosshair and viewport on, the rest off. */
    links?: LinkOptions;
    /** At or below this width in CSS px only the active chart shows, with tabs to switch. 0 turns it off. Default 640. */
    compactWidth?: number;
    /** Keep the workspace between visits: `true` for one shared namespace, a string to name one. Default off. */
    persist?: boolean | string;
    /**
     * The store behind `persist`. Default: IndexedDB where the page has it
     * (since 2.5.10), else the page's `localStorage`. Over an asynchronous
     * store the saved desk lands when `ready` settles; a synchronous one, such
     * as `localStorage` passed here, restores it before `createChartGrid` returns.
     */
    storage?: StorageLike | AsyncStorageLike | null;
    /**
     * Show the grid bar over the charts: the layout picker, maximize and
     * restore, the link menu, a capture of every chart and, with `workspaces`,
     * the desk's saved layouts. Default false, so a host with its own controls
     * keeps its page as it was.
     */
    toolbar?: boolean;
    /**
     * One bottom bar under the grid, acting on the active chart: preset ranges,
     * Go to, the market status, the clock and the price scale toggles (since
     * 2.5.10). The charts then leave Go to out of their own bars and the market
     * status off their status lines. Default false, as for `toolbar`: each
     * chart keeps both.
     */
    bottombar?: boolean;
    /**
     * Saved layouts of the whole desk, and indicator templates in every
     * chart's picker: a `WorkspaceRepository` from `@sstock/charts/workspace`,
     * or a host's own `WorkspaceStore`. With the grid bar (`toolbar`) the grid
     * keeps a layouts controller over every chart: a Layouts control in the bar
     * saves and opens the desk, autosave follows it, and the layout that was
     * active when the page last closed opens once `ready` settles, unless the
     * host has applied a workspace by then. Without the bar the charts get their
     * templates only. Taken as a type only.
     */
    workspaces?: WorkspaceStore;
    /**
     * What the grid bar's Layouts control drives instead of the grid's own
     * controller: one the host built over this grid; false for no control.
     * Without the bar (`toolbar`), a controller given here drives each chart's
     * own Layouts button instead. A chart never saves a layout of its own inside
     * a grid.
     */
    layouts?: LayoutsController | false;
    /**
     * The layouts the bar's picker offers, in its order, as `intervals` lists
     * the intervals beside `interval`. Default: every `CHART_GRID_LAYOUTS`
     * entry. Empty: the bar has no Layout control. (`layouts` keeps its widget
     * meaning here: the saved-layouts controller every chart's menu drives.)
     */
    presets?: readonly ChartGridLayoutId[];
}
export interface ChartGridCell {
    /** The workspace pane id. */
    readonly id: string;
    readonly widget: Widget;
    /** The `.oac-grid__cell` element the widget lives in. */
    readonly element: HTMLElement;
    readonly row: number;
    readonly column: number;
    readonly rowSpan: number;
    readonly columnSpan: number;
    /**
     * The host's name for how much history the chart loads, from the applied
     * workspace pane or the active chart a preset copied. The grid only keeps it
     * and writes it back; a `feed` function is what honours it.
     */
    readonly historyPeriod?: string;
    /** The id of the link group the chart is in, or null when it links with none. */
    readonly linkGroup: string | null;
}
export interface ChartGridLayout {
    rows: number;
    columns: number;
    /** The layout id or saved preset name the layout came from, or null. */
    preset: string | null;
    rowWeights: number[];
    columnWeights: number[];
}
export interface ChartGridApplyReport {
    applied: boolean;
    reason?: string;
}
export interface ChartGridEvents {
    active: {
        id: string;
    };
    /** `preset`, `weights`, `workspace`, `compact`, `maximize` or `swap`. */
    layout: {
        reason: string;
    };
    /** The active chart's link channels, after any link, group or active chart change. */
    links: ResolvedLinkOptions;
    /** Every chart changed theme, through `setTheme` or one chart's own control. */
    theme: {
        theme: WidgetThemeName;
    };
    [key: string]: unknown;
}
export type ChartGridEventName = 'active' | 'layout' | 'links' | 'theme';
export type { ChartGridLinkGroup } from './grid-links.js';
export interface ChartGrid {
    /** The `.oac-grid` element. */
    readonly root: HTMLElement;
    readonly isDestroyed: boolean;
    /** The cells in reading order: by row, then by column. */
    cells(): readonly ChartGridCell[];
    active(): ChartGridCell;
    /** Make a cell the one the keyboard and shared controls act on. False for an unknown id. */
    setActive(id: string, options?: {
        focus?: boolean;
    }): boolean;
    layout(): ChartGridLayout;
    /**
     * What restoring the persisted workspace did when the grid was built: null
     * when nothing was stored, and until `ready` settles over an asynchronous
     * store. A refused desk stays stored, untouched, until the user changes the grid.
     */
    restored(): ChartGridApplyReport | null;
    /**
     * Settles once the persisted workspace has been read and applied (since
     * 2.5.10): at once without `persist` or over a synchronous store. Over an
     * asynchronous one (IndexedDB, the default) the grid is built from the
     * preset, out of sight and loading nothing, until then; a workspace applied
     * meanwhile wins over the stored one. Never rejects.
     */
    readonly ready: Promise<void>;
    /**
     * Reflow into a layout. The charts that fit keep their state in reading
     * order and new ones copy the active chart's instrument; in an uneven layout
     * the active chart takes the large slot, and stays even when it sat past the
     * charts that fit. Weights reset to the layout's.
     * Throws for an id that is not in `CHART_GRID_LAYOUTS`.
     */
    setPreset(preset: ChartGridLayoutId): void;
    /** Show one chart alone, the active one by default; the others stay alive. False for an unknown id or a single chart. */
    maximize(id?: string): boolean;
    /** Show every chart again after `maximize`. */
    restore(): void;
    /** The maximized chart's id, or null while the grid shows every chart. */
    maximized(): string | null;
    /** Trade the places of two charts, spans included. False for an unknown or repeated id. */
    swap(first: string, second: string): boolean;
    /** The active chart's link channels (the whole desk's until groups are made); every channel off when it links with none. */
    linkOptions(): ResolvedLinkOptions;
    /**
     * Switch channels of the active chart's group, or of every group when it is
     * in none. Switching symbol, interval or chart type linking on adopts the
     * active chart's choice.
     */
    setLinks(patch: LinkOptions): void;
    /** Every link group, in the order they were made, with the charts in each. */
    linkGroups(): readonly ChartGridLinkGroup[];
    /** Move a chart into a group, or out of every group with null. It adopts what the group links on. */
    setLinkGroup(cell: string, group: string | null): boolean;
    /** Start a group with this chart in it; the id, or null for an unknown chart or when sixteen groups exist. */
    addLinkGroup(cell: string, options?: {
        name?: string;
        links?: LinkOptions;
    }): string | null;
    /** Switch channels of one group. False for an unknown group. */
    setGroupLinks(group: string, patch: LinkOptions): boolean;
    /** Name a group, 1 to 120 characters after trimming. */
    renameLinkGroup(group: string, name: string): boolean;
    /**
     * Send a chart's drawings to the charts its group shares drawings with, on
     * the same instrument. Drawings made before the switch went on stay private
     * until shared. The number shared, 0 when there is nowhere to share them.
     */
    shareDrawings(cell: string): number;
    theme(): WidgetThemeName;
    setTheme(theme: WidgetThemeName | ChartTheme): void;
    /** Whether the grid is narrow enough to show one chart at a time. */
    compact(): boolean;
    /**
     * One image of every chart at its place on the grid, at the device pixel
     * ratio. Null while the grid shows one chart at a time (compact or
     * maximized), when the hidden charts would come out blank.
     */
    takeScreenshot(): HTMLCanvasElement | null;
    /** Save `takeScreenshot()` as a PNG. False when there is no image or the runtime cannot save it. */
    downloadScreenshot(filename?: string): boolean;
    getWorkspace(): WorkspacePayload;
    /** Replace every chart with a validated payload, or change nothing and say why. */
    applyWorkspace(payload: WorkspacePayload): ChartGridApplyReport;
    on<K extends ChartGridEventName>(event: K, cb: (payload: ChartGridEvents[K]) => void): () => void;
    destroy(): void;
}
/** A chart on the grid, as the grid keeps it. Internal. */
export interface Cell {
    id: string;
    widget: Widget;
    element: HTMLElement;
    row: number;
    column: number;
    rowSpan: number;
    columnSpan: number;
    historyPeriod?: string;
    member: LinkChart;
    group: GridGroup<Cell> | null;
    /** The chart type last reported to the group, so a repeated notice is not a change. */
    type: string;
    /** The link group mark in the chart's bar, while groups are in use. */
    mark: HTMLButtonElement | null;
    offs: Array<() => void>;
    /** Bars across the window the chart showed last, 0 while it had no plot. */
    span: number;
    /** Keep that window through the next resize: set when a maximize or restore changes the chart's size. */
    hold: boolean;
}
/**
 * The grid's own menus hang over every chart, so they live in a layer over
 * the whole grid rather than in any one widget. Made on first use: a grid
 * with no bar and one link group never opens a menu, and its page keeps
 * exactly the elements it had.
 */
interface ChromeLayer {
    el: HTMLElement;
    overlays: OverlayStack;
    tips: TipController;
}
/**
 * Everything one grid keeps between calls, in one object: the functions of
 * this file and of the parts split out of it take it first. Internal.
 */
export interface GridState {
    readonly doc: Document;
    readonly options: ChartGridOptions;
    /** The options, as the translation every message the grid writes goes through. */
    readonly text: WidgetTranslationOptions;
    /** What every chart is built with: the grid's options less the grid's own. */
    readonly cellOptions: Record<string, unknown>;
    /** Made once the state is, since its failures are said on the active chart. */
    storage: WidgetStorage;
    timeframePreferences: TimeframePreferences;
    readonly bus: WidgetBus<ChartGridEvents>;
    readonly links: GridLinks<Cell>;
    /** Undoes the grid's own listeners. */
    readonly offs: Array<() => void>;
    readonly root: HTMLElement;
    readonly tabs: HTMLElement;
    readonly body: HTMLElement;
    readonly barEl: HTMLElement | null;
    readonly footEl: HTMLElement | null;
    readonly splits: HTMLElement[];
    /** The grid a host holds, which the grid's own parts call too. */
    grid: ChartGrid;
    barHost: GridBarHost;
    /**
     * An asynchronous store has not answered yet: nothing is written, so the
     * preset cannot be saved over the desk it holds, and the preset's charts
     * are built without an instrument, so none of them asks the feed for one.
     */
    restoring: boolean;
    /**
     * A workspace was applied through `applyWorkspace`: one applied while the
     * store was read wins over the stored desk, and one applied before the saved
     * layouts reopen the last layout wins over that.
     */
    given: boolean;
    cells: Cell[];
    chords: unknown;
    sharing: boolean;
    active: Cell | null;
    rows: number;
    cols: number;
    rowW: number[];
    colW: number[];
    preset: string | null;
    theme: WidgetThemeName | ChartTheme;
    themeSync: boolean;
    compact: boolean;
    maxed: boolean;
    pointerIn: boolean;
    destroyed: boolean;
    /** True while the grid itself moves a chart's window, which is no user navigation. */
    syncing: boolean;
    nextId: number;
    saveTimer: ReturnType<typeof setTimeout> | 0;
    saveQueued: boolean;
    /** The last save was refused by the store, and was said; the next refusal is the same failure. */
    saveRefused: boolean;
    /**
     * The stored desk stays as it is until the user changes something: one
     * this grid refused to restore, or one another tab saved that it has just opened.
     */
    held: boolean;
    restored: ChartGridApplyReport | null;
    /** The drawings of the charts on the grid, for the instruments each one is not showing. */
    drawings: ChartDrawings;
    /**
     * The documents in `drawings` a chart here changed since the last save,
     * each with the one it was changed from: another tab's copy is merged
     * into them rather than replacing them (grid-persist.ts).
     */
    changed: Map<string, DrawingsDocument | undefined>;
    /** Another tab saved the desk since this one last did; it is opened when the page is shown again. */
    behind: boolean;
    /** The grid is taking what another tab saved: no chart's change is its own to save. */
    following: boolean;
    chromeLayer: ChromeLayer | null;
    bar: GridBarHandle | null;
    foot: BottombarHandle | null;
    saved: GridSaved | null;
    ready: Promise<void>;
}
/**
 * Build a chart grid inside `container`: an element, or a selector resolved
 * against `options.document` or the page.
 */
export declare function createChartGrid(container: HTMLElement | string, options?: ChartGridOptions): ChartGrid;
