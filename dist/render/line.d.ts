/**
 * Line-family renderers (ARCHITECTURE.md §6, §6A): line, line+markers, step,
 * area, baseline, HLC-area. Pure point geometry is split out for unit testing.
 */
import type { Bar } from '../model/bar.js';
import type { SeriesStyle } from './series-style.js';
export interface LineDrawItem {
    x: number;
    bar: Bar;
    /** Set on a neighbour beyond the view: the x of the plot edge it lies past (DrawItem.edgeX). */
    edgeX?: number;
}
export interface Pt {
    x: number;
    y: number;
}
/** Pure: project items to screen points using a value accessor (default close). */
export declare function valuePoints(items: readonly LineDrawItem[], toY: (value: number) => number, value?: (b: Bar) => number): Pt[];
/** Pure: expand a value polyline into a step (HV) polyline. */
export declare function stepPoints(pts: readonly Pt[]): Pt[];
/**
 * A polyline in media px, as two coordinate arrays and a count.
 *
 * The renderers below run for every line series (every indicator plot among
 * them) on every frame of a pan, and they used to build a `{ x, y }` object
 * per bar each time, twice for a step line and twice again under an area:
 * garbage by the next frame. They fill these in place instead. A renderer
 * runs start to end without yielding, so one set serves every series; each
 * is filled and read within one renderer, and a renderer that calls
 * `drawLine` is done with the line's points before it does.
 *
 * Both arrays hold a value at every index below `n` (they may run longer,
 * with a wider frame's leftovers), so a read under `n` carries `!`.
 */
export interface Polyline {
    xs: number[];
    ys: number[];
    /** First point to draw: `trimToView` can drop a leg that lies wholly past the view. */
    s: number;
    n: number;
    /**
     * Where a leg in from beyond the view ends (the first bar in view, or the
     * corner under it on a step whose first bar is a gap), and where the bars
     * in view end before a leg out to beyond it: -1 when there is none. A
     * dashed stroke keeps those legs off the bars' own path (strokePolyline).
     */
    a: number;
    b: number;
}
export declare const polyline: () => Polyline;
/** Which bar value a polyline follows. */
export declare const CLOSE = 0, HIGH = 1, LOW = 2;
/** `valuePoints`, written into `line`: the same x and y for each item, in order. */
export declare function project(line: Polyline, items: readonly LineDrawItem[], toY: (value: number) => number, field: number): void;
/** `stepPoints`, written into `out`: 2n - 1 points, the horizontal leg of each step first. */
export declare function projectSteps(src: Polyline, out: Polyline): void;
/** Media px past the plot edge a cut segment still runs, on top of its line width: past any cap or join. */
export declare const EDGE_PAD = 8;
/**
 * The length of one repeat of a dash list given in device px, as a 2D context
 * reads it (an odd list is repeated to make it even), in media px; 0 for solid.
 */
export declare function dashPeriod(dash: readonly number[], dpr: number): number;
/**
 * Cut the segments that join `items`' first and last point to a neighbour
 * beyond the view (`edgeX`) at the plot edge, `pad` media px out, in place.
 *
 * Uncut, that segment runs to a bar that can be millions of pixels off
 * screen. The GPU backend walked a dashed one in script and built a quad for
 * every dash of it, on every frame (a level with its bars a session either
 * side took a fifth of a second a frame), and a 2D context or an exported
 * document was left to cope with coordinates that far out. The cut is on the
 * segment itself, in screen space, so the visible part neither bends (a log
 * scale is not linear in price) nor moves.
 *
 * `period` (media px, 0 for solid) keeps the dash phase where it was before
 * the neighbours were drawn at all: the path starts a whole number of periods
 * back from the first bar in view, so every dash from that bar on lands where
 * it always did and only the segment out to the edge is new. That start may
 * lie a little past the cut, or past a neighbour that was already near,
 * always further from the plot. A step's leading leg is horizontal at the
 * neighbour's level and then vertical at the first bar, and both count.
 *
 * A leg with no value at either end (a study's plot stores a bar without one
 * as NaN) is dropped as well, and its outer point emptied: a gap is never
 * bridged, and an area, baseline or band fill would otherwise shade from the
 * plot edge to the first value, or across the gap to the next one. A step
 * still holds its level up to a bar that is a gap, as it does in view.
 */
export declare function trimToView(line: Polyline, items: readonly LineDrawItem[], step: boolean, period: number, pad: number): void;
/** The dash pattern of a named line style in device px: the one table series lines, study drawings and drawing tools share (not the grid's). */
export declare function dashFor(lineStyle: SeriesStyle['lineStyle'], dpr: number): number[];
/**
 * Per-point colours aligned to the polyline drawn for `items`, or undefined
 * when not one point carries its own. Undefined is the fast path every
 * ordinary series takes: `strokePolyline` then walks the whole line into a
 * single stroke, as before.
 */
export declare function pointColors(items: readonly LineDrawItem[], step: boolean): (string | undefined)[] | undefined;
export declare function drawLine(ctx: CanvasRenderingContext2D, items: readonly LineDrawItem[], toY: (v: number) => number, dpr: number, style: SeriesStyle): void;
export declare function drawArea(ctx: CanvasRenderingContext2D, items: readonly LineDrawItem[], toY: (v: number) => number, dpr: number, plotHeight: number, style: SeriesStyle): void;
export declare function drawBaseline(ctx: CanvasRenderingContext2D, items: readonly LineDrawItem[], toY: (v: number) => number, dpr: number, style: SeriesStyle): void;
/**
 * The HLC area band when the style sets no `areaTopColor`. It is its own
 * colour on every theme, not the theme's area colour, so a settings dialog
 * shows it as the default to report what is drawn.
 */
export declare const HLC_AREA_BAND_COLOR = "rgba(79,140,255,0.15)";
export declare function drawHlcArea(ctx: CanvasRenderingContext2D, items: readonly LineDrawItem[], toY: (v: number) => number, dpr: number, style: SeriesStyle): void;
