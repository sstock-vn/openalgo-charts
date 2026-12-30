/**
 * Built-in drawing tools: the line family, shapes, curves, freehand ink and
 * cycles, plus the catalogue of every built-in in registration order. The
 * other families live beside it (fib-tools.ts, measure-tools.ts,
 * annotation-tools.ts and the advanced, pattern and analysis modules), what
 * they paint with in tool-paint.ts, and the registry in registry.ts.
 *
 * `draw` receives anchors already in device px; `distance` receives them in
 * media px, the same space as the incoming cursor.
 *
 * Text lives in `drawing.text` (a `DrawingText`), never in the style bag: a
 * shape's outline colour and its label colour are two decisions, and a tool
 * that prints only a readout (a fib ladder, a measure chip) still reads its
 * face from there. Ladders read `FibLevel[]` and stroke each level in its own
 * colour, taken from the shared palette in levels.ts.
 *
 * Every tool declares `settings`: the fields a host may show for it. The
 * schema is a contract, not a wish list. A field is declared only when the
 * tool reads it, because a control with nothing behind it is a defect.
 */
import type { DrawingTool } from './types.js';
export declare const TREND_LINE: DrawingTool;
export declare const RAY: DrawingTool;
export declare const EXTENDED_LINE: DrawingTool;
export declare const ARROW: DrawingTool;
export declare const HORIZONTAL_LINE: DrawingTool;
export declare const HORIZONTAL_RAY: DrawingTool;
export declare const VERTICAL_LINE: DrawingTool;
export declare const CROSS_LINE: DrawingTool;
export declare const RECTANGLE: DrawingTool;
export declare const ELLIPSE: DrawingTool;
export declare const PARALLEL_CHANNEL: DrawingTool;
/**
 * Path: click each vertex, double-click to finish, arrowhead on the last leg.
 * The arrow is what separates it from `polyline`: a path points somewhere.
 */
export declare const PATH: DrawingTool;
/**
 * Brush: freehand ink. Press, drag, release. The anchors are the thinned
 * samples of the gesture and the spline between them is what is stroked, so
 * the ink stays a curve after the thinning that keeps a stroke small.
 */
export declare const BRUSH: DrawingTool;
/**
 * Rotated rectangle: anchors 0 and 1 lay out one edge (and so the rotation),
 * and anchor 2 sets the depth perpendicular to it. An axis-aligned `rectangle`
 * cannot follow a trend channel; this can.
 */
export declare const ROTATED_RECTANGLE: DrawingTool;
/**
 * Double curve: an S through three anchors. `curve` bends one way off a single
 * control; this mirrors that control about the midpoint so the second half bends
 * back, which is the shape a rounded top-then-bottom actually needs.
 */
export declare const DOUBLE_CURVE: DrawingTool;
/**
 * Cyclic lines: vertical lines repeating at the interval the two anchors set,
 * for reading a rhythm forward off a measured swing.
 */
export declare const CYCLIC_LINES: DrawingTool;
/**
 * Time cycles: semicircles of the anchors' width repeating along the axis, the
 * classic cycle-projection overlay.
 */
export declare const TIME_CYCLES: DrawingTool;
/**
 * Sine line: a full wave between the anchors. The horizontal span is one
 * period, the vertical offset its amplitude.
 */
export declare const SINE_LINE: DrawingTool;
/**
 * Circle from centre + a radius handle. The radius is measured in *pixels*, so
 * it stays a circle on screen instead of the ellipse the two axes' differing
 * scales would otherwise produce.
 */
export declare const CIRCLE: DrawingTool;
export declare const TRIANGLE: DrawingTool;
/** Free-form polyline: click each vertex, double-click to finish. */
export declare const POLYLINE: DrawingTool;
/** Arc through three anchors: the middle one is on the curve, not a handle. */
export declare const ARC: DrawingTool;
/** Quadratic curve: the middle anchor is a control handle, off the curve. */
export declare const CURVE: DrawingTool;
/** Highlighter: the brush with a fat, translucent stroke. */
export declare const HIGHLIGHTER: DrawingTool;
export declare const BUILTIN_DRAWING_TOOLS: readonly DrawingTool[];
/** Register every built-in tool. Idempotent; called on tier import. */
export declare function registerBuiltinDrawingTools(): void;
