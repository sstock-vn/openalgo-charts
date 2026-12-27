/**
 * Chart linking groups: a grid of charts that behaves as one workspace.
 *
 * Headless, in the spirit of `ComparisonController` and `ReplayController`. It
 * ships no DOM, so the host draws its own link badge / colour chips and decides
 * which charts belong to which group.
 *
 * Each channel switches independently because a user routinely
 * wants one without the others (mirror the cursor across four timeframes but
 * keep each zoom; or slave every chart's symbol but let each keep its own
 * window):
 *
 * - **crosshair**: hovering one chart marks the same instant on the others.
 * - **viewport**: panning or zooming one moves the others to the same window.
 * - **symbol**: changing the instrument on one changes it on the others.
 * - **interval**: changing a timeframe asks each following host to adopt it.
 * - **chartType**: changing the chart style (candles, bars, a line) asks each
 *   following host to adopt it, the same way. Colours, scales and the status
 *   line are appearance, not chart type: a user linking candles to candles
 *   may well want each chart's own colours.
 * - **appearance**: visual settings pass through a structural host adapter.
 * - **drawings**: the group decides which charts share drawings, and the draw
 *   tier moves them, only between charts on the same instrument. See `./drawings`.
 *
 * Four decisions carry the design.
 *
 * 1. **Everything crosses a chart boundary as a time, never as a logical
 *    index.** See `./align`. This is the whole difficulty of the feature: the
 *    naive version works perfectly on two charts of the same symbol and
 *    interval, which is how it would ship broken.
 *
 * 2. **A follower's crosshair is a primitive, not the chart's own crosshair.**
 *    The engine's crosshair belongs to the pointer inside that chart; a linked
 *    one is a second, weaker mark that must not fight it. See `./crosshair`.
 *
 * 3. **One re-entrancy guard covers every channel.** A syncs B, B echoes
 *    back to A, and the pair either oscillates forever or blows the stack. Any
 *    member event that arrives *while the group is broadcasting* is an echo of
 *    that broadcast by definition (a human cannot pan two charts in one call
 *    stack), so it is dropped. The guard is deliberately group-wide rather than
 *    per channel: a symbol change that reloads data can move a viewport, and
 *    that second-order echo is the same bug wearing a different hat.
 *
 * 4. **The group never keeps a destroyed chart alive.** `Chart.destroy` sets
 *    `isDestroyed` and emits `'destroy'`, so a member is released the moment it
 *    dies rather than at the next channel event. A `LinkChart` that is not a
 *    `Chart` may report neither, so members are also probed by pane count
 *    before every use (the price pane can never be removed by any other route) and
 *    dropped on the spot, which matters because `addPrimitive` on a destroyed
 *    chart would resurrect a pane.
 *
 * The host owns instrument selection and loading. It tells the group a selection changed (by
 * emitting `'symbol'` on the chart's own event bus, or by calling `setSymbol`),
 * and it supplies the per-member `onSymbol` callback that actually loads the
 * new instrument's bars. A member without `onSymbol` broadcasts symbol changes
 * but never receives them, which is how a host pins one chart of a grid.
 */
import type { IPrimitive } from '../primitives/primitive.js';
import type { LogicalRange } from '../scale/time-scale.js';
import { type LinkDataLayer, type LinkMissingPolicy } from './align.js';
import { type LinkAppearanceAdapter } from './appearance.js';
import type { LinkDrawingsAdapter } from './drawings.js';
/**
 * The slice of the chart a link group drives. `Chart` satisfies it; declaring
 * it structurally keeps the group testable against a stub, which is the only
 * practical way to prove the feedback guard (the engine's own programmatic
 * setters do not echo today, and the guard exists for the day they do and for
 * the host callbacks that echo right now).
 */
