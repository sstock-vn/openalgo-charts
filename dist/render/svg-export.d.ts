/**
 * Vector export.
 *
 * `SvgContext` implements the subset of `CanvasRenderingContext2D` the
 * renderers, primitives and drawing tools call, and serialises every call to
 * SVG. The chart's ordinary paint, run once into one of these instead of the
 * pane canvases, comes out as a standalone document: text stays text, lines
 * stay lines, and the file scales without the blur a PNG picks up.
 *
 * The subset is the one the test recorder (`tests/helpers/fake-ctx.ts`) already
 * had to cover for the same code paths, plus what the drawing tools add
 * (curves, ellipses, rounded rectangles). The op set is the contract: anything
 * that draws to a pane through a method not here does not reach the export.
 *
 * What is out of reach for a serialiser, and what it does about it:
 *
 * - `setTransform`, `resetTransform`, `getTransform`: a whole-matrix reset has
 *   no place in a document built from nested groups. `translate`, `scale` and
 *   `rotate` are supported and are what the paint code uses.
 * - `createRadialGradient`, `createConicGradient`, `createPattern`,
 *   `getImageData`, `putImageData`, `createImageData`, `strokeText`,
 *   `drawFocusIfNeeded`, `isPointInPath`, `isPointInStroke`, and `fill`,
 *   `stroke` or `clip` handed a `Path2D`.
 * - `drawImage` of anything that is not an `<img>` with a `src` or a canvas
 *   that can hand over a data URL.
 *
 * Each of these throws under `strict` (the tests run that way, so a renderer
 * that grows a new call fails loudly) and otherwise records its name in
 * `unsupported` and paints nothing, which is the right production answer: a
 * missing logo is a better export than a thrown one. Shadow, composite and
 * smoothing properties are accepted and ignored, since the one primitive that
 * sets a shadow is decoration on a button.
 *
 * `measureText` is approximate: there is no font engine here, so widths come
 * from a per-character table scaled by the font size (see `charWidth`). The
 * paint code uses it to size tag boxes and cull overlapping axis labels, both
 * of which tolerate a few percent.
 */
/** Options for an `SvgContext`. */
export interface SvgContextOptions {
    /**
     * Throw on any call the serialiser cannot express. Off, the call is recorded
     * in `unsupported` and skipped.
     */
    strict?: boolean;
    /**
     * What `clearRect` paints. A canvas clears to transparent, which a document
     * that is appended to cannot do; when the export is opaque the honest stand-in
     * is the background colour. Absent, `clearRect` paints nothing.
     */
    background?: string | undefined;
}
/** A gradient handle: set it as `fillStyle` the way a canvas one is set. */
export declare class SvgLinearGradient {
    readonly id: string;
    readonly x0: number;
    readonly y0: number;
    readonly x1: number;
    readonly y1: number;
    readonly stops: {
        offset: number;
        color: string;
    }[];
    constructor(id: string, x0: number, y0: number, x1: number, y1: number);
    addColorStop(offset: number, color: string): void;
    toString(): string;
}
/**
 * A 2D context that writes SVG. Construct one at the document's media size,
 * hand it (cast) to whatever paints, and read `toString()`.
 */
