/**
 * Pane legend (ARCHITECTURE.md §8): the row at the top-left
 * of a pane: a color swatch, the source's name, its parameters, the value under
 * the crosshair, and inline action buttons before the changing readings.
 *
 * Drawn on the canvas rather than in the DOM, like `BuySellButtons` and
 * `DomLadder`, so it composites into screenshots and costs no DOM per pane.
 * Buttons hit-test as `${id}::close`, `${id}::hide`, and `${id}::settings`, so
 * the host routes them through the same `subscribeClick` path as order pills.
 *
 * Rows stack: several legends on one pane offset each other vertically, which
 * the host does by giving each a `row` index.
 *
 * This row is also the chart's status line, so `statusLine` carries the
 * per-field switches a settings dialog expects (logo, title, market status,
 * chart values, bar change, volume, last day change, background). Every switch
 * defaults to the behaviour that predates it, so a caller that passes none sees
 * the row it always saw. Fields the primitive cannot compute (a logo bitmap,
 * whether the market is open, the change since yesterday's close) arrive
 * through `status`; with no source they draw nothing at all rather than a
 * placeholder.
 */
import type { IPrimitive, PrimitiveHost, PrimitiveRenderContext, PrimitiveHit, ZOrder } from './primitive.js';
export type PaneLegendAction = 'hide' | 'settings' | 'source' | 'up' | 'down' | 'collapse' | 'maximize' | 'close';
/**
 * One reading on a legend row. Multi-plot sources show one per plot, each in
 * that plot's own color (an MA ribbon's four averages, MACD's three lines):
 * a single string in a single color cannot say which number is which.
 */
export interface LegendValue {
    /** Dimmed prefix, e.g. `O` / `H` / `Vol`. */
    label?: string;
    text: string;
    /** Defaults to the row's `valueColor`, then `color`, then the theme text. */
    color?: string;
    /**
     * Which status-line switch owns this reading. Untagged readings are the
     * source's own last value, governed by `statusLine.lastValueLabel`.
     */
    field?: LegendField;
    /** Higher values retain this whole reading on narrow rows. Series readings default to 1; status metadata ranks lower. */
    priority?: number;
}
/**
 * Status-line groups a host can feed and switch off independently. The legend
 * never derives these: it tags what the host hands it, so one switch hides one
 * group and leaves the rest of the row alone.
 */
export type LegendField = 'ohlc' | 'change' | 'volume' | 'openInterest';
/**
 * Which name the title shows. `description` and `ticker` come from `status`;
 * with neither supplied the title falls back to `title`, which always exists.
 */
export type LegendTitleMode = 'symbol' | 'description' | 'ticker';
/**
 * The parts of the status line the primitive has no way to know. The host
 * supplies what it has; anything missing is simply not drawn.
 */
export interface LegendStatusData {
    /** Already-decoded logo (an `<img>`, an `ImageBitmap`, a canvas). */
    logo?: CanvasImageSource;
    /** Long name for `titleMode: 'description'`, e.g. `Apple Inc.`. */
    description?: string;
    /** Exchange ticker for `titleMode: 'ticker'`, e.g. `NASDAQ:AAPL`. */
    ticker?: string;
    /** Session state, e.g. `{ text: 'Market open', color: '#26a69a' }`. */
    marketStatus?: LegendValue;
    /** Change against the previous close, e.g. `{ text: '+1.20 (+0.75%)' }`. */
    lastDayChange?: LegendValue;
}
/**
 * A snapshot, or a getter the legend calls each frame, so live fields (market
 * status, day change) can change without the host patching options at tick
 * speed. Returning `null` means "nothing to show".
 */
export type LegendStatusSource = LegendStatusData | (() => LegendStatusData | null);
/**
 * Per-field switches for the status line. Existing reading fields default to
 * on; open interest and the background plate default to off. A missing reading
 * draws nothing whether its switch is on or off.
 */
