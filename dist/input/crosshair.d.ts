/**
 * Crosshair magnet snapping (ARCHITECTURE.md §6). Pure helpers so the snap
 * logic is unit-testable; the crosshair's position lives in the chart's input
 * routing (core/chart-input.ts) and its drawing in render/crosshair.ts.
 */
import type { Bar } from '../model/bar.js';
export type CrosshairMode = 'normal' | 'magnet';
/** Return whichever of the bar's O/H/L/C values is closest to `price`. */
export declare function magnetSnapPrice(price: number, bar: Bar): number;
