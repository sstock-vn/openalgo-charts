import type { Bar } from '../model/bar.js';
/** UTC seconds when this recorded candle becomes complete and available. */
export type ReplayBarEndTime = (bar: Bar, index: number) => number;
/** Explicit availability avoids treating a coarse candle's open as its close. */
export interface ReplayTiming {
    barEndTime: ReplayBarEndTime;
    /** Required with finer bars; their final prices also need a known availability time. */
    subBarEndTime?: ReplayBarEndTime;
}
interface ReplayPoint {
    time: number;
    index: number;
    subIndex: number;
    subSteps: number;
    bar: Bar;
    /** The bucket forms along a simulated path because no finer bar covers it. */
    simulated?: boolean;
}
/** Internal immutable observation index. It never infers a session from a gap. */
export declare class ReplayTimeline {
    readonly points: ReplayPoint[];
    readonly ends: number[];
    readonly steps: number[];
    /**
     * `simulate` is the step count for a bucket no finer bar reaches (0 for off):
     * its partial observations fall at even shares of the candle's interval.
     */
    constructor(bars: readonly Bar[], subs: readonly Bar[], timing: ReplayTiming, simulate?: number);
    /** Last available observation, or -1 before any price is known. */
    at(time: number): number;
}
export {};
