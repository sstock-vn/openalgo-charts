/**
 * Finite-window sums must depend only on their current window. Carrying
 * an earlier rounded sum can invent a crossing or retain an expired overflow.
 * Sum chronologically afresh; a missing or overflowing window stays absent.
 * Every caller passes a whole period of one or more (./calc checks it, the
 * studies round or floor theirs to at least 1), so each read lies in [0, i].
 */
export declare function windowSum(values: readonly number[], period: number): number[];
export declare function windowMean(values: readonly number[], period: number): number[];
