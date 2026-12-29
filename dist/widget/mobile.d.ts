import { type WidgetContext } from './context.js';
import type { RailHandle } from './rail.js';
import { type SymbolSearch, type TopbarState } from './topbar.js';
import { type BottombarControls } from './bottombar.js';
import type { TimeframePreferences } from './timeframe-preferences.js';
export type MobileMode = 'auto' | 'always' | 'never';
/** A container at most this many CSS px wide gets the compact controls, whatever the pointer. */
export declare const MOBILE_MAX_WIDTH = 640;
/**
 * The widest container a phone on its side gives the widget (the largest
 * phones are about 930 CSS px wide in landscape). Up to this width a coarse
 * pointer in a short container keeps the compact controls, so turning a phone
 * does not swap its chrome.
 */
export declare const PHONE_LANDSCAPE_MAX_WIDTH = 960;
/**
 * A coarse-pointer container at least this tall is a tablet, not a phone on
 * its side. Phones in landscape leave the page about 430 px or less, and a
 * tablet in landscape keeps about 690 px or more after the browser's bars, so
 * the cut sits between them. Height only splits the two while the width is
 * ambiguous: past {@link PHONE_LANDSCAPE_MAX_WIDTH} no phone is involved.
 */
export declare const TABLET_MIN_HEIGHT = 600;
/**
 * Whether the widget shows its compact controls for a container of the given
 * size. `auto` decides by the container, never the window, so a narrow chart
 * in a wide dashboard is compact too. A fine pointer switches at
 * {@link MOBILE_MAX_WIDTH}. A coarse pointer alone does not make a phone: a
 * tablet in either orientation, or a touch laptop, has room for the toolbar
 * and the drawing rail, which put every tool one tap away, where the compact
 * layout keeps them a sheet away. Only a phone on its side (wide but short)
 * widens the cutoff. An unmeasured container (width 0) is not compact.
 */
export declare function resolveMobileMode(mode: MobileMode, width: number, height: number, coarsePointer: boolean): boolean;
export interface MobileOptions {
    timeframePreferences?: TimeframePreferences;
    canSelectInterval?: (code: string) => boolean;
    mode?: MobileMode | undefined;
    container: HTMLElement;
    intervals: readonly string[];
    topbar: boolean;
    rail: RailHandle | null;
    tools?: readonly string[] | undefined;
    indicators: boolean;
    search?: SymbolSearch | undefined;
    state(): TopbarState;
    onSymbol(symbol: string, exchange?: string): void;
    onInterval(code: string): void;
    onChartType(id: string): void;
    onTheme(): void;
    onSettings(anchor: HTMLElement): boolean;
    onIndicators(anchor: HTMLElement): boolean;
    onObjects(anchor: HTMLElement): boolean;
    onDataWindow?(anchor: HTMLElement): void | boolean;
    onAlerts?(anchor: HTMLElement): boolean;
    onWatchlist?(anchor: HTMLElement): void | boolean;
    onNews?(anchor: HTMLElement): void | boolean;
    onCapture?(anchor: HTMLElement): void;
    onGoTo?(anchor: HTMLElement): void | boolean;
    /** Open the Layouts menu, centred. Omitted without a store. Since 2.5.10. */
    onLayouts?(anchor: HTMLElement): void | boolean;
    onProperties(anchor: HTMLElement): boolean;
    settingsAvailable(): boolean;
    indicatorsAvailable(): boolean;
    /**
     * The bottom bar's controls. The phone layout hides the bar, so the More
     * sheet lists them instead: the market status and the clock, the preset
     * ranges, the price scale toggles and the timezone.
     */
    bottombar?: BottombarControls | undefined;
}
export interface MobileHandle {
    readonly el: HTMLElement;
    active(): boolean;
    refresh(): void;
    destroy(): void;
}
/** Mount the narrow widget controls against the same chart and controllers as the desktop chrome. */
export declare function mountMobile(ctx: WidgetContext, opts: MobileOptions): MobileHandle;
