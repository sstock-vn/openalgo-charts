/**
 * The drawing layer's hit prefilter: for each drawing, a box outside which its
 * tool can never report a hit, so a pointer move asks only the drawings near
 * the pointer rather than every drawing on the pane.
 *
 * A layer holds every drawing of its pane in one primitive, so the pane's own
 * prefilter (`IPrimitive.hitBounds`) sees one box the size of the plot and
 * asks the layer on every move. Five hundred drawings then cost five hundred
 * projections and five hundred distance calls per move.
 *
 * A box is worked out from the geometry the tool's `distance` answers from:
 * its anchors in media px, the drawing's style, and the render context. It
 * covers every point where that distance is at most the grab radius, which is
 * why the radius is part of it: an ellipse's distance is scaled by its short
 * axis, so the region it grabs grows faster than the radius along the long
 * one. Only tools whose geometry is written out here get a box. Any other
 * tool, a host's own included, and a built-in id a host has registered again
 * with its own implementation, are asked on every move as before, since the
 * box table knows the built-in objects and not their ids.
 *
 * Boxes are kept, by the drawing's place in the layer's paint order, while a
 * key reads the same: what projects an anchor (the time scale, the bars'
 * times, the price scale), the plot size, the grab radii, the tool registered
 * under each id the layer uses, and the loaded fonts, which decide the box of
 * a text. A new drawing list lets every box go, since the controller edits
 * drawings in place and hands the list over again.
 */
import { type PrimitiveRenderContext } from '../index.js';
import type { Drawing, DrawingTool, ScreenPoint } from './types.js';
/** A hit box in media px relative to the plot, edges inclusive. */
export interface HitBox {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
}
/** No point is inside: nothing of the drawing can be hit. */
export declare const NOWHERE: HitBox;
/** Every point is inside: the drawing is asked on every move. */
export declare const EVERYWHERE: HitBox;
/**
 * Whether (x, y) can be in `box`. Written as "not outside", so a box with a
 * NaN edge, which answers no comparison, is asked rather than skipped: an
 * anchor that does not map is the tool's to judge, as it always was.
 */
export declare function inHitBox(box: HitBox, x: number, y: number): boolean;
/** The extent of `pts` grown by `by`. `Math.min` and `max` carry a NaN into the edge. */
export declare function spanOf(pts: readonly ScreenPoint[], by: number): HitBox;
/**
 * The box outside which `tool` reports no hit within `grab` of the pointer,
 * for a drawing whose anchors project to `pts`, or undefined when this table
 * does not know the tool. A drawing whose box cannot be worked out, a hand
 * edited one with a field of the wrong type say, is asked on every move, so
 * the tool answers it exactly as it did before there was a box. Ask only of a
 * drawing that holds the anchors its tool declares, as the layer paints.
 */
export declare function toolHitBox(tool: DrawingTool, pts: readonly ScreenPoint[], d: Drawing, rc: PrimitiveRenderContext, grab: number): HitBox | undefined;
/** One layer's kept boxes, and the key they were measured against. */
interface DrawingHitIndex {
    /** A drawing's body box by paint position, or undefined before it is measured. */
    readonly bodies: (HitBox | undefined)[];
    /** A drawing's anchors grown by the handle radius, for the handle test. */
    readonly anchors: (HitBox | undefined)[];
    /** A new drawing list: every box goes, and the next check reads a fresh key. */
    reset(drawings: readonly Drawing[]): void;
    /**
     * Read the key for a hit test against `rc`, and let every kept box go when
     * it reads differently. The time scale is affine in the index, so its value
     * at two indices pins it, and a price scale is affine in its mode's own
     * space, so its value at two prices and its mode pin it. The bars' times are
     * read at both ends and counted, and the pane's price bars are compared by
     * identity, since new data for a series is a new array. A pane with no price
     * bars (a volume pane) has only the ends and the count, so the layer's first
     * and last drawings are also projected through the whole mapping, as a hit
     * would project them.
     */
    check(rc: PrimitiveRenderContext, drawings: readonly Drawing[], grab: number): void;
}
/** A closure, like the pane's hit boxes, so its state minifies to letters. */
export declare function createDrawingHitIndex(): DrawingHitIndex;
export {};
