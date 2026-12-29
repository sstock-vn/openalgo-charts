/** Prefix of every `<symbol id>` in the sprite, and of every `<use href>`. */
export declare const ICON_SYMBOL_PREFIX = "oac-icon-";
/** Options shared by the inline builders. */
export interface IconSvgOptions {
    /**
     * Width and height. A number is CSS pixels; a string is written verbatim, so
     * `'1em'` sizes the glyph with the surrounding text. Default: the size the
     * tier is drawn for (`ICON_SIZE` for tools, `CHROME_ICON_SIZE` for chrome).
     */
    size?: number | string;
    /** Stroke width in viewBox units. Default: the tier's `*_STROKE`. */
    stroke?: number;
    /** A class for the host's own styling. */
    className?: string;
}
/** Options for `toolCursor`. */
export interface ToolCursorOptions {
    /** Cursor image size in CSS pixels. Default 20. Browsers reject images over 128. */
    size?: number;
    /** The pointer's active pixel, from the image's top-left. Default: the centre. */
    hotspot?: readonly [number, number];
    /** Glyph colour. Default white. */
    color?: string;
    /**
     * Halo colour. Default: black under a light `color`, white under a dark one,
     * judged from a hex colour. A non-hex `color` gets a black halo unless this
     * is set.
     */
    halo?: string;
    /** The keyword after the image, for a browser that will not take it. Default `crosshair`. */
    fallback?: string;
}
/**
 * A complete inline `<svg>` for one tool glyph, stroked in `currentColor`.
 *
 * ```ts
 * button.innerHTML = iconSvg('trend-line');
 * button.innerHTML = iconSvg('trend-line', { size: '1em' });
 * ```
 */
export declare function iconSvg(id: string, opts?: IconSvgOptions): string;
/**
 * A complete inline `<svg>` for one chrome glyph, on the 16 grid. Glyphs in
 * `CHROME_ICON_FILLED` are painted solid as well as stroked.
 */
export declare function chromeIconSvg(id: string, opts?: IconSvgOptions): string;
/**
 * One hidden `<svg>` of `<symbol>`s, for a host that shows many glyphs and
 * wants each path in the document once. Inject it once, then place glyphs with
 * `iconUse`. Symbols carry the paths and viewBox, and no stroke: the weight
 * inherits from the `<svg>` around each `<use>`, so one sprite serves every
 * weight. An accent carries its fill, the one attribute it cannot inherit,
 * and no stroke, since the glyph's own path outlines it.
 *
 * Default: every tool glyph. Repeated ids collapse to one symbol, since a
 * duplicate element id is an invalid document.
 */
export declare function iconSprite(ids?: readonly string[]): string;
/** An `<svg>` that references a symbol from `iconSprite`. Same frame as `iconSvg`. */
export declare function iconUse(id: string, opts?: IconSvgOptions): string;
/**
 * A CSS `cursor` value carrying the tool's glyph, for the canvas while that
 * tool is the active one.
 *
 * The glyph is drawn twice: once in `halo`, one pixel wider on each side, and
 * once in `color` on top with its marks filled, so it reads on a light chart
 * and a dark one without the host choosing per theme. The value is
 * `url("data:image/svg+xml,...") x y, fallback`, ready for `canvas.style.cursor`.
 */
export declare function toolCursor(id: string, opts?: ToolCursorOptions): string;
/**
 * The same kind of cursor from a chrome glyph (`CHROME_ICONS`): the eraser,
 * a dot, any control's mark, for a mode of the pointer rather than a tool.
 */
export declare function chromeCursor(id: string, opts?: ToolCursorOptions): string;
