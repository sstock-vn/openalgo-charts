/**
 * The incremental path (`calcTail`) for the built-in studies, and the one rule
 * every one of them keeps: a tail spliced onto the previous result reads, value
 * for value, what a full `calc` of the same bars returns. Not close to it: the
 * same numbers, NaN and signed zero included, because a live chart shows the
 * spliced answer and a reload shows the full one, and a user comparing the two
 * must not find a difference.
 *
 * Two shapes cover the built-ins.
 *
 * A study whose value at a bar reads a bounded run of bars before it (a moving
 * window) runs its own `calc` over just that run. No second copy of the formula
 * exists to drift from the first.
 *
 * A study that carries state from bar to bar (an exponential average, a running
 * total, a stop and reverse) resumes from a checkpoint: the state after the bar
 * before the tail. The previous tail leaves it; after a full `calc`, which is
 * what runs on a load, a history change or a settings change, the first tail
 * rebuilds it once by walking the history from bar 0. Every later tick costs a
 * step or two.
 *
 * A variant of the second places a value on a bar only once later bars confirm
 * it (the ZigZag in ./swings). It resumes its walk from the same checkpoint and,
 * in place of the check below, compares the few earlier bars that walk can
 * still rewrite with what the runtime holds.
 *
 * Either way the tail also recomputes the bar before it and compares that with
 * the result the runtime still holds. A disagreement means the held result is
 * not this study's own (a descriptor that copied a built-in's tail and reshaped
 * its output) or the history moved under it, and the tail declines so the full
 * `calc` runs. A study that keeps disagreeing stops being offered the tail.
 *
 * The tail is not enumerable on the descriptor, so `{ ...SMA, calc }` does not
 * carry it. A spread that adds a column, blanks the forming bar or passes other
 * settings to the built-in would otherwise have its own `calc` skipped on every
 * tick, and neither check above sees all of those. Such a descriptor keeps the
 * full `calc` it had before the built-ins had tails; copying `calcTail` across
 * is an explicit choice.
 */
import type { Bar, IndicatorDescriptor, IndicatorStore, IndicatorValues, IndicatorSettings } from '../index.js';
type Calc = IndicatorDescriptor['calc'];
export type Tail = NonNullable<IndicatorDescriptor['calcTail']>;
export type Cell = number | null;
/** The state after bar `index`, and the outputs that bar produced. */
interface Checkpoint {
    key: string;
    index: number;
    time: number;
    state: unknown;
    row: Cell[];
}
/** Which full `calc` last ran on an instance's store, and where its tail stands. */
interface Claim {
    owner: Calc;
    misses: number;
    at?: Checkpoint;
}
/** A finite value as a result cell, anything else as the gap `nulls` would make it. */
export declare const cell: (v: number) => Cell;
/** A window length the tails accept: the kernels' fast paths need a positive safe integer. */
export declare const whole: (v: number) => boolean;
/**
 * A built-in with its tail: its `calc` marks the store, and `tail(calc)` resumes
 * from that result. The tail goes on as a property a spread does not copy.
 */
export declare function withTail(descriptor: IndicatorDescriptor, tail: (calc: Calc) => Tail): IndicatorDescriptor;
/** The claim a tail may continue from, if its own `calc` made it. */
export declare function claimOf(store: IndicatorStore, owner: Calc, bars: readonly Bar[], from: number): Claim | undefined;
/**
 * The checkpoint a tail from `from` resumes, when the last tail left it
 * exactly there. `from` has passed `claimOf`, so it indexes a bar, and so does
 * the one before it when it is above zero.
 */
export declare function resumable(claim: Claim, key: string, bars: readonly Bar[], from: number): Checkpoint | undefined;
/**
 * Settle a result computed over `bars.slice(from - at)`: check its value at the
 * bar before the tail against the held result, then hand back `[from, n)`.
 */
export declare function settle(claim: Claim, part: IndicatorValues, at: number, previous: IndicatorValues, from: number): IndicatorValues | null;
/**
 * The tail of a study whose value at a bar reads only the `lookback` bars
 * before it: its own `calc` over the run that covers the tail and the bar
 * before it. `lookback` returns null for settings the tail does not cover.
 */
export declare function windowTail(calc: Calc, lookback: (s: Readonly<IndicatorSettings>) => number | null): Tail;
/** A study as a state machine over bars, for `machineTail`. */
export interface Machine<S> {
    /** Output keys, in the order `step` writes them into its row. */
    keys: readonly string[];
    /** The state before bar 0. */
    start(): S;
    /**
     * Advance over bar `i`, writing that bar's outputs into `row`. `i` always
     * indexes a bar: `machineTail` walks its bars, and `stepAll` is given their
     * count.
     */
    step(state: S, i: number, row: Cell[]): void;
    /**
     * Called once the state stands at the bar before the tail. False declines
     * the tail without counting a disagreement: the bars ahead would change what
     * the held result says about the bars behind.
     */
    ready?(state: S): boolean;
}
/**
 * The tail of a stateful study: resume at the bar before `from`, from the last
 * checkpoint or from bar 0, and step through `[from, n)`. The state after bar
 * `n - 2` is kept for the next call, which starts at the bar after it: the
 * last bar is the one a tick replaces.
 */
export declare function machineTail<S>(owner: Calc, key: string, machine: Machine<S>, bars: readonly Bar[], from: number, previous: IndicatorValues, store: IndicatorStore): IndicatorValues | null;
/**
 * The full result of a study written only as a machine: every bar stepped from
 * bar 0. Its `calc` and its tail then walk one piece of arithmetic, so the two
 * cannot drift apart the way a batch kernel and its stepper copy can.
 */
export declare function stepAll<S>(machine: Machine<S>, n: number): IndicatorValues;
export {};
