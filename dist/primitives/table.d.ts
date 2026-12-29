/**
 * A grid overlay pinned to a corner of the pane rather than to bars.
 *
 * Seasonality heatmaps, performance summaries and signal scoreboards are all
 * the same shape: a small table of coloured cells that stays put while the
 * chart pans underneath. That makes this a screen-space primitive like the
 * watermark and the pane legend, not a series: it has no time anchor, takes no
 * part in autoscale, and survives a zoom untouched.
 */
import type { IPrimitive, PrimitiveHost, PrimitiveRenderContext, PrimitiveHit, ZOrder } from './primitive.js';
export type TablePosition = 'top-left' | 'top-center' | 'top-right' | 'middle-left' | 'middle-center' | 'middle-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
export interface TableCell {
    /** Explicit newlines form a block with 1.2em line spacing. */
    text: string;
    /** Plain-text hover detail. Newlines are preserved; a merged cell uses its anchor's tooltip. */
    tooltip?: string;
    /** Cell fill. Transparent when omitted, so the pane shows through. */
    bgColor?: string;
    /** Text colour. Derived from `bgColor` for contrast when omitted. */
    textColor?: string;
    align?: 'left' | 'center' | 'right';
    /** Overrides the table's `fontSize` for this cell, for a heading row. */
    fontSize?: number;
    bold?: boolean;
    italic?: boolean;
    /** CSS font-family list. Defaults to `system-ui, sans-serif`. */
    fontFamily?: string;
    /** Aligns the text block within the cell, with 4px edge padding. Defaults to middle. */
    verticalAlign?: 'top' | 'middle' | 'bottom';
    /** Positive safe integer, default 1. The top-left cell supplies a merged cell's content. */
    colSpan?: number;
    /** Positive safe integer, default 1. Spans stay inside the existing rectangular grid. */
    rowSpan?: number;
}
export interface ChartTableOptions {
    position: TablePosition;
    /** Gap from the pane edge, media px. */
    margin: number;
    /**
     * Column width in media px. A per-column array sizes each one separately.
     *
     * `'auto'` measures instead: every column takes the width of its own widest
     * cell at the size that cell will be drawn at. A grid whose cells are
     * sentences rather than numbers cannot be sized by a caller who has not
     * measured the text, and a fixed width there is a column of readings running
     * into the column beside it.
     */
    cellWidth: number | readonly number[] | 'auto';
    cellHeight: number;
    /**
     * Type size in media px, or `'auto'` to fit each cell: as large as its row
     * allows, shrunk until its text also fits its column. A stretched grid with
     * one long label would otherwise either clip that cell or be sized down as a
     * whole to suit it.
     */
    fontSize: number | 'auto';
    /** Grid line colour. Omit to draw no grid. */
    borderColor?: string;
    borderWidth: number;
    /** Outer frame, independent of cell borders. Omit to draw no frame. */
    frameColor?: string;
    /** Outer frame width in media px. Defaults to 1 when a frame color is supplied. */
    frameWidth?: number;
    /**
     * Table width as a percentage of the plot, 0 or omitted to size from
     * `cellWidth` instead. Column proportions are preserved, so a per-column
     * `cellWidth` array still controls the relative widths, and the percentage
     * only decides the total.
     */
    widthPercent?: number;
    /** Table height as a percentage of the plot, 0 or omitted to size from `cellHeight`. */
    heightPercent?: number;
    /**
     * Relative row heights, one per row, defaulting to 1. A separator row is the
     * reason this exists: stretched to fill a pane, an equal split makes a rule
     * between two sections as tall as the sections themselves.
     */
    rowWeights?: readonly number[];
    /** Backdrop behind the whole grid, drawn before the cells. */
    background?: string;
    /** Hit-test id, so a host can route clicks the way it does for other primitives. */
    id?: string;
}
export declare const DEFAULT_CHART_TABLE_OPTIONS: ChartTableOptions;
/** Top-left corner of the grid for a position keyword, in media px. */
export declare function tableOrigin(position: TablePosition, margin: number, w: number, h: number, plotW: number, plotH: number): {
    x: number;
    y: number;
};
export declare class ChartTable implements IPrimitive {
    private _rows;
    private _grid;
    private _opts;
    private _host;
    /** Last drawn rect in media px, for hit-testing without recomputing layout. */
    private _rect;
    private readonly _hitId;
    private _revision;
    private _hits;
    private _size;
    constructor(options?: Partial<ChartTableOptions>);
    attached(host: PrimitiveHost): void;
    detached(): void;
    zOrder(): ZOrder;
    options(): Readonly<ChartTableOptions>;
    setOptions(patch: Partial<ChartTableOptions>): void;
    /** Replace the grid atomically. Ragged rows share the maximum column count; covered cells are ignored. */
    setRows(rows: readonly (readonly TableCell[])[]): void;
    rows(): readonly (readonly TableCell[])[];
    private _clearHits;
    private _sameSize;
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
    private _drawTooltip;
    hitTest(x: number, y: number, rc?: PrimitiveRenderContext): PrimitiveHit | null;
}
