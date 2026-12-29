/**
 * Elliott wave counts: the labels of the five wave tools in a degree's
 * notation, and the origin the impulse and the correction gained in 2.7.1.
 *
 * A wave count is labelled by degree. Each of the nine degrees names its waves
 * with one of three numeral families (upper Roman, Arabic, lower Roman) in one
 * of three forms (circled, in parentheses, plain), largest degree first, so a
 * count of one degree reads apart from the count it subdivides. The default
 * degree is Intermediate, Arabic numerals and capital letters in parentheses:
 * a count reads (1) to (5) or (A) to (C) until it is given another.
 *
 * Every wave starts where the one before it ended, so a count starts at an
 * origin: the first point placed, the start of wave 1 or of wave A. It is a
 * point, not a wave, so it carries no label, and the count is numbered from
 * the second point on. Through 2.7.0 the impulse and the correction had no
 * origin: their first anchor was the end of wave 1 or of wave A, and that
 * wave was never drawn. {@link withWaveOrigin} gives an older drawing an
 * origin on its first anchor, where it adds no leg, so the origin can then be
 * dragged out to draw the first wave.
 */
import type { DrawingPoint, SettingsField } from './types.js';
/** The two settings every wave tool adds to the pattern fields. */
export declare const ELLIOTT_FIELDS: readonly SettingsField[];
/** One wave label as painted: its text, and whether a ring is drawn round it. */
export interface ElliottLabel {
    text: string;
    ring: boolean;
}
/**
 * The labels of a count, from its tokens (`''` for the origin, which is not
 * labelled, digits for an impulse's waves, letters for a corrective one's)
 * and the drawing's degree and label style. An unknown degree or style reads
 * as the default, so a value a later build wrote never leaves a count
 * unlabelled.
 */
export declare function elliottLabels(tokens: readonly string[], props: Readonly<Record<string, unknown>> | undefined): ElliottLabel[];
/**
 * A wave drawing's anchors with its origin: an impulse or a correction saved
 * with the anchor count it had through 2.7.0 gains one on its first anchor,
 * and anything else comes back as it was. Idempotent, and pure, so the
 * migration can run it on every load.
 */
export declare function withWaveOrigin(tool: string, points: DrawingPoint[]): DrawingPoint[];
/**
 * Whether a count's origin is the one {@link withWaveOrigin} gave it, not yet
 * moved: a tool that had no origin through 2.7.0, with the origin still on its
 * first wave's end, where the leg to it has no length to draw.
 */
export declare function upgradedOrigin(tool: string, points: readonly DrawingPoint[]): boolean;
