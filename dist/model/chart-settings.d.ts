/**
 * Declarative chart-settings schema: the tabs and controls a host renders to
 * build the terminal's settings dialog, without hardcoding a list.
 *
 * WHY it reuses `IndicatorInput` rather than inventing a widget vocabulary: a
 * host that can already render the indicator settings form (built from
 * `indicatorStyleInputs`) can render this one with no new widget code. It adds
 * exactly one widget of its own, `colorPair`, because a bullish/bearish pair is
 * one row of the dialog and expressing it as two `color` inputs forces a host
 * into a section header plus two stacked rows: three times the height, for the
 * property a trader changes most.
 *
 * WHY read/write live on the same object as the input: the schema and the
 * accessors are one structure, so a control cannot drift from the option it
 * drives, and there is no second table to keep in step. That is also the rule
 * for what ships here: **every control maps to an option that actually changes
 * what is drawn or stored.** Controls this engine has no backing for are absent
 * rather than inert; a checkbox that does nothing is worse than one that is not
 * there.
 *
 * The tabs are our own five, not a reference terminal's seven. Alerts are not
 * here because they have a dialog and a saved document of their own, and
 * corporate events are not here because nothing in the engine sources them:
 * an empty tab is worse than an absent one.
 *
 * Keys are dotted paths (`symbol.upColor`, `canvas.grid.vertColor`), so a patch
 * is a flat `Record<string, value>` that survives JSON. They are a wire format
 * a host may have written down, so they stay put when the grouping above them
 * changes: a key names the option it writes, not the tab it is shown on.
 */
import type { AxisChromeOptions, Chart, ChartEventOptions, ChartNavigationOptions, ChartWatermarkOptions } from '../core/chart.js';
import type { IndicatorInput, IndicatorInputPresentation } from './indicator-registry.js';
import type { CanvasOptions } from '../render/grid.js';
import type { LegendStatusLineOptions } from '../primitives/pane-legend.js';
import type { TradingSettings } from '../core/trading-controller.js';
/**
 * Tabs of the settings dialog. Five groups, chosen so a trader finds a setting
 * without hunting: what the instrument is painted with, what the header reads
 * out, what the two axes do, what the surface around the data looks like, and
 * what the trade layer draws.
 */
export type ChartSettingsTabId = 'price' | 'readout' | 'axes' | 'appearance' | 'trading';
/**
 * Two colours on one labelled row, with an optional switch in front of them:
 *
 *     [x] Borders   [up] [down]
 *
 * `key` identifies the row and is not itself a value. The value keys are
 * `up.key`, `down.key` and `enabled.key`, each an ordinary flat key of
 * `ChartSettingsValues`, so a host patches this row exactly the way it patches
 * a plain colour and nothing about read/apply has to know the widget exists.
 *
 * `enabled` is absent when the pair has no visibility flag behind it (a candle
 * body is always drawn), which is the difference between a row whose checkbox
 * does something and one whose checkbox would be a lie.
 *
 * It takes `visibleWhen` and `activeWhen`, and a condition that reads any of
 * its three value keys reads the pair. It takes no `inline`: the row already
 * holds a switch and two swatches, so it always stands on its own.
 */
export interface ChartSettingsColorPairInput extends Omit<IndicatorInputPresentation, 'inline'> {
    key: string;
    type: 'colorPair';
    label: string;
    group?: string;
    /** Help text for the row, on the same terms as `IndicatorInput['tooltip']`. */
    tooltip?: string;
    enabled?: {
        key: string;
        default: boolean;
    };
    up: {
        key: string;
        label: string;
        default: string;
    };
    down: {
        key: string;
        label: string;
        default: string;
    };
}
/** Everything a host may be handed in `ChartSettingsTab.inputs`. */
export type ChartSettingsInput = IndicatorInput | ChartSettingsColorPairInput;
export interface ChartSettingsTab {
    id: ChartSettingsTabId;
    label: string;
    /** Controls in display order; `input.group` names the sub-heading. */
    inputs: ChartSettingsInput[];
}
export type ChartSettingsValue = string | number | boolean;
/** Flat, JSON-safe snapshot of every control, keyed by the schema's dotted key. */
export type ChartSettingsValues = Record<string, ChartSettingsValue>;
/**
 * The settings slice of a saved chart state. It is declared here rather than on
 * `ChartState` so this module owns its own persistence: `chart.getState()`
 * returns a `ChartState & ChartSettingsState`, which is still a `ChartState` to
 * every existing consumer, and `restoreState` reads it back.
 *
 * `events` stays in the saved state although the dialog no longer offers the
 * switches: the chart still owns `setEventOptions`, a host that feeds its own
 * corporate actions still sets them, and dropping the field would throw that
 * host's saved layout away.
 */
export interface ChartSettingsState {
    navigation?: Partial<ChartNavigationOptions>;
    canvas?: CanvasOptions;
    statusLine?: LegendStatusLineOptions;
    watermark?: ChartWatermarkOptions;
    trading?: TradingSettings;
    events?: ChartEventOptions;
    /**
     * The axis-strip switches. Only the switches: `AxisChromeOptions.clock` is a
     * callback, which no JSON survives, and a host that supplied one supplies it
     * again when it builds the chart.
     */
    axisChrome?: Pick<AxisChromeOptions, 'sessionClock' | 'barCountdown'>;
}
/**
 * Zones offered by the timezone control, roughly east to west so the list reads
 * like a trading day. IANA names, never fixed offsets: an offset is silently
 * wrong for half the year anywhere that observes DST. A host wanting a longer
 * list can render its own control and call `chart.setTimezone` directly; this is
 * the set a settings dialog can show without a search field: the zone of each
 * large exchange, and one for every other offset a trader is likely to sit in.
 */
export declare const CHART_TIMEZONES: readonly string[];
/**
 * The settings dialog, described. Takes the chart because the Price tab depends
 * on the primary series type (a candle has borders, a line has a dash), because
 * the colour defaults come from the live theme, and because the timezone list
 * has to include whatever zone the chart is already in.
 */
export declare function chartSettingsSchema(chart: Chart): ChartSettingsTab[];
/** Current value of every control in the schema, keyed the same way. */
export declare function readChartSettings(chart: Chart): ChartSettingsValues;
/**
 * Apply a patch produced by the dialog. Only the keys present are written, so a
 * single changed control is a one-key object; unknown keys are ignored, which is
 * what lets a state saved by a newer build restore into an older one.
 */
export declare function applyChartSettings(chart: Chart, patch: Readonly<Partial<ChartSettingsValues>>): void;
