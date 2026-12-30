/**
 * Shared pill/tag rendering + color helpers for the trading UI (order, position
 * and bracket lines). One place defines the rounded-pill look, the hover
 * brightening, and the text-contrast rule so every trade primitive matches on
 * both light and dark themes.
 */
/** A parsed colour: channels on the 0 to 255 scale and alpha on 0 to 1, neither clamped. */
export interface Rgba {
    r: number;
    g: number;
    b: number;
    a: number;
}
/** Parse #rgb/#rrggbb/#rrggbbaa and rgb()/rgba() strings. Null when unknown. */
export declare function parseColor(color: string): Rgba | null;
/** Relative luminance (0..1) of a color; 0.5 for unparseable strings. */
export declare function luminance(color: string): number;
/**
 * Legible text color (near-black or white) for the given fill. The unparsed
 * fallback is written out here rather than calling `luminance`: measured, this
 * is the form that keeps the base, draw and chart-only bundles from growing.
 */
export declare function contrastText(bg: string): string;
/**
 * Relative luminance (0 black, 1 white) of parsed channels on the sRGB curve.
 * Code that needs it imports this by path instead of keeping a copy: two
 * copies of the curve can disagree at its threshold, and the widget's tokens
 * already feed this one from their own parser. The parsers stay separate on
 * purpose, since the widget's also reads space-separated `rgb()` and the two
 * disagree on malformed input, so sharing one would move a colour on one side
 * or the other.
 */
export declare function srgbLuminance(c: Rgba): number;
/**
 * The color as rgba() with the given alpha (parse failure returns the input).
 * The canvas form, published as the package's `withAlpha`. The widget's
 * `withAlpha` is a different function on purpose: it writes token values.
 */
export declare function withAlpha(color: string, alpha: number): string;
/**
 * Whether a supported color is fully transparent.
 *
 * An unparseable string is NOT invisible. An opaque named color, a `color-mix()`,
 * a custom property: `parseColor` returns null for all of them, and treating
 * null as "draws nothing" would quietly hide whatever the caller guards with
 * this. Erring the other way only ever leaves something visible.
 */
export declare function isInvisible(color: string): boolean;
/** Mix a color toward white (t>0) or black (t<0) by |t| (0..1): hover states. */
export declare function shade(color: string, t: number): string;
/**
 * Trace a rounded-rectangle path (uses native roundRect when available, plain
 * rect otherwise, e.g. recording contexts in tests). Caller begins/fills.
 */
export declare function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void;
interface PillStyle {
    fill: string;
    text: string;
    /** Optional 1px border color. */
    border?: string;
    /** Corner radius in device px. */
    radius: number;
    /** Opaque under-fill so chart lines don't bleed through a translucent pill. */
    backplate?: string | undefined;
}
/** Filled rounded pill with centered-baseline text; returns the pill width. */
export declare function drawPill(ctx: CanvasRenderingContext2D, x: number, yCenter: number, label: string, height: number, padX: number, style: PillStyle): number;
/** One segment of a broker-style pill group: text box or close box. */
export interface PillSegment {
    /** Text content; omit for a close segment. */
    text?: string;
    /** Render the close cross instead of text. */
    close?: boolean;
    fill: string;
    textColor: string;
    border?: string;
}
interface PillGroupMetrics {
    /** Group left edge, media px. */
    x0: number;
    /** Group right edge, media px. */
    x1: number;
    /** Left edge of the close segment (Infinity when none), media px. */
    closeX0: number;
}
/**
 * Draw a segmented pill group ([badge][qty][label][close]) with an opaque
 * backplate behind the whole group (so the chart line doesn't bleed through
 * the segment gaps). Coordinates are device px; the returned metrics are
 * media px, ready for hit-testing. The caller sets the font beforehand.
 */
export declare function drawPillGroup(ctx: CanvasRenderingContext2D, x: number, yCenter: number, segments: readonly PillSegment[], opts: {
    height: number;
    padX: number;
    radius: number;
    gap: number;
    backplate?: string | undefined;
    dpr: number;
}): PillGroupMetrics;
export {};
