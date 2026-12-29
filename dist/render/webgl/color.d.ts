/** Premultiplied red, green, blue, alpha, each 0..1. */
export type PremultipliedRgba = readonly [number, number, number, number];
export declare const TRANSPARENT: PremultipliedRgba;
/** Parse a hex or rgb()/rgba() colour to premultiplied RGBA, or null. */
export declare function parsePremultiplied(css: string): PremultipliedRgba | null;
/**
 * Linear blend of two premultiplied colours. `t` is deliberately not
 * clamped: a gradient fill evaluates its stops at polygon vertices that may
 * sit outside the gradient's span (a point above the plot), and the GPU
 * interpolates linearly between vertices, so only an unclamped value at the
 * vertex puts the exact gradient colour on every visible pixel between them.
 * The fragment shader clamps what it writes.
 */
export declare function lerpPremultiplied(a: PremultipliedRgba, b: PremultipliedRgba, t: number): PremultipliedRgba;
/**
 * Turn any colour string a 2D context accepts into one `parseColor` reads, or
 * null when the context rejects it. Assigning an invalid string leaves
 * `fillStyle` untouched, so the probe runs from two different starting
 * colours: a valid string reads back the same both times, an invalid one
 * reads back the two sentinels.
 */
export declare function normaliseWith2d(ctx: CanvasRenderingContext2D, css: string): string | null;
/**
 * Memoised colour lookup. A frame asks for the same handful of strings a few
 * thousand times, and a heatmap plot asks for a fresh rgba() string per bar,
 * so the map is bounded: past the limit it is cleared rather than trimmed,
 * because the strings that matter are re-asked on the next frame anyway.
 */
export declare class ColorCache {
    private readonly _map;
    /**
     * The premultiplied colour for `css`. `normalise` is consulted only on a
     * parse failure, and only once per string. A string neither can read is
     * transparent: that is a colour nothing can blend with, so the bar it was
     * meant for is visibly absent rather than painted in a neighbour's colour,
     * which is what a 2D context's silently kept `fillStyle` would do.
     */
    get(css: string, normalise?: (css: string) => string | null): PremultipliedRgba;
    get size(): number;
    clear(): void;
}
