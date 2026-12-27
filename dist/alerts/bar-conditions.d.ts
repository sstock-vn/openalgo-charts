import type { BarCondition } from './types.js';
/** Register runtime code by stable id; persisted alerts store only that id. */
export declare function registerBarCondition(condition: BarCondition): void;
export declare function unregisterBarCondition(id: string): boolean;
export declare function getBarCondition(id: string): Readonly<BarCondition> | undefined;
export declare function registeredBarConditions(): readonly Readonly<BarCondition>[];
