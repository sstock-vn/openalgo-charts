/**
 * Tier-2 contract: indicators whose data is **not** derived from the chart's
 * OHLCV: cumulative volume delta, PCR, an external analytics
 * feed. Where a Tier-1 descriptor is a pure `calc(bars, settings)`, a Tier-2
 * descriptor owns a fetch / subscribe / merge lifecycle and its own series.
 *
 * `createTier2Indicator` wraps that lifecycle into an ordinary
 * `IndicatorDescriptor`, so the chart runtime, the settings model, panes,
 * levels, and removal all work identically: there is no second runtime.
 *
 * The alignment rule is deliberate and worth knowing: external points carry
 * their own timestamps, which rarely match bar times. Each bar takes the most
 * recent external point **at or before** that bar's time (last-known-value,
 * never interpolated and never forward-looking), and bars before the first
 * point are `null`.
 */
import type { Bar, IndicatorBarsRequest, ChartDataContext, IndicatorCalcContext, IndicatorDescriptor, IndicatorPlot, IndicatorInput, IndicatorLevel, IndicatorRequestState, IndicatorSettings, IndicatorStore, IndicatorValues } from '../index.js';
/** One external observation: a timestamp plus a value per plot key. */
export interface Tier2Point {
    /** UTC seconds. */
    time: number;
    values: Readonly<Record<string, number | null>>;
}
export interface Tier2Context {
    /** Host identity when supplied. Indicator settings remain independent. */
    dataContext?: Readonly<ChartDataContext>;
    /** Native source, provider and external-data revisions, when supplied. */
    requestState?: Readonly<IndicatorRequestState>;
    /** Inclusive availability cutoff during opted-in native timed replay. */
    asOf?: number;
    /** Cancelled when this request is obsolete or the instance is removed. */
    signal?: AbortSignal;
    settings: Readonly<IndicatorSettings>;
    /** The chart's current source bars: use for the requested time window. */
    bars: readonly Bar[];
    /** UTC seconds of the first and last source bar (0 when there are none). */
    from: number;
    to: number;
    /**
     * The host's bar provider, when the runtime supplies one, so a `fetch` that
     * needs another instrument's candles asks the host rather than carrying its
     * own transport and credentials. Rejects when the host registered none. A
     * request that names no `variant` is sent in the chart's session and
     * adjustment (see `inheritedDataVariant`); naming one, `{}` included, wins.
     */
    requestBars?(request: IndicatorBarsRequest): Promise<readonly Bar[]>;
}
export interface Tier2Descriptor {
    id: string;
    name: string;
    category?: string;
    placement: 'onchart' | 'pane';
    inputs: readonly IndicatorInput[];
    plots: readonly IndicatorPlot[];
    /**
     * External columns to align besides the plots, by key. A point may carry
     * more than what is drawn: a benchmark close that `calc` divides by, an
     * open-interest figure a ratio is built from. Anything not named here or in
     * `plots` is dropped at alignment.
     */
    series?: readonly string[];
    /**
     * Combine the aligned external columns with the chart's own bars. Without
     * it the aligned columns are the result, one per plot, exactly as before.
     * With it, `external` holds every plot and `series` key aligned onto the
     * bars (last-known-value, `null` before the first point), and the return is
     * what the plots draw: a relative strength, a beta, a spread. Pure in its
     * arguments, like any `calc`.
     */
    calc?(bars: readonly Bar[], external: IndicatorValues, settings: Readonly<IndicatorSettings>, store: IndicatorStore, ctx?: IndicatorCalcContext): IndicatorValues;
    /** A host/provider can explicitly decline data it cannot supply. */
    supports?(ctx: Tier2Context): boolean;
    /** Load the series for the current window. */
    fetch(ctx: Tier2Context): Promise<readonly Tier2Point[]>;
    /**
     * Opt into native timed replay. fetch must honor finite ctx.asOf, return the
     * values known then, and use point.time as availability time. Raw requestBars
     * does not supply historical value versions automatically. Native legacy
     * replay without an availability clock remains unsupported. Defaults false.
     */
    supportsReplay?: boolean;
    /**
     * Optional live subscription. Call `push` with each incoming point; return an
     * unsubscribe function.
     */
    subscribe?(ctx: Tier2Context, push: (point: Tier2Point) => void): () => void;
    /**
     * Settings keys that invalidate the fetched data when they change (symbol,
     * exchange, resolution). Changing anything else only re-runs alignment.
     */
    refetchOn?: readonly string[];
    levels?(settings: Readonly<IndicatorSettings>): readonly IndicatorLevel[];
    range?(settings: Readonly<IndicatorSettings>): {
        min: number;
        max: number;
    } | null;
}
/**
 * Wrap a Tier-2 descriptor as a normal `IndicatorDescriptor`.
 *
 * ```ts
 * export const POSITION_INDEX = createTier2Indicator({
 *   id: 'external-position-index', name: 'Position Index', placement: 'pane',
 *   inputs: [{ key: 'symbol', type: 'text', label: 'Symbol', default: '' }],
 *   plots: [{ key: 'position', type: 'line', title: 'Position' }],
 *   refetchOn: ['symbol'],
 *   fetch: async ({ settings, from, to }) => loadPositionIndex(settings.symbol, from, to),
 * });
 * registerIndicator(POSITION_INDEX);
 * ```
 */
export declare function createTier2Indicator(d: Tier2Descriptor): IndicatorDescriptor;
