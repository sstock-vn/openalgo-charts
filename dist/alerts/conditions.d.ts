import type { AlertCondition } from './types.js';
export declare const CONDITIONS: readonly AlertCondition[];
export declare function numericMatch(condition: AlertCondition, previous: number | undefined, current: number, lower: number, upper: number | undefined, previousLower?: number, previousUpper?: number | undefined): boolean;
/** Newly observed extrema prove contact without inventing an intrabar path order. */
export declare function touchMatch(condition: AlertCondition, previous: number, low: number, high: number, lower: number, upper: number | undefined, previousLower?: number, previousUpper?: number | undefined): number | undefined;
