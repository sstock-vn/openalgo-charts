/**
 * What the built-in tool families paint with: stroke and fill, the text face,
 * readout plates and chips, number formats, the direction tints, and the text
 * layout a shape label and the text tool share. Internal to the tier.
 */
import type { PrimitiveRenderContext } from '../index.js';
import type { AnchoredTool, DrawContext, Drawing, DrawingText, ScreenPoint } from './types.js';
import type { SettingsField } from './schema.js';
/** A translucent tool's one opacity (highlighter ink, a measure's band). */
export declare const OPACITY_FIELD: SettingsField;
/** A stroke's width in device px: whole pixels, and never under one. */
export declare const strokeWidth: (width: number, d: number) => number;
/** A point in data space on the pane's plot, in media px. */
export declare function projectPoint(rc: PrimitiveRenderContext, p: {
    time: number;
    price: number;
}): ScreenPoint;
export declare function applyStroke(c: DrawContext): void;
export declare function fillStyleOf(c: DrawContext): string;
export declare function withFill(c: DrawContext, paint: () => void): void;
/** The drawing's text block, or an empty one so every reader falls back per field. */
export declare function textOf(d: Drawing): DrawingText;
/**
 * The CSS font shorthand for a text block at `sizePx`. `weight` overrides the
 * bold flag, for the one place (a table header) that wants a weight of its own.
 */
export declare function fontOf(t: DrawingText, sizePx: number, weight?: string): string;
/**
 * The text a mark shows, with the tool's own fallback when there is none. An
 * annotation with no text is still a mark on the chart, and an empty plate
 * reads as a rendering bug rather than as a note waiting for content; worse,
 * it cannot be seen, so it cannot be found and deleted.
 */
export declare function contentOf(d: Drawing, fallback: string): string;
/**
 * A readout on a plate of the pane background. `color` is the mark the text
 * belongs to (a level's colour); the text block's own colour wins over it,
 * and the drawing's colour is the last resort. `tint` washes the plate with a
 * direction colour, and `center` puts the plate about `x` instead of to its
 * right; both are for readouts that sit on the shape rather than beside it.
 */
export declare function label(c: DrawContext, text: string, x: number, y: number, color?: string, opts?: {
    tint?: string;
    center?: boolean;
    right?: boolean;
}): void;
/**
 * A solid rounded chip with contrasting text, one row per line: the readout
 * style the position and forecast tools share. `align` positions the box
 * horizontally about `x`, `place` vertically about `y`. Returns its height so a
 * caller can stack chips.
 */
export declare function chip(c: DrawContext, lines: readonly string[], x: number, y: number, bg: string, opts?: {
    align?: 'left' | 'center' | 'right';
    place?: 'above' | 'below' | 'middle';
    inside?: {
        flipY: number;
    };
}): number;
/** Thousands-separated fixed-point, locale-independent so output is stable. */
export declare function grouped(n: number, dp?: number): string;
/** Filled arrowhead at `b`, pointing away from `a`. Scales with line width. */
export declare function arrowHead(c: DrawContext, a: ScreenPoint, b: ScreenPoint): void;
/**
 * The rising or the falling colour: the theme's own up and down colours, so a
 * measure or a position zone reads the same as the candles beside it.
 */
export declare const tintOf: (c: DrawContext, up: boolean) => string;
/** A check passed or failed: a harmonic pattern's ratios, a forecast's verdict. */
export declare const VALID_COLOR = "#16a34a";
export declare const INVALID_COLOR = "#dc2626";
export declare const TEXT_PAD = 5;
export declare const LINE_GAP = 1.35;
/** The text tool's size when the block sets none. */
export declare const TEXT_SIZE = 14;
/** Measured box of a text drawing, in the context's px, anchored at its top-left. */
export declare function textBox(ctx: CanvasRenderingContext2D, t: DrawingText, value: string, dpr: number): {
    lines: string[];
    width: number;
    height: number;
    lineHeight: number;
};
/**
 * Draw a shape's attached label. Shapes carry an optional text block that
 * renders inside (or just above) their bounds, with its own colour, font and
 * alignment: the outline colour and the label colour are different decisions.
 * `align` and `valign` are the shape's own defaults for when the block sets
 * neither; a rectangle labels its corner, an ellipse its middle.
 */
export declare function shapeLabel(c: DrawContext, r: Box, align?: LabelAlign, valign?: LabelValign): void;
type Box = {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
};
type LabelAlign = 'left' | 'center' | 'right';
type LabelValign = 'top' | 'middle' | 'bottom';
/** The widest of `lines` at `size` px in the font `ctx` is set to; with no context, an estimate from the character count. */
export declare function blockWidth(ctx: CanvasRenderingContext2D | null, lines: readonly string[], size: number): number;
/**
 * A two-anchor shape's box with its label in it. An `outside` label sits above
 * the shape and a long one runs past its sides, so a shape pinned to the
 * screen with only its outline kept on the plot could lose its label off the
 * top edge.
 */
export declare function shapeBounds(align: LabelAlign, valign: LabelValign): NonNullable<AnchoredTool<2, true>['bounds']>;
/** A two-anchor shape's label box, level, from the same layout it paints. */
export declare function shapeLabelFrame(align: LabelAlign, valign: LabelValign): NonNullable<AnchoredTool<2, true>['labelFrame']>;
export declare function measureContext(): CanvasRenderingContext2D | null;
export {};
