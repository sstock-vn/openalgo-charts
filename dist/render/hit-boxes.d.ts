/**
 * The hit-box prefilter a pane runs before asking its primitives to hit-test
 * (`IPrimitive.hitBounds`, `Pane.hitTestPrimitives`).
 *
 * A pointer move used to ask every primitive on the pane, and a pane can carry
 * hundreds: order lines, alerts, a host's annotations. A primitive that
 * declares a box is asked only when the point is inside it, and the boxes are
 * measured once and kept while nothing they depend on has changed, so a hover
 * over a still chart measures once rather than on every move.
 *
 * "Nothing has changed" is a key the pane reads afresh on every hit test:
 * the numbers and references a primitive's render context maps with, and two
 * counts standing for everything else. Any difference from the last reading
 * lets every kept box go.
 *
 * The pane reads it again after each frame it paints. A box measured while
 * the key differed from the last painted one was measured between a change
 * and the frame that shows it; a primitive that answers from what it last
 * drew has a box of the old frame then, so such boxes go at the next paint.
 */
import type { IPrimitive, PrimitiveHost, PrimitiveRenderContext } from '../primitives/primitive.js';
import { type PriceScale } from '../scale/price-scale.js';
/** A primitive's hit box: media px relative to the plot, edges inclusive. */
interface HitBox {
    left: number;
    top: number;
    right: number;
    bottom: number;
}
/** The host a bounded primitive is attached with: the chart's, which also retires kept boxes. */
export declare function announcingHost(host: PrimitiveHost): PrimitiveHost;
/**
 * The kept boxes and the key they were measured against. Boxes are kept by the
 * primitive's place in the pane's walk: that order only changes through calls
 * that also change the key, so the place names the same primitive for as long
 * as the boxes are kept, and a pointer move reads each one without a lookup.
 */
interface HitBoxes {
    /** Start reading the key. The primitives' own announcements are always part of it. */
    begin(): void;
    number(value: number): void;
    /** A reference compared by identity: a scale, a theme, a hover id. */
    ref(value: unknown): void;
    /**
     * A price scale's mapping. It is linear in the scale's own transformed space
     * (price, log price or percent), so its value at two prices, with its mode,
     * pins all of it: range, height, inversion and rebasing alike.
     */
    scale(scale: PriceScale): void;
    /** Finish reading the key: anything read differently lets every kept box go. */
    end(): void;
    /**
     * The key just read is what the pane has painted. Boxes measured since the
     * last paint against a key it had not painted go now.
     */
    painted(): void;
    /** The kept box of the primitive at `index` in the walk, or undefined before it is measured. */
    kept(index: number): HitBox | undefined;
    /** Measure and keep the box of the primitive at `index`, asked with its render context. */
    measure(index: number, primitive: IPrimitive, context: PrimitiveRenderContext): HitBox;
    clear(): void;
}
/** A closure, like the pane's other per-frame helpers, so its state minifies to letters. */
export declare function createHitBoxes(): HitBoxes;
/**
 * Whether (x, y) can be in `box`. Written as "not outside", so a box with a
 * NaN edge, which answers no comparison, is asked rather than skipped.
 */
export declare function inHitBox(box: HitBox, x: number, y: number): boolean;
export {};
