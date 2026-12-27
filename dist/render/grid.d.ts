import type { ChartTheme } from '../theme.js';
import type { AxisStyle } from './axis.js';
import type { CrosshairOptions } from './crosshair.js';
interface GridLines {
    /** Vertical line x-positions in media (CSS) px. */
    verticals: number[];
    /** Horizontal line y-positions in media (CSS) px. */
    horizontals: number[];
}
/** Dash style shared by the grid, crosshair and any other chrome line. */
export type CanvasLineStyle = 'solid' | 'dashed' | 'dotted';
/**
 * Dash pattern in device px for a line style. `solid` (and an unset style)
 * yields an empty array, which is what `setLineDash` wants for a plain line.
 */
export declare function dashPattern(style: CanvasLineStyle | undefined, dpr: number): number[];
export interface GridOptions {
    /** Target spacing between grid lines, in media px. */
    spacing: number;
    /** Draw the vertical (time) lines. Default true. */
    vertLines?: boolean;
    /** Draw the horizontal (price) lines. Default true. */
    horzLines?: boolean;
    /** Vertical line colour. Unset falls back to `theme.grid`. */
    vertColor?: string;
    /** Horizontal line colour. Unset falls back to `theme.grid`. */
    horzColor?: string;
    /** Vertical line dash. Unset falls back to `theme.gridStyle`, then solid. */
    vertStyle?: CanvasLineStyle;
    /** Horizontal line dash. Unset falls back to `theme.gridStyle`, then solid. */
    horzStyle?: CanvasLineStyle;
    /** Line width in media px. Default 1. */
    lineWidth?: number;
}
/**
 * Pure: compute evenly-spaced grid line positions for a pane of the given
 * media size. Lines start one `spacing` in from the top-left and never sit on
 * the 0 edge (which the axis border owns). An axis switched off returns no
 * positions, so visibility costs the renderer nothing downstream.
 */
export declare function computeGridLines(width: number, height: number, opts: GridOptions): GridLines;
/** Colour + dash for one axis of the grid. */
export interface GridAxisStyle {
    color?: string;
    /** Dash pattern (device px already applied by the caller's dpr). */
    dash?: number[];
}
export interface GridStyle {
    color: string;
    lineWidth: number;
    /** Optional dash pattern (device px already applied by the caller's dpr). */
    dash?: number[];
    /** Vertical-line overrides; each field falls back to the flat pair above. */
    vert?: GridAxisStyle;
    /** Horizontal-line overrides; each field falls back to the flat pair above. */
    horz?: GridAxisStyle;
}
/**
 * Fold the canvas grid options over the theme into the style `drawGrid` takes.
 * `theme.grid` / `theme.gridStyle` are the defaults for both axes; a per-axis
 * option replaces one of them without disturbing the other.
 */
export declare function resolveGridStyle(theme: Pick<ChartTheme, 'grid' | 'gridStyle'>, opts: Partial<GridOptions> | undefined, dpr: number): GridStyle;
/**
 * Draw the grid onto a bitmap-scope context (device px). Coordinates are given
 * in media px and snapped to crisp device-pixel edges. The two axes stroke
 * separately because each carries its own colour and dash.
 */
export declare function drawGrid(ctx: CanvasRenderingContext2D, lines: GridLines, mediaWidth: number, mediaHeight: number, dpr: number, style: GridStyle): void;
/** The "Scales: Text" and "Scales: Lines" controls. */
export interface ScaleCanvasOptions {
    /** Tick label colour. Unset falls back to `theme.axisText`. */
    textColor?: string;
    /** Tick label size in px, clamped to the dialog's 10..14 range. */
    fontSize?: number;
    /** Axis line and tick colour. Unset falls back to `theme.axisLine`. */
    lineColor?: string;
    /**
     * Which bar the axis tags read: `'latest'` (the default), or `'visible'`,
     * the last bar on screen, so a chart scrolled back into history tags the
     * values it shows. The last-price line and its tag stay on the latest price.
     */
    valuesAt?: 'latest' | 'visible';
}
/** Bounds of the "Scales: Text" size control. */
export declare const SCALE_FONT_MIN = 10;
export declare const SCALE_FONT_MAX = 14;
/**
 * Fold the scale options over the theme into the axis renderer's style.
 *
 * Only the *option* is clamped to 10..14: a theme is code, not a dialog, and a
 * host that set `axisFontSize: 16` deliberately keeps it.
 */
export declare function resolveScaleStyle(theme: Pick<ChartTheme, 'axisText' | 'axisLine' | 'axisFontSize'>, opts: ScaleCanvasOptions | undefined): AxisStyle;
/** Plot-area margins, in percent of pane height (the dialog's units). */
export interface PlotMarginOptions {
    top?: number;
    bottom?: number;
}
/**
 * Percent -> the fraction `PriceScaleOptions.marginTop/marginBottom` already
 * store. There is no second margin state: the price scale stays the owner, this
 * only converts the dialog's units. Each side is capped at 49% so the pair
 * always leaves a band for the data (the scale itself only guards the sum with
 * a 1% floor, which would squash the plot to a line).
 */
export declare function resolvePlotMargins(opts: PlotMarginOptions | undefined): {
    marginTop?: number;
    marginBottom?: number;
};
/**
 * Everything the settings dialog's Canvas tab can set, in one block.
 *
 * No watermark field: the mark is a primitive the host owns and configures
 * (`LogoWatermark`), so a switch here would be a stored value nothing reads.
 * Same rule as the settings schema itself, see model/chart-settings.ts.
 */
export interface CanvasOptions {
    grid?: Partial<GridOptions>;
    crosshair?: CrosshairOptions;
    scales?: ScaleCanvasOptions;
    /** Plot-area margins in percent of pane height. */
    margins?: PlotMarginOptions;
}
export {};
