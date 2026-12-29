/**
 * The shared level palette for the Fibonacci and Gann family.
 *
 * Every ladder tool (retracement, extension, channel, fan, time zone, the Gann
 * fan and box) strokes a list of ratios, and each ratio has a colour the eye
 * expects: 0.618 reads as one thing across every tool, not a different hue per
 * tool. Before this module each tool would have restated those colours, and
 * restated colours drift. This is the one statement; tools take their defaults
 * from it and hosts seed a newly added level from it.
 *
 * Pure: no DOM, no registry. Safe to import from a worker or a settings panel.
 */
import type { FibLevel } from './types.js';
/**
 * The levels a ladder strokes: the drawing's own, else the tool's default,
 * minus the ones switched off and any with a ratio that is not a number
 * (a hand-edited state file is the usual source). Every family that draws,
 * hit-tests or alerts on a ladder reads its levels through this.
 */
export declare function activeLevels(own: readonly FibLevel[] | undefined, fallback: readonly FibLevel[]): FibLevel[];
/**
 * The colour of a ratio that is an anchor rather than a level (0, 1, 2, 3 are
 * where the measured leg starts and ends, or whole multiples of it) and of any
 * ratio the convention does not name. Neutral on purpose: it is the reference
 * the coloured levels are read against.
 */
export declare const LEVEL_NEUTRAL = "#787b86";
/**
 * The conventional colour for a Fibonacci ratio. Anchors (0, 1, 2, 3) and any
 * ratio without a convention come back {@link LEVEL_NEUTRAL}, so a host can call
 * this for every new level and always get a usable colour.
 */
export declare function levelColor(ratio: number): string;
/**
 * A short sequence of colours that stay distinguishable side by side, for
 * tools whose levels are positions rather than ratios: the angles of a Gann
 * fan, the repeats of a cycle. Index `i` wraps, so any count is safe.
 */
export declare const CYCLE_PALETTE: readonly string[];
/** The `i`th cycle colour. Wraps in both directions; a negative index is fine. */
export declare function cycleColor(i: number): string;
/**
 * The price of a fib retracement's or extension's level: from the base (the
 * first anchor, or an extension's third) along the leg, or with `'end'` from
 * the far end back, so ratio 0 sits on the leg's end (reversed levels).
 */
export declare function fibLevelPrice(points: readonly {
    price: number;
}[], anchors: 2 | 3, ratio: number, from?: 'start' | 'end'): number;
/** A level's text by `levelLabel`: a percentage (23.6%) or the ratio itself (0.236). */
export declare function fibRatioText(ratio: number, as?: 'percent' | 'ratio'): string;
/** `0.618` as `61.8%`: the text a level prints when it carries no label. */
export declare function formatRatio(ratio: number): string;
/**
 * The label for a Gann angle stored as a price-per-time ratio: `1` is the 1x1,
 * `0.5` the 1x2, `2` the 2x1. Ratios that are not clean reciprocals fall back
 * to the ratio itself, which is still true, just less idiomatic.
 */
export declare function gannLabel(ratio: number): string;
/** A mutable copy of a default ladder, for a fresh drawing's own `style.levels`. */
export declare function cloneLevels(levels: readonly FibLevel[]): FibLevel[];
/** Retracement and extension: the classic ladder, coloured by convention. */
export declare const DEFAULT_FIB: readonly FibLevel[];
/** Speed fan: rays at the fractions of the leg. No 0 ray, it would be flat. */
export declare const DEFAULT_FIB_FAN: readonly FibLevel[];
/** Gann box: quarters plus the golden pair, applied to both axes of the box. */
export declare const DEFAULT_GANN_BOX: readonly FibLevel[];
/**
 * Gann fan: the classic angles as price-per-time ratios, 1x8 up to 8x1. These
 * are positions in a sequence rather than Fibonacci ratios, so they take the
 * cycle palette.
 */
export declare const DEFAULT_GANN_FAN: readonly FibLevel[];
/**
 * Time zones count bars along the Fibonacci sequence, so `ratio` here is a
 * multiple of the anchor leg, not a fraction of it. No colour is set: there is
 * no convention for "the 13 line", so every zone takes the drawing's own colour
 * until the user gives one its own.
 */
export declare const DEFAULT_FIB_TIME_ZONE: readonly FibLevel[];
