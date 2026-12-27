/**
 * "Nice number" tick generation for the price axis (ARCHITECTURE.md §5).
 * Produces round, human-friendly step sizes.
 */
/**
 * Round `x` to a "nice" value: 1, 2, 5 or 10 times a power of ten. The 2.5
 * rung the price axis also uses lives in `nextNiceStep`.
 */
export declare function niceNum(x: number, round: boolean): number;
/**
 * Generate up to ~`maxTicks` nicely-rounded tick values spanning [min, max].
 * Returns ascending values aligned to the chosen step (may sit slightly inside
 * the range). Returns a single midpoint when the range is degenerate.
 *
 * `tick` is the instrument's price increment. Given one, the step is a whole
 * number of ticks and never finer than one, so a tight range thins its rungs
 * (to none, on a range narrower than a tick) rather than print prices the
 * instrument cannot trade at. 0 leaves the step to the span alone.
 */
export declare function niceTicks(min: number, max: number, maxTicks?: number, tick?: number): number[];
/**
 * The ladder for a logarithmic axis. Equal price steps bunch at the top of a
 * log axis and spread apart at its foot: the linear ladder over 2 to 3000 put
 * every label in the top 178 px of 600. Here a slot is an equal share of the
 * log span, one price ratio, and each rung is the roundest price between one
 * and two slots above the rung below, so the labels keep their spacing down
 * every decade on screen: 1, 2, 5, 10 across decades, 100, 120, 150, 200
 * within one, and much the linear ladder on a narrow range. A range a log
 * cannot read, or too narrow for one slot to resolve, keeps the linear ladder.
 */
export declare function logTicks(min: number, max: number, maxTicks?: number, tick?: number): number[];
/** Decimal places implied by a price step / tick size (for label formatting). */
export declare function precisionForStep(step: number): number;
/**
 * Decimals that print every multiple of `tick` exactly. `precisionForStep`
 * reads a step's magnitude, right for a span and wrong for a tick: it gives
 * 0.25 one decimal and 2.5 none, so a valid 100.25 printed as "100.3".
 */
export declare function tickPrecision(tick: number): number;