export declare class SvgContext {
    readonly width: number;
    readonly height: number;
    fillStyle: string | SvgLinearGradient;
    strokeStyle: string | SvgLinearGradient;
    lineWidth: number;
    lineCap: CanvasLineCap;
    lineJoin: CanvasLineJoin;
    miterLimit: number;
    globalAlpha: number;
    font: string;
    textAlign: CanvasTextAlign;
    textBaseline: CanvasTextBaseline;
    shadowColor: string;
    shadowBlur: number;
    shadowOffsetX: number;
    shadowOffsetY: number;
    globalCompositeOperation: string;
    imageSmoothingEnabled: boolean;
    /**
     * Deliberately undefined: a primitive that wants an offscreen canvas asks the
     * context for its element, and the honest answer is that there is none.
     */
    readonly canvas: undefined;
    /** Names of the calls that could not be exported, first occurrence only. */
    readonly unsupported: string[];
    private readonly _out;
    private readonly _frames;
    private readonly _gradients;
    private readonly _clips;
    private _rootOpen;
    private _path;
    /** Whether the current subpath has a current point (a lone `arc` needs to know). */
    private _hasPoint;
    private _dash;
    /** Where along the dash list a stroke starts, as a canvas reads it. */
    lineDashOffset: number;
    private _ids;
    private readonly _strict;
    private readonly _background;
    private _fontCache;
    constructor(width: number, height: number, options?: SvgContextOptions);
    /** This context typed as the canvas one the paint code is written against. */
    asCanvasContext(): CanvasRenderingContext2D;
    save(): void;
    restore(): void;
    /**
     * Open an explicit `<g>` with the given attributes, optionally translated
     * and clipped to a rectangle in the group's own coordinates. The chart wraps
     * each pane in one so the export carries the same per-pane offset and clip
     * the DOM stacking gives the canvases. Balanced by `popGroup`.
     */
    pushGroup(attrs: Record<string, string | number>, options?: {
        translate?: {
            x: number;
            y: number;
        };
        clip?: {
            x: number;
            y: number;
            width: number;
            height: number;
        };
    }): void;
    popGroup(): void;
    translate(x: number, y: number): void;
    scale(x: number, y: number): void;
    rotate(angle: number): void;
    setLineDash(segments: number[]): void;
    getLineDash(): number[];
    beginPath(): void;
    closePath(): void;
    moveTo(x: number, y: number): void;
    lineTo(x: number, y: number): void;
    quadraticCurveTo(cx: number, cy: number, x: number, y: number): void;
    bezierCurveTo(c1x: number, c1y: number, c2x: number, c2y: number, x: number, y: number): void;
    rect(x: number, y: number, w: number, h: number): void;
    /**
     * The radii argument takes the forms the paint code uses: one number, or an
     * array of up to four (top-left, top-right, bottom-right, bottom-left, the
     * CSS order). Radii are scaled down together when they would overlap, as the
     * canvas does, so a pill shorter than its radius stays a pill.
     */
    roundRect(x: number, y: number, w: number, h: number, radii?: number | number[]): void;
    arc(x: number, y: number, r: number, a0: number, a1: number, ccw?: boolean): void;
    ellipse(x: number, y: number, rx: number, ry: number, rotation: number, a0: number, a1: number, ccw?: boolean): void;
    fill(rule?: CanvasFillRule | Path2D, _rule?: CanvasFillRule): void;
    stroke(path?: Path2D): void;
    clip(rule?: CanvasFillRule | Path2D): void;
    fillRect(x: number, y: number, w: number, h: number): void;
    strokeRect(x: number, y: number, w: number, h: number): void;
    clearRect(x: number, y: number, w: number, h: number): void;
    fillText(text: string, x: number, y: number): void;
    measureText(text: string): TextMetrics;
    createLinearGradient(x0: number, y0: number, x1: number, y1: number): SvgLinearGradient;
    /**
     * An `<img>` becomes an `<image>` of its `src`; a canvas becomes one of its
     * data URL. The nine-argument crop is a nested `<svg>` whose viewBox is the
     * source rectangle. Anything else (an `ImageBitmap`, a video frame) has no
     * URL to point at and is skipped.
     */
    drawImage(source: CanvasImageSource, ...args: number[]): void;
    setTransform(): void;
    resetTransform(): void;
    getTransform(): undefined;
    createRadialGradient(): undefined;
    createConicGradient(): undefined;
    createPattern(): null;
    getImageData(): undefined;
    putImageData(): void;
    createImageData(): undefined;
    strokeText(): void;
    drawFocusIfNeeded(): void;
    isPointInPath(): boolean;
    isPointInStroke(): boolean;
    /**
     * The document. Groups still open (a paint that ended inside a `save`) are
     * closed here without being popped, so the string is the same however many
     * times it is read.
     */
    toString(): string;
    private _snapshot;
    private _apply;
    /** Close every frame above index `i` and frame `i` itself, oldest last. */
    private _closeTo;
    /** Open a `<g>` that the enclosing frame (or the root) will close. */
    private _openGroup;
    private _clipId;
    private _rect;
    /** The `fill`/`stroke` attribute value for a style, or null for nothing visible. */
    private _paint;
    private _strokeAttrs;
    private _opacity;
    private _font;
    private _imageHref;
    private _unsupported;
}
