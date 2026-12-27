import type { Chart } from './chart.js';
/**
 * The slice of the chart the motion reads and drives. The chart itself is the
 * host: each member carries the name and the type of the chart's own, so the
 * moved code reads as it did in chart.ts, and a member the chart renames or
 * retypes fails to compile here.
 */
export interface MotionHost {
    readonly _navigation: Chart['_navigation'];
    readonly _destroyed: Chart['_destroyed'];
    readonly _loop: Chart['_loop'];
    readonly _timeScale: Chart['_timeScale'];
    _now: Chart['_now'];
    _mutateTimeScale: Chart['_mutateTimeScale'];
    _maybeLoadHistory: Chart['_maybeLoadHistory'];
    invalidate: Chart['invalidate'];
    _emitViewport: Chart['_emitViewport'];
}
export declare class ChartMotion {
    private readonly _host;
    private _kinetic;
    /**
     * The bar spacing the wheel zoom is heading for, or null with none in
     * flight. Every wheel event moves this target and nothing else; the frames
     * chase it. Applying part of each event on the event itself, and starting a
     * fresh curve per event, made a fast wheel land several bites in one
     * painted frame and gave every notch a jolt: the chase has neither.
     */
    _zoomTarget: number | null;
    private _zoomFocus;
    private _zoomFrames;
    private _zoomLastTime;
    private readonly _animAutoscale;
    _autoscaleTime: number | null;
    _autoscaleFrames: number;
    _navigationEpoch: number;
    constructor(host: MotionHost, animAutoscale: boolean);
    /**
     * Advance both glides by one frame. The render loop calls this before it
     * takes the frame's mask, so what a step invalidates is painted in the same
     * frame. Returns whether a glide is still running: the loop then asks for
     * the next frame once this one is painted.
     */
    _step(): boolean;
    /** One zoom step, applied now. Shared by the instant path and each glide frame. */
    _applyZoom(focusX: number, logFactor: number): void;
    /** The part of the wheel zoom not painted yet, as a log factor; 0 with none in flight. */
    _remainingZoom(): number;
    /**
     * Fold one wheel step into the zoom in flight, or start one.
     *
     * The target accumulates, so a fast spin covers the sum of its notches and a
     * reversal genuinely reverses, and it is bounded here so input at a spacing
     * limit leaves no invisible debt to unwind. Only a zoom that starts from
     * rest moves on the event itself, by what its first frame would have moved
     * (`ZoomGlide.leadFraction`): the chart answers the first notch at once, and
     * the notches that follow only move the target.
     */
    _retargetZoom(focusX: number, logFactor: number): void;
    private _stepZoomGlide;
    _beginAutoscaleMotion(): void;
    /**
     * How far this frame's autoscale moves each pane toward its measured range:
     * the whole way unless a navigation motion started an easing, and the whole
     * way once the easing has run 90 frames, so it always lands.
     */
    _autoscaleFraction(): number;
    _stopNavigationMotion(): void;
    /** Stop what a navigation policy just switched off: panning, zooming or both. */
    _stopDisabled(pan: boolean, zoom: boolean): void;
    _stopZoomGlide(): void;
    /** Coast after a flick: the render loop moves the view on each frame until the glide stops. */
    _startKinetic(velocity: number): void;
    private _stepKinetic;
    _stopKinetic(): void;
}
