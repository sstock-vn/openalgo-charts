/**
 * The arithmetic of viewport anchors (`Drawing.space === 'viewport'`), shared
 * by the layer that paints them, the controller that moves them, and the
 * migration and clipboard that read them from outside. Pure: no registry, no
 * chart, so the migration can use it and stay pure too.
 *
 * A viewport anchor is a fraction of its pane's plot, so the only operations
 * are validation, the scaling to pixels, which needs nothing but the plot's
 * size, and keeping a drawing's box inside the plot, which needs the box.
 */
import type { Drawing, ScreenPoint, ViewportPoint } from './types.js';
/** The anchors a drawing carries in its own space: what decides whether it is complete. */
export declare const anchorCount: (d: Drawing) => number;
/**
 * A list of finite `{ x, y }` records as fresh objects, or null. Empty is
 * null as well: a drawing with no anchor can never be painted or grabbed.
 * Values outside 0..1 are kept as given: the layer paints the drawing with
 * its box moved inside the plot whatever its anchors say, so a value a host
 * set outside cannot hide it.
 */
export declare function readViewportPoints(value: unknown, max?: number): ViewportPoint[] | null;
/** An extent in plot px: what a pinned drawing covers, and so what must stay on screen. */
export interface PlotBox {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
}
/**
 * Anchors in plot px moved together, so the shape keeps its size, by as much
 * as it takes to bring `box` (the drawing's extent at those anchors) inside a
 * plot of `width` by `height`. It is the box and not the anchors that is kept
 * in: a text note is laid out right of and below its one anchor, so an anchor
 * held at the plot's edge leaves the whole note outside it, where it can be
 * neither seen nor clicked.
 */
export declare function containInPlot(pts: readonly ScreenPoint[], box: PlotBox, width: number, height: number): ScreenPoint[];
/** Viewport anchors to plot-relative media px on a plot of `width` by `height`. */
export declare function viewportToPlot(points: readonly ViewportPoint[], width: number, height: number): ScreenPoint[];
