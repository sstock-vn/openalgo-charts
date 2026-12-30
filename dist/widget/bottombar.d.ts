/**
 * The bottom bar: a thin strip under the chart. On the left, preset ranges
 * and Go to, which move the chart through time; on the right, the market
 * status, the clock and the price scale toggles, which say where the chart
 * stands.
 *
 * It acts on a target read at every use rather than on a chart it was given,
 * so one bar serves a grid by pointing at the focused chart, and a host that
 * rebuilds its chart keeps its bar. Everything it shows is re-read from that
 * target: the range from `range()`, the scale from `priceAxisState`, the zone
 * from `timezone()`, the status from the chart's session calendar. It keeps
 * no copy that could drift from the chart, and no control here does anything
 * the chart's public API does not.
 *
 * Three rules it follows:
 *
 * - **One clock.** The time, the market status and the scale toggles are
 *   re-read on one timer, once a second, stopped while the page is hidden.
 *   The status is worked out again only when it can have changed.
 * - **A control it cannot back is shown greyed, not dropped.** A target with
 *   no ranges greys the range buttons, an interval without time buckets greys
 *   Go to, a chart with no price scale to act on greys the scale toggles.
 * - **Its menus open in the host's overlay stack**, so Escape, focus return
 *   and outside presses behave as they do for every other popup, and a bar at
 *   the bottom of the page opens its menu upward.
 */
import { type Chart, type DataSession } from '../index.js';
import { type OverlayOptions, type TipController } from './context.js';
import { type DateNavigationResult } from './date-navigator.js';
import { type WidgetTranslationOptions } from './localization.js';
import { type MarketStatusReading } from './bottombar-status.js';
import { type WidgetRange } from './ranges.js';
import { type MenuRow } from './menu.js';
/** The bar's height in CSS px. */
export declare const BOTTOMBAR_HEIGHT = 28;
/**
 * What the bar needs from its host: a document, an overlay stack and tips for
 * its menus and labels, a status line for what a range did, and translations.
 * A `WidgetContext` is one; a custom host builds one from `createOverlayStack`
 * and `createTipController` over an `.oac-widget` root.
 */
export interface BottombarContext extends WidgetTranslationOptions {
    readonly document: Document;
    /** BCP 47 tag for weekday names. Default: the runtime's. */
    readonly locale?: string | undefined;
    readonly tips: TipController;
    openOverlay(el: HTMLElement, opts?: OverlayOptions): () => void;
    /** Report what a control did, and why a range fell short. */
    status(text: string, kind?: 'info' | 'error'): void;
    /** The chart the bar acts on when `BottombarOptions.target` is not given. */
    readonly chart?: Chart;
}
/**
 * The chart the bar acts on, and the widget's range methods when it has them.
 * A `Widget` is one.
 */
export interface BottombarTarget {
    readonly chart: Chart;
    /** The interval in force, for Go to. Default: the chart's data context. */
    interval?(): string;
    /** The range in force, pressed in the bar; null when none is. */
    range?(): string | null;
    /** Apply a range. The bar reports what it returns. Without it the range buttons are greyed. */
    setRange?(id: string): Promise<DateNavigationResult> | DateNavigationResult | void;
    /**
     * The session choice: drawn when the source serves this instrument with
     * and without its extended hours, and kept while the chart still asks for a
     * session the source does not serve here, so there is a way back from it.
     * Null, or no method, leaves the control out.
     */
    session?(): BottombarSession | null;
    /** Ask the source for a session, or with undefined for its own default. */
    setSession?(session: DataSession | undefined): void;
}
/** What the session control shows. */
export interface BottombarSession {
    /** The session the chart asked its source for; undefined is the source's default, which the bar cannot name. */
    readonly current: DataSession | undefined;
    /** The sessions the source serves for the instrument and interval on screen. */
    readonly available: readonly DataSession[];
}
export interface BottombarOptions {
    /**
     * What the bar acts on, read at every use: a grid passes its focused
     * chart. Default: the context's chart, with no ranges.
     */
    target?: () => BottombarTarget | null;
    /** The range buttons. `[]` leaves them out. Default `DEFAULT_RANGES`. */
    ranges?: readonly WidgetRange[] | undefined;
    /** Open the go-to panel from the bar's button. Omit to leave the button out. */
    onGoTo?(anchor: HTMLElement): void | boolean;
    /** Clock for the time and the market status, in milliseconds. Default `Date.now`. */
    now?: (() => number) | undefined;
    /** Zones the timezone menu lists first. Default: those the settings dialog offers. */
    timezones?: readonly string[];
    /** The scale toggles to show, in this order. Default: all of them, `SCALE_TOGGLES`. */
    scaleToggles?: readonly BottombarScaleToggle[] | undefined;
    /** Words on a toggle in place of its glyph. */
    scaleText?: Partial<Record<BottombarScaleToggle, string>> | undefined;
    /** Called after the bar moves the chart to another zone, for a host that keeps its own copy. */
    onTimezone?(zone: string): void;
}
/** The three price scale toggles. */
export type BottombarScaleToggle = 'auto' | 'log' | 'percent';
/** Which toggles are on for the price scale the bar acts on. */
export interface BottombarScaleState {
    auto: boolean;
    log: boolean;
    percent: boolean;
}
/**
 * The bar's controls without its markup: what the phone layout's sheets show
 * in its place, since the bar itself is hidden there.
 */
