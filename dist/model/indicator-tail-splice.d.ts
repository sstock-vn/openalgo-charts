/**
 * The runtime's side of a study's `calcTail`: the tail returns values for the
 * bars from its first index on, and the instance lays them over the result it
 * already holds for the bars before it.
 */
/**
 * A study's output columns by key, the shape of `IndicatorValues`. Written
 * out rather than imported, so this module imports nothing and closes no type
 * cycle through the registry.
 */
type Columns = Readonly<Record<string, readonly (number | null)[]>>;
/**
 * Overlay a `calcTail` result (values for `[from, n)`) onto the previous full
 * result, which covers the bars through `from`, the one the tail replaces. A
 * tail without exactly the previous result's keys, or a column of either of the
 * wrong length, forces the caller back to a full recompute by returning `null`.
 */
export declare function spliceTail(previous: Columns, tail: Columns, from: number, n: number): Record<string, (number | null)[]> | null;
export {};
