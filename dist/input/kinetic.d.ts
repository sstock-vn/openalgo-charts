/**
 * Kinetic (inertial) scrolling (ARCHITECTURE.md §3.2, §7). After a flick, the
 * view keeps panning and decelerates under friction. Modelled with a closed
 * form so it is deterministic and unit-testable (no Date/rAF inside).
 *
 *   velocity(t) = v0 · e^(−k·t)
 *   distance(t) = (v0 / k) · (1 − e^(−k·t))     // total travel since start
 *
 * Distance is in pixels, t in ms. The caller samples `distanceAt(elapsed)`
 * each frame and pans by the delta since the previous sample.
 */
interface KineticOptions {
    /** Friction constant (1/ms). Larger = stops sooner. */
    friction: number;
    /** Stop when speed drops below this (px/ms). */
    minSpeed: number;
    /** Ignore flicks slower than this (px/ms). */
    triggerSpeed: number;
}
export declare class KineticAnimation {
    private readonly _v0;
    private readonly _k;
    private readonly _minSpeed;
    private readonly _duration;
    constructor(initialSpeed: number, options?: Partial<KineticOptions>);
    /** Whether a flick this fast is worth animating. */
    static shouldAnimate(speed: number, options?: Partial<KineticOptions>): boolean;
    /** Total signed distance travelled from start to `elapsedMs`. */
    distanceAt(elapsedMs: number): number;
    get durationMs(): number;
    finished(elapsedMs: number): boolean;
}
export {};
