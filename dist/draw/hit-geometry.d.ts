/**
 * Whether a drawing's geometry reaches a region of its pane: the box a
 * Ctrl+drag selects with, or the path an eraser sweeps. A drawing touches a
 * region when its geometry intersects it, measured with the tool's own
 * `distance`, the answer a click gets: lines, levels, fills and labels count
 * exactly where a click would grab them, to within the same reach, so what a
 * box or an eraser takes is what a click there would have taken.
 *
 * `distance` answers for one point, so a region is sampled. A box is sampled
 * on a grid fine enough that every point of it lies within `reach` of a
 * sample, which makes the test exact to that reach: any part of a drawing
 * inside the box is found. A path is sampled along its length.
 */
import type { PrimitiveRenderContext } from '../index.js';
import type { Drawing, ScreenPoint } from './types.js';
import type { GestureBox } from './gesture-layer.js';
/** The box's own corners, ordered. */
export declare function normalizeBox(box: GestureBox): GestureBox;
/** How many `distance` calls one drawing costs a box at most: what a caller budgets live work by. */
export declare function boxSamples(box: GestureBox, reach: number): number;
/**
 * Whether `d` touches `box` (plot media px, corners in any order): an anchor
 * inside it, or any part of its geometry within `reach` of a point inside it.
 */
export declare function touchesBox(d: Drawing, rc: PrimitiveRenderContext, box: GestureBox, reach: number): boolean;
/** Whether any part of `d` comes within `reach` of the segment `a..b` (plot media px). */
export declare function touchesPath(d: Drawing, rc: PrimitiveRenderContext, a: ScreenPoint, b: ScreenPoint, reach: number): boolean;
