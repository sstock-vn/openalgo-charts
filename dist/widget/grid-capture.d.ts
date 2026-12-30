import { type MenuRow } from './topbar.js';
import type { GridState } from './grid.js';
/** A rectangle in CSS pixels, relative to the grid's cells area. */
interface CaptureBox {
    left: number;
    top: number;
    width: number;
    height: number;
}
export interface GridCapturePiece {
    /** The cell's whole box: its chart and its chrome. */
    readonly cell: CaptureBox;
    /** Where the chart's plot sits inside it. */
    readonly chart: CaptureBox;
    /** The chart's own screenshot, device pixels; null for a chart with nothing to show. */
    readonly image: HTMLCanvasElement | null;
    /** Written in the cell's top chrome, when there is room above the chart. */
    readonly label: string;
}
interface GridCaptureColors {
    /** Behind everything: what shows through the gutters between cells. */
    readonly gutter: string;
    /** Each cell's chrome. */
    readonly panel: string;
    readonly text: string;
    readonly font: string;
}
/**
 * The device pixel ratio the charts drew at: a screenshot's width over its
 * chart's CSS width, from the first chart that has both. One page draws every
 * chart at one ratio; `fallback`, the page's own ratio, covers a grid whose
 * charts are all unmeasured.
 */
export declare function captureRatio(pieces: readonly GridCapturePiece[], fallback: number): number;
/**
 * Compose the grid: `size` is the cells area in CSS pixels, `ratio` the device
 * pixels per CSS pixel. Every placement is rounded to whole device pixels, so
 * neighbouring cells meet without a seam or an overlap.
 */
export declare function composeGridCapture(doc: Document, size: {
    width: number;
    height: number;
}, ratio: number, pieces: readonly GridCapturePiece[], colors: GridCaptureColors): HTMLCanvasElement;
/** Why the whole grid cannot be captured now: at a compact width no chart but one can show, so the reason says so. */
export declare const captureBlocked: (s: GridState) => string | null;
/** A word on the active chart's toasts, where the grid's own actions are answered. */
export declare const report: (s: GridState, message: string, kind?: 'info' | 'error') => void;
export declare const downloadAll: (s: GridState) => void;
export declare const copyAll: (s: GridState) => void;
/** The rows each chart's own capture menu adds for the whole grid. */
export declare function captureRows(s: GridState): Array<MenuRow | string>;
/** `ChartGrid.takeScreenshot`. */
export declare function takeGridScreenshot(s: GridState): HTMLCanvasElement | null;
/** `ChartGrid.downloadScreenshot`. */
export declare const downloadGridScreenshot: (s: GridState, filename?: string) => boolean;
export {};
