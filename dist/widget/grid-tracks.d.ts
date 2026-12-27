import type { GridState } from './grid.js';
type Axis = 'row' | 'column';
export declare const tracks: (weights: readonly number[]) => string;
/** One chart at a time: below the compact width, or while one is maximized. */
export declare const solo: (s: GridState) => boolean;
/** Mark each cell dense or not from its size; unmeasured cells keep their mark. */
export declare function density(s: GridState): void;
/** One splitter per run of tracks a boundary separates; a spanning chart interrupts the run. */
export declare function splitters(s: GridState, axis: Axis): void;
export {};
