/**
 * The widget's side of the bottom bar: the options it reads, the preset
 * ranges it applies, the session calendar it hands the chart and the shading
 * it attaches from that calendar.
 *
 * Its own module so widget.ts keeps only the hooks: a mount call, the load
 * window a range widens, and the two public methods. The shell calls
 * `attachBottombar` with itself as `this`, typed `BottombarHost`, for the
 * reasons widget-keys.ts gives: a member the shell renames or retypes fails
 * to compile here.
 *
 * A range is the widget's, not the bar's: `setRange` works with the bar
 * turned off, and a grid cell (which has none) is driven by the grid's bar
 * through it. The range holds while its interval does. A symbol change keeps
 * it and places it again on the new instrument; an interval changed by any
 * other means leaves it, and loads go back to the ordinary lookback.
 */
import { type SessionCalendarSource } from '../index.js';
import type { DateNavigationResult } from './date-navigator.js';
import { type BottombarControls, type BottombarScaleToggle } from './bottombar.js';
import { type WidgetRange, type WidgetRangeWindow } from './ranges.js';
import type { WidgetImpl } from './widget.js';
/**
 * Trading hours for the widget's instruments: one calendar for every symbol,
 * or a function asked on each symbol change. A `SessionCalendar` or an
 * `Instrument` is one; null means none.
 */
export type WidgetSessionCalendar = SessionCalendarSource | null | ((instrument: {
    readonly symbol: string;
    readonly exchange: string;
}) => SessionCalendarSource | null | undefined);
/** How the bar's ranges and scale toggles behave. Every field unset is the bar as it always was. */
export interface WidgetBottombarBehaviour {
    /** Bars of room a range leaves after the latest bar. Default 0, the bar against the axis. */
    rangeOffset?: number;
    /**
     * Whether a range stays the one in force once the reader pans or zooms away
     * from it. Default true. `false` lets go of it: its button is released, and
     * the next symbol opens on the ordinary view.
     */
    rangeSticky?: boolean;
    /** The scale toggles to show, in this order, on the phone layout's sheet too. Default all three: auto, log, percent. */
    scaleToggles?: readonly BottombarScaleToggle[];
    /** Words on a scale toggle in place of its glyph. Its accessible name stays, and is what the phone layout's sheet writes. */
    scaleText?: Partial<Record<BottombarScaleToggle, string>>;
}
/** The widget options the bottom bar and the session calendar read. */
export interface WidgetBottombarOptions {
    /**
     * The strip under the chart: preset ranges and Go to on the left, the
     * market status, a clock that opens the timezone choice and the price
     * scale toggles on the right. The phone layout hides it and lists its
     * controls in the More sheet. Default true. An object keeps it and sets how it behaves.
     */
    bottombar?: boolean | WidgetBottombarBehaviour;
    /** Preset ranges for the bar and `setRange`. `[]` leaves the range buttons out. Default `DEFAULT_RANGES`. */
    ranges?: readonly WidgetRange[];
    /**
     * Trading hours, applied with `chart.setSessionCalendar` for the first
     * symbol and on every symbol change. They size a range's fetch in
     * sessions, give the bar its market status and the shading its hours.
     * Default: the widget leaves the chart's calendar to the host.
     */
    sessionCalendar?: WidgetSessionCalendar;
    /**
     * Shade the pre-open, post-close and extended-hours bars from the chart's
     * calendar (`attachSessionShading`). A calendar without those hours, or no
     * calendar, shades nothing. Default true.
     */
    sessionShading?: boolean;
}
/** The option names above, which the shell keeps from the chart. */
export declare const BOTTOMBAR_OPTION_KEYS: readonly ['bottombar', 'ranges', 'sessionCalendar', 'sessionShading'];
/** The slice of the shell the bottom bar reads and drives. */
export interface BottombarHost {
    readonly chart: WidgetImpl['chart'];
    readonly root: WidgetImpl['root'];
    readonly context: WidgetImpl['context'];
    readonly _statusline: WidgetImpl['_statusline'];
    readonly _opts: WidgetImpl['_opts'];
    readonly _bus: WidgetImpl['_bus'];
    readonly _intervals: WidgetImpl['_intervals'];
    readonly _cleanups: WidgetImpl['_cleanups'];
    readonly _destroyed: WidgetImpl['_destroyed'];
    readonly _loading: WidgetImpl['_loading'];
    readonly _anchoring: WidgetImpl['_anchoring'];
    readonly _symbol: WidgetImpl['_symbol'];
    readonly _exchange: WidgetImpl['_exchange'];
    readonly _interval: WidgetImpl['_interval'];
    readonly setInterval: WidgetImpl['setInterval'];
    readonly variant: WidgetImpl['variant'];
    readonly setDataVariant: WidgetImpl['setDataVariant'];
    readonly goTo: WidgetImpl['goTo'];
    readonly _openGoTo: WidgetImpl['_openGoTo'];
    readonly _scheduleSave: WidgetImpl['_scheduleSave'];
}
/** What the shell keeps of the bar: the range methods, the load window hook and the controls for the phone layout. */
export interface ShellBottombar {
    setRange(id: string): Promise<DateNavigationResult>;
    range(): string | null;
    /** The window a load asks for: `fallback`, widened to the range in force. */
    fetchWindow(fallback: WidgetRangeWindow, nowSec: number): WidgetRangeWindow;
    /** The bar's controls for the More sheet, or undefined with the bar off. */
    readonly controls: BottombarControls | undefined;
}
/** Wire the calendar, the shading, the ranges and, unless it is off, the bar, inserted before `before`. */
export declare function attachBottombar(this: BottombarHost, before: HTMLElement): ShellBottombar;
