/**
 * The fibonacci and gann family: retracement and extension, the channel, time
 * zone and fan, the gann fan and box. Ladders read `FibLevel[]` and stroke each
 * level in its own colour, taken from the shared palette in levels.ts.
 */
import type { DrawingTool } from './types.js';
export declare const FIB_RETRACEMENT: DrawingTool;
export declare const FIB_EXTENSION: DrawingTool;
/** Fib channel: fib levels spread across a trend leg, parallel to it. */
export declare const FIB_CHANNEL: DrawingTool;
/**
 * Fib time zone: vertical lines at Fibonacci multiples of the base leg's width.
 * Its levels count bars rather than divide a leg, so they carry no convention
 * colour and fall back to the drawing's own.
 */
export declare const FIB_TIME_ZONE: DrawingTool;
/** Rays from the anchor at fib fractions of the leg: the speed resistance fan. */
export declare const FIB_FAN: DrawingTool;
/**
 * Gann fan: rays from one anchor at the classic price/time angles. A level's
 * ratio is price per unit of time, so the 1x1 is 1, the 1x2 is 0.5 and the
 * 2x1 is 2; each angle keeps its own colour from the cycle palette.
 */
export declare const GANN_FAN: DrawingTool;
/**
 * Gann box: the drawn rectangle divided at its levels on both axes, plus the
 * 1x1 diagonal. Ratio 0 is the first anchor's price and time, ratio 1 the
 * second's, so the box reads like a retracement laid over a date range.
 */
export declare const GANN_BOX: DrawingTool;
