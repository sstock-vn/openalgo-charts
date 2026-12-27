/**
 * The top bar: symbol, interval, chart type, indicators, settings, capture
 * and theme, left to right.
 *
 * Buttons and popup menus rather than native selects: a select cannot group,
 * cannot carry a chord and looks like a form control on a chart. The
 * interval pills come from the list the shell resolves (its own defaults
 * plus every code registered with the engine); the chart type menu is read
 * from the chart-type and series-transform registries at open time, so the
 * types the transform tier registers appear without a second list to keep in
 * step. The indicators
 * and settings buttons open the dialog tier's panels; without one registered
 * they render disabled, with their state visible, rather than dead.
 */
import { type WidgetTranslationOptions } from './localization.js';
import { type WidgetContext } from './context.js';
import type { WidgetThemeName } from './tokens.js';
import { type TimeframePreferences } from './timeframe-preferences.js';
export { SEARCH_DEBOUNCE_MS } from './symbol-picker.js';
export type { SymbolMatch, SymbolSearch } from './symbol-picker.js';
import type { SymbolSearch } from './symbol-picker.js';
import type { LayoutsController } from './layouts.js';
import { type MenuRow } from './menu.js';
export { captureName, downloadText, openMenu } from './menu.js';
export type { MenuOptions, MenuRow } from './menu.js';
/** The chart data dialog, fetched when it first opens. Internal. */
export declare const dataExportPart: import("./lazy.js").LazyPart<typeof import("./chart-data-export-dialog.js")>;
/** Labels for the built-in chart types; a transform's is its own name, and anything else is read from its id. */
export declare const CHART_TYPE_LABELS: Readonly<Record<string, string>>;
export declare function chartTypeLabel(id: string): string;
/**
 * The chart types a primary series can be: every registered renderer that
 * declares itself a price series, then every transform the chart can apply
 * (Heikin Ashi to Kagi, once the transform tier is imported), which the chart
 * derives from the bars rather than drawing them as they come. Point and
 * figure and Kagi are both a renderer and a transform, and are listed once,
 * with the transforms. A volume histogram is registered too and would draw,
 * but it is not a chart type anyone picks for the instrument.
 */
export declare function chartTypeChoices(): string[];
/**
 * A pill label for an interval code: minutes and hours keep their lower-case
 * unit (`5m`, `1h`), days and weeks read as a capital (`D`, `W`, `2W`), and
 * anything else (a registered calendar code) is upper-cased as written.
 */
export declare function intervalLabel(code: string): string;
export interface TopbarState {
    symbol: string;
    exchange: string;
    interval: string;
    chartType: string;
    theme: WidgetThemeName;
}
export interface TopbarOptions {
    intervals: readonly string[];
    timeframePreferences?: TimeframePreferences;
    canSelectInterval?: (code: string) => boolean;
    /** Show the indicators button. Default true. */
    indicators?: boolean | undefined;
    /** The full screen button: true for the widget, or the element that enters full screen. Default off. */
    fullscreen?: boolean | HTMLElement | undefined;
    search?: SymbolSearch | undefined;
    /** The current facts, read on every refresh. */
    state: () => TopbarState;
    onSymbol(symbol: string, exchange?: string): void;
    onInterval(code: string): void;
    onChartType(id: string): void;
    onTheme(next: WidgetThemeName): void;
    /** Open the settings dialog from `anchor`. Return false when no dialog is registered. */
    onSettings(anchor: HTMLElement): boolean;
    onIndicators(anchor: HTMLElement): boolean;
    /** A text control for the host's object inventory, omitted without a handler. */
    onObjects?(anchor: HTMLElement): boolean;
    /** Open the docked data window, omitted without a handler. */
    onDataWindow?(anchor: HTMLElement): void | boolean;
    onAlerts?(anchor: HTMLElement): boolean;
    /** Open the docked watchlist, omitted without a handler (the host supplied no lists). */
    onWatchlist?(anchor: HTMLElement): void | boolean;
    /** Open the docked news reader, omitted without a handler (the host supplied no news source). */
    onNews?(anchor: HTMLElement): void | boolean;
    /** Open the date and range navigation panel, omitted without a handler. */
    onGoTo?(anchor: HTMLElement): void | boolean;
    /**
     * The saved layouts the Layouts button names: it shows the held layout and
     * marks one with unsaved changes. Omitted, with `onLayouts`, without a store.
     */
    layouts?: LayoutsController | undefined;
    /** Open the Layouts menu from `anchor`. */
    onLayouts?(anchor: HTMLElement): void | boolean;
    settingsAvailable(): boolean;
    indicatorsAvailable(): boolean;
    /** Refuse CSV export while the host is replacing or recovering its data. */
    dataAvailable?(): boolean;
    /** More capture menu rows, read on every open (the chart grid adds its whole-grid capture); a string starts a group. */
    captureRows?: (() => ReadonlyArray<MenuRow | string>) | undefined;
}
export interface TopbarHandle {
    readonly el: HTMLElement;
    /** Open the shared capture menu from desktop or mobile chrome. */
    openCapture(anchor: HTMLElement): void;
    /** Repaint every control from `state()`. */
    refresh(): void;
    /** Put the caret in the symbol box, text selected. */
    focusSymbol(): void;
    destroy(): void;
}
/** Read safe link metadata from the chart's active branding. */
export declare function brandingLink(chart: WidgetContext['chart'], translation?: WidgetTranslationOptions): {
    href: string;
    label: string;
} | null;
export declare function mountTopbar(ctx: WidgetContext, host: HTMLElement, opts: TopbarOptions): TopbarHandle;
