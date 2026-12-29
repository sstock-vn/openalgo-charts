import type { CanvasLineStyle } from './grid.js';
import type { ChartTheme } from '../theme.js';
import { type AxisStyle } from './axis.js';
/**
 * The Canvas tab's crosshair controls. Same precedence as the rest of the
 * canvas block (see grid.ts): set overrides the theme, unset falls through.
 */
export interface CrosshairOptions {
    /** Line colour. Unset falls back to `theme.crosshair`. */
    color?: string;
    /** Line dash. Unset falls back to `theme.crosshairStyle`, then dashed. */
    style?: CanvasLineStyle;
    /** Line width in device px (1 = hairline). Unset falls back to the theme. */
    width?: number;
    /** False leaves the lines out, for a plain pointer; the axis tags still follow it. Default true. */
    lines?: boolean;
}
/** Resolved crosshair line style, ready for `drawCrosshair`. */
export interface CrosshairStyle {
    color: string;
    width: number;
    dash: number[];
}
/** Fold the crosshair options over the theme. */
export declare function resolveCrosshairStyle(theme: Pick<ChartTheme, 'crosshair' | 'crosshairStyle' | 'crosshairWidth'>, opts: CrosshairOptions | undefined, dpr: number): CrosshairStyle;
/** Draw the crosshair lines. `y === null` draws the vertical line only. */
export declare function drawCrosshair(ctx: CanvasRenderingContext2D, x: number, y: number | null, plotWidth: number, plotHeight: number, dpr: number, color: string, width?: number, dash?: number[]): void;
/**
 * Width in device px of the box `drawCrosshairTag` draws for `text` with the
 * 'right' anchor, from `cx` to its far edge. A tag on a left strip is placed
 * by it, so it ends at the strip's edge.
 */
export declare function crosshairTagWidth(ctx: CanvasRenderingContext2D, text: string, dpr: number, style?: AxisStyle): number;
/**
 * Draw a filled crosshair value tag (price on the right axis, or time on the
 * bottom axis), in the axis text style so it reads like the labels beside it.
 * All coordinates are device px. `anchor`:
 *  - 'right': box starts at (cx) and extends right, vertically centred on cy
 *  - 'bottom': box centred on cx, top edge at cy
 */
export declare function drawCrosshairTag(ctx: CanvasRenderingContext2D, text: string, cx: number, cy: number, dpr: number, bg: string, fg: string, anchor: 'right' | 'bottom', style?: AxisStyle): void;
