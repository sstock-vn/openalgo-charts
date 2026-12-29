/**
 * Kagi renderer (ARCHITECTURE.md §6A). Connects kagi vertices (from the Kagi
 * transform) with a stepped line (horizontal connector, then vertical move),
 * switching line width on the per-vertex thickness flag (bar.volume: 1 = thick
 * yang, 0 = thin yin).
 */
import type { DrawItem } from '../model/chart-type-registry.js';
import type { SeriesStyle } from './series-style.js';
export declare function drawKagi(ctx: CanvasRenderingContext2D, items: readonly DrawItem[], toY: (v: number) => number, dpr: number, style: SeriesStyle): void;
