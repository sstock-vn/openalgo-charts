/**
 * Measurement and positions: the measure box, the price and date ranges, the
 * forecast and the long and short position calculators. Measurers are tinted
 * by direction, so they read width, dash and opacity but not a colour.
 */
import type { DrawingTool } from './types.js';
/** What a measure box reports, for a host that writes its own label. */
export interface MeasureFacts {
    /** Price change from the first anchor to the second. */
    readonly change: number;
    /** That change in percent of the first anchor's price; 0 when it is 0. */
    readonly percent: number;
    /** Bars spanned, counted on the gapless axis. */
    readonly bars: number;
    /** Calendar seconds spanned. */
    readonly seconds: number;
    /** Volume traded over the span, when the pane has bars with volume. */
    readonly volume?: number;
}
export interface MeasureToolOptions {
    /**
     * The label's lines. `format` formats a price as the pane's axis does.
     * Default: change and percent, then bars and span, then volume.
     */
    labels?: (facts: MeasureFacts, format: (price: number) => string) => readonly string[];
}
/** The measure tool, with the host's label when it gives one. Register it under `measure` to replace the default. */
export declare function createMeasureTool(options?: MeasureToolOptions): DrawingTool;
export declare const MEASURE: DrawingTool;
/** How a position box is sized when it is dropped rather than dragged out (`createPositionTool`). */
export interface PositionToolOptions {
    /** Reward to risk: the target's distance from the entry over the stop's. Default 2. */
    ratio?: number;
    /** The stop's distance from the entry in px. Default 64. */
    riskPx?: number;
    /** The box's width in px. Default 150. */
    widthPx?: number;
    /**
     * The stop's distance in ticks of the pane's price step (`ExpandContext.
     * tickSize`) instead of `riskPx`; ignored where the pane declares no step.
     */
    ticks?: number;
}
export declare const LONG_POSITION: DrawingTool;
/**
 * A long (`long` true) or short position tool sized the host's way when it
 * is dropped with a click: `ratio` reward to risk, the stop `riskPx` from the
 * entry or `ticks` of the pane's price step, `widthPx` wide. Registered under
 * `long-position` or `short-position` it replaces the built-in; with no
 * options it is the built-in. Since 2.7.5.
 */
export declare function createPositionTool(id: string, name: string, long: boolean, opts?: PositionToolOptions): DrawingTool;
export declare const SHORT_POSITION: DrawingTool;
/**
 * Measurers. `measure` reports price *and* time together; these two constrain it
 * to one axis, which is what you want when the other one is noise: sizing a
 * retracement without caring how long it took, or counting bars to an event
 * without caring where price went.
 */
export declare const PRICE_RANGE: DrawingTool;
export declare const DATE_RANGE: DrawingTool;
/**
 * Position forecast: project a move from an anchor. Two anchors give the
 * projected leg; the shape extends the same slope past the target as a dashed
 * cone, so the drawing says "if this continues" rather than just marking a line.
 */
export declare const FORECAST: DrawingTool;