export interface BottombarControls {
    /** The range buttons, or none when the target cannot take a range. */
    ranges(): readonly WidgetRange[];
    range(): string | null;
    setRange(id: string): void;
    /** The market status, or null without a calendar or with "Session state" off. */
    marketStatus(): MarketStatusReading | null;
    /** The time and the zone's offset, `14:32 UTC+5:30`. */
    clock(): string;
    timezone(): string;
    /** The zones the timezone choice lists, the current one included. */
    timezones(): readonly string[];
    setTimezone(zone: string): void;
    /**
     * Null unless the source offers both regular and extended hours here.
     * Optional, with `setSession`: controls built before 2.7.4 have neither.
     */
    session?(): BottombarSession | null;
    setSession?(session: DataSession | undefined): void;
    /** Null when the chart has no price scale to act on yet. */
    scale(): BottombarScaleState | null;
    toggleScale(which: BottombarScaleToggle): void;
    /** The scale toggles to show, in this order. Unset, as in controls built before 0.2.1: all of them. */
    scaleToggles?: readonly BottombarScaleToggle[] | undefined;
    /** Called when a range, the zone, the scale or the status changes; returns the unsubscribe. */
    subscribe(listener: () => void): () => void;
}
export interface BottombarHandle {
    readonly el: HTMLElement;
    readonly controls: BottombarControls;
    /** Read the target again and repaint: after the host points it elsewhere. */
    refresh(): void;
    destroy(): void;
}
/** The glyph and the words for each scale toggle; the phone layout's sheet shows the same words. */
export declare const SCALE_TOGGLES: ReadonlyArray<{
    id: BottombarScaleToggle;
    icon: string;
    key: `schema.${string}`;
    label: string;
}>;
/**
 * The rows of the session choice, shared by the bar's menu and the phone
 * layout's sheet. A session the source does not serve here is listed greyed
 * with the reason. When the chart still asks for such a session, as after a
 * change of interval, a last row goes back to the source's own default: the
 * way out of a series the source will not serve.
 */
export declare function sessionRows(ctx: WidgetTranslationOptions, state: BottombarSession, pick: (session: DataSession | undefined) => void): MenuRow[];
/** The toggles a host asked for, in its order; all of them otherwise. */
export declare function togglesShown(ids: readonly BottombarScaleToggle[] | undefined): readonly (typeof SCALE_TOGGLES)[number][];
/** Mount the bottom bar into `host`. */
export declare function mountBottombar(ctx: BottombarContext, host: HTMLElement, opts?: BottombarOptions): BottombarHandle;
/**
 * The bar's rules, scoped under `.oac-widget` like the rest of the chrome.
 * A widget root carrying the bar takes a fourth row for it, between the chart
 * and the status line; the phone layout hides it, its controls having moved
 * into the sheets. A bar marked `is-kept` has no sheet to move into (a widget
 * without a top bar has no More sheet), so it stays under the chart there and
 * the phone footer takes the last row.
 *
 * On a narrow bar the ranges give way and scroll; the status, the clock and
 * the scale toggles are never cut. The narrowest bar shows the status by its
 * glyph, its reading kept as the status region's name.
 */
export declare const BOTTOMBAR_CSS: string;