export interface LinkChart {
    on(event: string, cb: (payload: unknown) => void): () => void;
    getVisibleLogicalRange(): LogicalRange;
    setVisibleLogicalRange(range: LogicalRange): void;
    readonly dataLayer: LinkDataLayer;
    /**
     * Set by `Chart`. Optional so the group stays testable against a stub and
     * usable by a host wrapping something that is not a `Chart`, but when it is
     * there it is the answer: an empty pane list is only ever an inference.
     */
    readonly isDestroyed?: boolean;
    /** Only the count is read: the fallback destruction probe. See `alive`. */
    panes(): readonly unknown[];
    addPrimitive(primitive: IPrimitive, paneIndex?: number): void;
    removePrimitive(primitive: IPrimitive): void;
    /** Optional readout support alongside the group's vertical marker. */
    setLinkedCrosshairIndex?(index: number | null): void;
}
export interface LinkOptions {
    /** Mirror the hovered instant onto every other member. Default true. */
    crosshair?: boolean;
    /** Mirror pan and zoom as a wall-clock window. Default true. */
    viewport?: boolean;
    /** Mirror the instrument, via each member's `onSymbol`. Default false. */
    symbol?: boolean;
    /** Mirror the timeframe, via each member's `onInterval`. Default false. */
    interval?: boolean;
    /** Mirror the chart type (candles, bars, a line), via each member's `onChartType`. Default false. */
    chartType?: boolean;
    /** Copy visual chart settings through each member's adapter. Default false. */
    appearance?: boolean;
    /**
     * Share drawings through each member's `drawings` adapter. Default false.
     * Only charts on the same instrument share, and only what is drawn while it
     * is on: see `LinkDrawingsAdapter` for the whole rule.
     */
    drawings?: boolean;
    /** What a follower does with an instant it has no bar for. Default 'nearest'. */
    whenMissing?: LinkMissingPolicy;
}
export interface LinkMemberOptions {
    /** Visual settings only; no instrument, timeframe, study or trading state is copied. */
    appearance?: LinkAppearanceAdapter;
    /** The instrument this chart is showing right now, if the host tracks one. */
    symbol?: string;
    /**
     * Load `symbol` into this chart. The group calls it; the host does the work
     * (fetch bars, `series.setData`). Omit to make the member symbol-read-only:
     * it still broadcasts its own changes, it just never follows anyone else's.
     */
    onSymbol?: (symbol: string, chart: LinkChart) => void;
    /** The interval this chart is showing, if the host tracks one. */
    interval?: string;
    /** Apply the interval synchronously; return false to refuse an unsupported token. */
    onInterval?: (interval: string, chart: LinkChart) => boolean | void;
    /** The chart type this chart is showing (a registered chart type id), if the host tracks one. */
    chartType?: string;
    /**
     * Show `chartType` on this chart. Return false to refuse one it cannot draw,
     * which leaves the member on its own type and asks again on the next change.
     * Omit to keep this chart's type out of the group's reach.
     */
    onChartType?: (chartType: string, chart: LinkChart) => boolean | void;
    /** This chart's side of drawing sharing. Without one it never shares drawings. */
    drawings?: LinkDrawingsAdapter;
}
/** Every option resolved, as `options()` reports them. */
export type ResolvedLinkOptions = Required<LinkOptions>;
export declare class LinkGroup {
    private readonly _members;
    private _options;
    /** True while the group is applying a change to followers. See decision 3. */
    private _broadcasting;
    private _symbol;
    /** The latest selection on each token channel, kept even while that channel is off. */
    private readonly _tokens;
    private _destroyed;
    constructor(options?: LinkOptions);
    options(): ResolvedLinkOptions;
    /**
     * Flip switches at runtime. Turning `crosshair` off clears the linked lines
     * immediately rather than leaving the last one frozen on every follower;
     * turning `symbol` on makes the group agree on the instrument it already
     * knows, because a switch that only takes effect on the *next* change would
     * leave a linked grid visibly unlinked.
     *
     * `interval` and `chartType` converge the same way, on the latest selection.
     * Turning `drawings` on joins every member that has an adapter, and turning
     * it off makes each leave.
     *
     * `viewport` has no equivalent convergence: nothing in the group says which
     * member's window the others should have adopted, so it takes effect on the
     * next pan or zoom.
     */
    setOptions(patch: LinkOptions): void;
    members(): readonly LinkChart[];
    has(chart: LinkChart): boolean;
    /** The instrument the group has agreed on, or null if nobody declared one. */
    symbol(): string | null;
    /** Latest interval selected by a member, even while interval linking is off. */
    interval(): string | null;
    /** Latest chart type selected by a member, even while chart type linking is off. */
    chartType(): string | null;
    /**
     * The member's own logical index its linked crosshair is marking, or null
     * when it is showing none (it is the chart being hovered, the leader's
     * instant falls outside its coverage, or crosshair sync is off).
     *
     * A host wanting the linked bar's OHLC reads it back with
     * `chart.dataLayer.indexToTime(...)`, the same way a native crosshair readout
     * does.
     */
    crosshairIndex(chart: LinkChart): number | null;
    /**
     * Put a chart in the group. Adding one twice updates its member options
     * instead of double-subscribing.
     *
     * A member joining a group that already has a symbol adopts it (when symbol
     * sync is on and it can follow), because joining a linked workspace is
     * exactly the moment a user expects the new chart to fall in line. The same
     * holds for the interval and the chart type, and a member joining while
     * drawings are shared joins the sharing.
     */
    add(chart: LinkChart, member?: LinkMemberOptions): void;
    /** Take a chart out of the group. Safe to call twice, and after `destroy`. */
    remove(chart: LinkChart): void;
    /**
     * The host reporting an instrument change on one member: the imperative twin
     * of emitting `'symbol'` on that chart's event bus. Records it and, when
     * symbol sync is on, loads it into every other member that can follow.
     */
    setSymbol(chart: LinkChart, symbol: string): void;
    /** Report a host-owned interval selection; followers opt in through `onInterval`. */
    setInterval(chart: LinkChart, interval: string): void;
    /**
     * Report a host-owned chart type selection: the imperative twin of emitting
     * `'chartType'` on that chart's event bus. Followers opt in through `onChartType`.
     */
    setChartType(chart: LinkChart, chartType: string): void;
    /** Report an appearance edit. `style:change` does this automatically for settings patches. */
    syncAppearance(chart: LinkChart): void;
    /** Unlink everything: no listeners, no linked crosshairs, no references. */
    destroy(): void;
    private _onCrosshair;
    private _onViewport;
    private _onSymbolEvent;
    private _applySymbol;
    /** Push the group's agreed symbol onto everyone who is not already on it. */
    private _convergeSymbol;
    private _report;
    private _applyToken;
    private _followToken;
    private _convergeToken;
    /** Join or leave drawing sharing, each at most once in a row. See `LinkDrawingsAdapter`. */
    private _share;
    /**
     * Run `apply` on every member except the originator, exactly once, with the
     * echo guard held. `onLeader` (optional) runs on the originator itself.
     *
     * Re-entrant calls return without doing anything, which is what breaks the
     * A -> B -> A loop: the inner call is always an echo of the outer one.
     */
    private _broadcast;
    /** Drop destroyed members, releasing the group's reference to them. */
    private _prune;
    private _find;
    private _release;
    /**
     * Point this member's linked crosshair at one of its own bars (or clear it),
     * keeping one primitive per pane so the line spans price, volume and
     * indicator panes the way the native global crosshair does.
     */
    private _setCrosshair;
    private _detachCrosshairs;
}
/** Create a link group. `group.add(chart)` puts a chart in it. */
export declare function createLinkGroup(options?: LinkOptions): LinkGroup;
