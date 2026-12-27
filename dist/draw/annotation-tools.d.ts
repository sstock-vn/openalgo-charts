/**
 * Annotations: the text tool, the price label, callout and flag, the plate
 * notes (note, balloon, comment, signpost, price note), the table and the
 * arrow marks. Every one of them puts a human sentence, or a mark pointing at
 * a bar, on the chart.
 */
import type { PrimitiveRenderContext } from '../index.js';
import type { Drawing, DrawingTool, ScreenPoint } from './types.js';
export declare const TEXT: DrawingTool;
/**
 * Price label: a pill of the anchored price with a tail pointing at the bar.
 * Reads its value off the anchor, so dragging it re-reads rather than going
 * stale the way a typed-in text would. Text, when given, replaces the price.
 */
export declare const PRICE_LABEL: DrawingTool;
/**
 * Callout: a text bubble on its own anchor with a tail back to the point it
 * annotates, so the note can sit clear of the price action it refers to.
 */
export declare const CALLOUT: DrawingTool;
/** Flag mark: a pennant on a pole at one anchor, for tagging a bar. */
export declare const FLAG_MARK: DrawingTool;
/**
 * Note: a pin at the bar with its text to the upper right.
 *
 * The pin is the point being annotated and the plate is the annotation, which
 * is why the two are drawn as separate marks joined by a stem rather than as
 * one bubble: the reader needs to see exactly which bar is meant, and a bubble
 * wide enough to hold a sentence covers several.
 */
export declare const NOTE: DrawingTool;
/**
 * Balloon: a speech bubble sitting above its anchor, tail pointing down.
 *
 * One anchor rather than the callout's two: a balloon is for saying something
 * *about this bar*, so letting the bubble be dragged away from what it labels
 * would only invite it to drift.
 */
export declare const BALLOON: DrawingTool;
/**
 * Comment: a small square-cornered box with a tail off its bottom left.
 *
 * Deliberately plainer than the balloon: a chart that says something at every
 * other bar needs one of these marks to be quiet, and the shape is the only
 * thing distinguishing them once both are the user's own colour.
 */
export declare const COMMENT: DrawingTool;
/**
 * Signpost: a post standing on the bar with its plate at the top.
 *
 * The one annotation anchored to *time* rather than to a level: the post is
 * vertical so the plate can clear the price action entirely while the foot
 * still names an exact bar. Useful for events, which happen at a moment and
 * not at a price.
 */
export declare const SIGNPOST: DrawingTool;
/**
 * Price note: the anchored price, with the user's text under it.
 *
 * The price is read off the anchor rather than typed, so dragging the note
 * re-reads it. A typed price is a number that was true once, which on a chart
 * is worse than no number at all.
 */
export declare const PRICE_NOTE: DrawingTool;
/**
 * The box outside which a plate annotation, the price label or the callout's
 * bubble reports no hit, in media px, for the layer's hit index: read off the
 * same measured plate the hit test reads, so the two cannot disagree. The
 * callout's tail is a segment the index adds itself. Undefined for any other
 * tool, and for a drawing short of its anchors.
 */
export declare function annotationBox(tool: DrawingTool, pts: readonly ScreenPoint[], d: Drawing, rc: PrimitiveRenderContext): {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
} | undefined;
/**
 * Table: rows of text in a grid, anchored top-left.
 *
 * Cells come from the text: a newline starts a row and a pipe separates
 * columns, so a whole table is one editable string and survives `getState`
 * with no new shape in the drawing model. The first row is drawn as a header
 * because a table on a chart is nearly always labelled.
 */
export declare const TABLE: DrawingTool;
export declare const ARROW_UP: DrawingTool;
export declare const ARROW_DOWN: DrawingTool;
export declare const ARROW_LEFT: DrawingTool;
export declare const ARROW_RIGHT: DrawingTool;
