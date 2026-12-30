/**
 * Frame scheduler (ARCHITECTURE.md §3.2). Coalesces many `requestFrame()` calls
 * within a single tick into one `onFrame` invocation. The rAF function is
 * injectable so the loop is deterministically testable without a browser.
 */
export type RafScheduler = (cb: () => void) => number;
export type RafCanceller = (handle: number) => void;
/**
 * The frame scheduler a chart paints and runs its one-shot callbacks with: the
 * one a host injects wherever it gives one (a test that drives frames by hand
 * would otherwise wait on a browser frame that never comes), else the
 * platform's animation frame, else a 16 ms timer where there is none.
 */
export declare function resolveRaf(opts?: {
    schedule: RafScheduler;
    cancel?: RafCanceller;
}): {
    schedule: RafScheduler;
    cancel: RafCanceller;
};
export declare class RenderLoop {
    private readonly _onFrame;
    private readonly _schedule;
    private readonly _cancel;
    private _handle;
    /** The chart resolves the scheduler once (`resolveRaf`) and shares it with its own callbacks. */
    constructor(onFrame: () => void, schedule: RafScheduler, cancel?: RafCanceller);
    /** Whether a frame is currently scheduled but not yet run. */
    get scheduled(): boolean;
    /** Request a frame. Repeated calls before the frame runs are coalesced into one. */
    requestFrame(): void;
    /** Cancel a pending frame, if any. */
    stop(): void;
}
