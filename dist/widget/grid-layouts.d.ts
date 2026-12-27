/**
 * The chart grid's layouts: every arrangement `setPreset` and the grid bar's
 * picker offer, from one chart to sixteen.
 *
 * A layout is data, not code: its rows and columns, one slot per chart with
 * the spans the workspace schema already carries, and the track weights it
 * starts with. The grid builds from the slots, the picker draws its tiles
 * from the same slots, and a saved desk records the id, so a layout added
 * here needs no code anywhere else.
 *
 * Every layout stays inside what a workspace document accepts: at most four
 * tracks a side (the document takes eight; a picker tile reads to four) and
 * sixteen charts. Slots are listed in reading order, by row and then column,
 * which is the order `cells()` promises.
 */
/**
 * The uniform layouts, rows by columns: every chart one cell, no spans. The
 * first six are the ones 2.5.9 shipped.
 */
export type ChartGridPreset = '1x1' | '1x2' | '1x3' | '2x1' | '3x1' | '2x2' | '1x4' | '4x1' | '2x3' | '3x2' | '2x4' | '4x2' | '3x3' | '3x4' | '4x3' | '4x4';
/**
 * The uneven layouts, named for where the large chart sits and how many
 * charts share the rest: `left-3` is a large chart on the left with three
 * stacked beside it, `corner-5` a large chart in the top left corner with
 * five around it on a three by three grid.
 */
export type ChartGridUnevenLayout = 'left-2' | 'right-2' | 'top-2' | 'bottom-2' | 'left-3' | 'top-3' | 'left-4' | 'top-4' | 'corner-5' | 'corner-7';
/** Any layout the grid can take: a uniform preset or an uneven layout. */
export type ChartGridLayoutId = ChartGridPreset | ChartGridUnevenLayout;
/** One chart's place in a layout, in the workspace schema's own terms. */
export interface ChartGridLayoutSlot {
    readonly row: number;
    readonly column: number;
    readonly rowSpan: number;
    readonly columnSpan: number;
}
export interface ChartGridLayoutSpec {
    readonly rows: number;
    readonly columns: number;
    /** One slot per chart, in reading order. */
    readonly slots: readonly ChartGridLayoutSlot[];
    /** The weights the tracks start with; a splitter changes them afterwards. */
    readonly rowWeights: readonly number[];
    readonly columnWeights: readonly number[];
}
/** Rows and columns of each uniform preset. The first six keep their 2.5.9 order. */
export declare const CHART_GRID_PRESETS: Readonly<Record<ChartGridPreset, readonly [rows: number, columns: number]>>;
/**
 * Every layout, in the order the grid bar's picker lists them: by the number
 * of charts, and within one count the uniform ones first.
 */
export declare const CHART_GRID_LAYOUTS: Readonly<Record<ChartGridLayoutId, ChartGridLayoutSpec>>;
/** Whether `id` names a layout, read without trusting the prototype chain. */
export declare function isChartGridLayout(id: unknown): id is ChartGridLayoutId;
/**
 * The slot the active chart takes when a layout is chosen: the largest one, the
 * first in reading order among equals. -1 for a uniform layout, where every
 * chart simply keeps its reading order.
 */
export declare function focusSlot(spec: ChartGridLayoutSpec): number;