export interface LegendStatusLineOptions {
    /** Symbol logo, when `status` supplies one. */
    logo?: boolean;
    /** The bold name. Also the "name label" switch for an indicator row. */
    title?: boolean;
    /** Which name the title shows. Default `symbol`. */
    titleMode?: LegendTitleMode;
    /** Session state from `status.marketStatus`. */
    marketStatus?: boolean;
    /** The OHLC readout: readings tagged `field: 'ohlc'`. */
    chartValues?: boolean;
    /** Change over the hovered bar: readings tagged `field: 'change'`. */
    barChange?: boolean;
    /** Readings tagged `field: 'volume'`. */
    volume?: boolean;
    /** Readings tagged `field: 'openInterest'`. Off by default. */
    openInterest?: boolean;
    /** Change since the previous close, from `status.lastDayChange`. */
    lastDayChange?: boolean;
    /**
     * The source's own reading (untagged values). This is the scales-and-lines
     * "last value label" control, which lands here because the legend is what
     * draws that number on this row.
     */
    lastValueLabel?: boolean;
    /**
     * Plate behind the row's text, for legibility over candles. Off by default:
     * the row has never had one, and turning it on is a deliberate choice.
     */
    background?: boolean;
    /** Plate opacity, 0..1. Default 0.8, matching the hover plate. */
    backgroundOpacity?: number;
    /** Plate color. Defaults to the theme background. */
    backgroundColor?: string;
}
export interface PaneLegendOptions {
    /** Explicit false suppresses OI without discarding its saved switch. Set by an owning chart. */
    hasOpenInterest?: boolean;
    /** Stable id; buttons hit-test as `${id}::close` etc. */
    id: string;
    /** Bold source name, e.g. `RSI`. */
    title: string;
    /** Dimmed parameter summary after the title, e.g. `14 close`. */
    params?: string;
    /** Swatch color; omitted draws no swatch. */
    color?: string;
    /**
     * Color for the live value. Defaults to `color`, then the theme's text, so a
     * row can tint its reading (an up/down change) without being forced to show a
     * swatch in that same color.
     */
    valueColor?: string;
    /** Vertical slot on the pane (0 = topmost). */
    row?: number;
    /**
     * Which inline action buttons to draw, left to right. Each hit-tests as
     * `${id}::<action>`:
     *  - `up` / `down`: move this pane one slot (`::up` / `::down`)
     *  - `hide`: toggle visibility (`::hide`)
     *  - `settings`: open this source's settings (`::settings`)
     *  - `source`: show the code this source was written from (`::source`)
     *  - `collapse`: fold this pane to a header strip, or open it again (`::collapse`)
     *  - `maximize`: expand this pane to fill the chart (`::maximize`)
     *  - `close`: remove the source, and its pane if it empties (`::close`)
     *
     * When only some actions fit, the end of this list stays visible.
     * Defaults to `['hide', 'settings', 'close']`. A chart drawing a study's row
     * adds the pane's own controls to it: on the first row of a pane other than
     * the price pane it puts `up`, `down`, `collapse` and `maximize` before
     * `close` (last when the row has none), and it leaves out `close` or
     * `settings` where the study's policy refuses them.
     */
    actions?: readonly PaneLegendAction[];
    /** Rendered as hidden (dimmed, eye hollow). */
    hidden?: boolean;
    /** False removes this row and its hit areas. Independent of the dimmed study visibility state. */
    visible?: boolean;
    /** Rendered as maximized (the maximize glyph becomes restore). */
    maximized?: boolean;
    /** Rendered as collapsed (the collapse glyph points the other way). */
    collapsed?: boolean;
    /** Text size in media px. Default 11. */
    font?: number;
    /**
     * Square side of one action button in media px. Default 16.
     *
     * The row grows to hold it, so raising this moves every legend row below it
     * down by the same amount and nothing overlaps. It is a chart-wide setting
     * for that reason: two legends on one pane with different button sizes would
     * stack against different row heights and collide.
     */
    iconSize?: number;
    /** Left inset from the plot edge in media px. Default 8. */
    left?: number;
    /** Top inset in media px. Default 6. */
    top?: number;
    /** Per-field status-line switches. Patching merges field by field. */
    statusLine?: LegendStatusLineOptions;
    /** Host-supplied status-line data (logo, names, market state, day change). */
    status?: LegendStatusSource;
}
/**
 * The row's height in media px: the default, or whatever the buttons need.
 *
 * Both the stacking offset and the hit box are measured from this, so a taller
 * row moves the rows below it instead of drawing through them.
 */
export declare function paneLegendRowHeight(o: {
    iconSize?: number | undefined;
}): number;
/**
 * Action icons as vector strokes rather than text glyphs: the maximize square,
 * the trash can and the arrows render inconsistently (or as emoji) across
 * platforms and font stacks, and a stroked path stays crisp at any DPR.
 */
export declare function drawGlyph(ctx: CanvasRenderingContext2D, action: PaneLegendAction, cx: number, cy: number, btn: number, dpr: number, o: Pick<PaneLegendOptions, 'hidden' | 'collapsed' | 'maximized'>): void;
export declare class PaneLegend implements IPrimitive {
    private _opts;
    private _host;
    private _values;
    /** Button geometry from the last draw, in media px, for hit-testing. */
    private _buttons;
    /** Right edge of the drawn row, in media px. */
    private _width;
    private _plotWidth;
    private _plotHeight;
    private _suppressed;
    constructor(opts: PaneLegendOptions);
    attached(host: PrimitiveHost): void;
    detached(): void;
    zOrder(): ZOrder;
    autoscaleInfo(): null;
    /** @internal Chart display policy, kept separate from the row's own options. */
    setSuppressed(on: boolean): void;
    private _clearGeometry;
    /** A single live reading after the params (typically crosshair-driven). */
    setValue(text: string, color?: string): void;
    /** One reading per plot, each in its own color. */
    setValues(values: readonly LegendValue[]): void;
    setOptions(patch: Partial<PaneLegendOptions>): void;
    /** Resolve the host's status data for this frame; `{}` when it has none. */
    private _status;
    options(): PaneLegendOptions;
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
    hitTest(x: number, y: number): PrimitiveHit | null;
}
