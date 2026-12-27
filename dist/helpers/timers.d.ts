/**
 * Timers for a delay a caller chose. A platform timer holds at most 2^31 - 1
 * ms; a longer delay overflows and fires at once, so a replay slowed far
 * enough ticked every millisecond and a timeout set in weeks failed at once.
 * These hold the delay under that ceiling, the one rule every module used to
 * write for itself, and some forgot.
 */
/** The longest delay a platform timer holds. */
export declare const MAX_DELAY = 2147483647;
/** A repeating timer, from 1 ms to `MAX_DELAY` apart. Returns its canceller. */
export declare function repeat(cb: () => void, ms: number): () => void;
/**
 * A one-shot timer held under `MAX_DELAY` that never keeps a Node process
 * alive on its own (`unref` is absent in browsers).
 */
export declare function later(cb: () => void, ms: number): ReturnType<typeof setTimeout>;
/** A playback clock: `performance.now`, or 0 where the platform has none. */
export declare const monotonicNow: () => number;
