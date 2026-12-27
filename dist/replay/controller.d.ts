/**
 * Market replay: walk a historical session forward bar by bar so a trader can
 * practise on it, and so every indicator redraws exactly as it stood at that
 * past moment.
 *
 * Headless, in the spirit of `DrawingController` (src/draw/controller.ts): it
 * owns the playhead and the transitions and ships no DOM, so the host renders
 * its own transport bar, scrub slider and clock from `state()` and the events.
 *
 * The mechanic is deliberately boring. Replay feeds the chart a **prefix** of
 * the full bar array through the ordinary `series.setData` path, and that is
 * what makes indicators free: for the primary series that path invalidates and
 * recomputes every study at once (`ChartSeries._setData`), and
 * `IndicatorInstance.recompute` re-reads the whole history from `sourceBars()`. Shorten that history and every indicator, level,
 * fill, marker and legend reconstructs itself as it was at that bar, with no
 * replay-aware code anywhere in the indicator tier.
 */
import type { Bar } from '../model/bar.js';
import type { SeriesApi } from '../model/series.js';
import { type ReplayTiming } from './timeline.js';
/** Schedules a repeating callback and returns its canceller. Inject in tests. */
export type ReplayScheduler = (cb: () => void, intervalMs: number) => () => void;
/**
 * Most bars a single timer tick may consume. A backgrounded tab throttles its
 * timers to about one call a second, so without a ceiling the first tick after
 * the user comes back would fast-forward minutes of the session in one frame.
 */
export declare const CATCH_UP_LIMIT = 10;
/**
 * The slice of the time scale replay saves and restores. Declared structurally
 * rather than as `TimeScale` so nothing here depends on the scale's shape
 * beyond the two numbers that *are* the viewport.
 */
export interface ReplayViewport {
    readonly barSpacing: number;
    readonly rightOffset: number;
    setBarSpacing(value: number): void;
    setRightOffset(value: number): void;
}
/**
 * The slice of the chart this controller needs. `Chart` satisfies it; declaring
 * it structurally keeps the controller testable against a stub and free of a
 * circular import back into core.
 */
export interface ReplayChartHost {
    emit(event: string, payload: unknown): void;
    readonly timeScale: ReplayViewport;
    /**
     * Optional. When the chart can name its own primary price series, `series`
     * may be omitted and replay drives that one.
     */
    primarySeries?(): SeriesApi | null;
    /**
     * Optional. When the chart reports its own end, replay listens for it while
     * it owns the chart's data: a chart destroyed mid-session stops the playback
     * timer and is written to no more, and nothing is restored to it.
     */
    on?(event: 'destroy', callback: () => void): () => void;
}
/** Everything a transport bar and a clock need, in one object. */
export interface ReplayState {
    /** 0-based newest bar; -1 before the first observation in timed replay. */
    index: number;
    /** Bars in the replay set (the scrub bar's maximum is `total - 1`). */
    total: number;
    playing: boolean;
    /** Multiplier over `barMs`: 2 plays two bars per `barMs`. */
    speed: number;
    /**
     * The bar at `index`, the replay clock's "now". Null when there is no data.
     *
     * Under intra-bar replay this is the **partial** bar as it stands this step,
     * not the completed one, which is what makes it the right thing to drive a
     * host's own forming volume bar or an OHLC readout from.
     */
    bar: Bar | null;
    /**
     * Which step of the forming bar this is, 0-based, and how many it takes. Both
     * are 0 and 1 without `subBars`, so a transport that shows them needs no
     * special case for the plain mode.
     */
    subIndex: number;
    subSteps: number;
    /**
     * True while the newest bar forms along a simulated path (`simulate`), because
     * no finer bar covers it. Its forming prices were never traded, so a host shows
     * that plainly; the bar closes on the real bar either way.
     */
    simulated: boolean;
}
/** How a bar without finer data forms under `ReplayOptions.simulate`. */
export interface ReplaySimulation {
    /**
     * Steps such a bar takes, the last being the bar itself: a whole number from 2
     * to 240. The displayed interval over the finer one it stands in for (5 for a
     * 5-minute chart over 1-minute data) keeps the pace the same either way.
     */
    steps: number;
}
export interface ReplayOptions {
    /** Explicit candle availability for time-aligned replay. Omitted preserves index-based replay. */
    timing?: ReplayTiming;
    /** Initial UTC availability time. Requires timing; otherwise startIndex selects a completed candle. */
    startTime?: number;
    /** False prepares and validates the snapshot without changing the chart. Default true. */
    autoStart?: boolean;
    /**
     * The series replay drives. The first one owns the timeline; any others (a
     * volume histogram, a comparison line) are truncated to the same instant by
     * time, because the shared DataLayer merges *every* series onto one axis and
     * a series left at full length would drag future timestamps back onto it.
     *
     * Optional only if the host chart implements `primarySeries()`.
     */
    series?: SeriesApi | readonly SeriesApi[];
    /**
     * The full session. Defaults to the primary series' current data. Never
     * mutated, and never handed to the chart as-is: each frame gets its own slice.
     */
    bars?: readonly Bar[];
    /**
     * Finer-grained bars the displayed ones are built from: the 1-minute session
     * under a 5-minute chart. Given these, the playhead advances a **sub-bar** at
     * a time and the newest bar forms in front of the user the way a live one
     * does, instead of appearing complete. A 5-minute bar over 1-minute data
     * takes five steps.
     *
     * They must cover the same session as `bars` and be sorted by time; sub-bars
     * outside any displayed bucket are ignored. The last step of a bucket emits
     * the displayed bar **verbatim** rather than the aggregate, so a bucket always
     * closes on exactly the number the chart would have shown without this option,
     * whatever the two feeds disagree about in between. Every step before it is
     * held inside that bar, the way a live candle grows: the displayed bar's open
     * from the first step, the finer extremes and close within its high and low,
     * and volume no more than its volume. A forming bar never shows a price its
     * closed bar denies.
     *
     * Only the first driven series forms partially. Followers are cut to completed
     * buckets, because the controller cannot know how to half-aggregate an
     * arbitrary one: a volume histogram is summed, not OHLC-merged. The partial
     * bar reaches the host as `ReplayState.bar` on every frame, so a host that
     * wants a growing volume bar writes it from there.
     */
    subBars?: readonly Bar[];
    /**
     * Form a displayed bar that no finer bar covers over simulated steps instead
     * of landing it whole: the 5-minute bars older than the 1-minute history a feed
     * keeps, or every bar when there is no finer feed at all. The path runs from
     * the open to the nearer extreme, the other extreme and the close, held inside
     * the bar like every forming bar (see `subBars`), and closes on the bar itself.
     * Real finer bars always win where they exist. `ReplayState.simulated` says
     * which steps are simulated. Off by default, so a bar without finer data takes
     * one step as before.
     */
    simulate?: ReplaySimulation;
    /** Bar to open at (0-based). Default 0. */
    startIndex?: number;
    /** Wall-clock milliseconds per bar at speed 1. Default 1000. */
    barMs?: number;
    /** Initial speed multiplier. Default 1. */
    speed?: number;
    /** Called on every playhead move, after the chart has been updated. */
    onFrame?: ((state: ReplayState) => void) | undefined;
    /** Playback clock. Default `performance.now`. */
    now?: () => number;
    /**
     * Playback timer. Default `setInterval`, with the interval held from 1 ms to
     * 2^31 - 1 ms, the longest a platform timer waits (a longer one fires at once).
     */
    scheduler?: ReplayScheduler;
}
export declare class ReplayController {
    private readonly _chart;
    private readonly _series;
    private readonly _bars;
    /** What each driven series held before replay took over, for `stop()`. */
    private readonly _restore;
    private readonly _restoreConfirmation;
    private readonly _view;
    private readonly _onFrame;
    private readonly _now;
    private readonly _schedule;
    private readonly _barMs;
    private readonly _startIndex;
    private readonly _timeline;
    private readonly _startTime;
    private _time;
    private _pointIndex;
    private readonly _subBars;
    /**
     * For each displayed bar, where its sub-bars start in `_subBars` and how many
     * there are. Built once: the alternative is a binary search per step, on a
     * path that runs on every played frame.
     *
     * A bucket with no sub-bars takes one step and shows the displayed bar, so a
     * gap in the finer feed costs that bar its formation, not its existence.
     */
    private readonly _subStart;
    private readonly _subCount;
    private readonly _intra;
    /** Steps a bar without finer data takes under `simulate`; 0 when off. */
    private readonly _simSteps;
    private _speed;
    private _index;
    /** Step within the forming bar, 0-based. Always 0 without `subBars`. */
    private _sub;
    private _playing;
    /** True once replay owns the chart's data; false before start and after stop. */
    private _active;
    private _transition;
    private _cancel;
    private _interval;
    /** Clock reading the last advance was charged to; keeps playback drift-free. */
    private _lastAdvance;
    /** Stops listening for the chart's end; held only while replay owns its data. */
    private _release;
    /**
     * Constructing the controller **enters replay**: it snapshots the chart's data
     * and viewport and immediately shows `startIndex`. That is the gesture a
     * replay button makes, and it means the snapshot is taken before anything has
     * moved, so `stop()` can put the user back exactly where they were.
     */
    constructor(chart: ReplayChartHost, options?: ReplayOptions);
    /**
     * Map every sub-bar onto the displayed bar whose bucket it falls in.
     *
     * The displayed bars' own times are the bucket starts, so one forward pass
     * over both sorted arrays does it. A sub-bar before the first displayed bar
     * belongs to no bucket and is dropped rather than folded into bar 0, which
     * would open that bar at a price the chart never showed.
     */
    private _buildBuckets;
    /** How many steps the bar at `index` takes. At least one, always. */
    private _steps;
    /** Whether the bar at `index` forms along the simulated path. */
    private _simulated;
    /** The bar shown at step `sub` of `index`, for a step before its last. */
    private _formingAt;
    /**
     * Jump the playhead to a bar. Out-of-range values clamp to the session.
     *
     * A seek lands on a **complete** bar even under intra-bar replay: scrubbing to
     * a half-formed candle is not a position anyone asks for, and it would make
     * the same slider position mean different things on the way past.
     */
    seek(index: number): void;
    /** Project only observations available by these UTC seconds. Requires timing. */
    seekTime(time: number): void;
    /** Availability clock in timed mode; the displayed bar's timestamp in legacy mode. */
    time(): number | null;
    /** Observation timestamps for a shared clock. Requires timing; returns a copy. */
    timePoints(): readonly number[];
    /**
     * Move `n` steps forward. Stops dead at the end of the session.
     *
     * A step is one displayed bar normally, and one sub-bar under intra-bar
     * replay, so the transport button means "advance the chart by the smallest
     * amount it can show" in both modes.
     */
    step(n?: number): void;
    /** Move `n` steps back. Stops dead at the first bar. */
    stepBack(n?: number): void;
    /**
     * Move the playhead `delta` steps, carrying across bar boundaries.
     *
     * Written as a walk rather than arithmetic on a flat step count because
     * buckets hold different numbers of sub-bars: a session with a gap, or a
     * partial first bucket, has no constant steps-per-bar to divide by.
     */
    private _advance;
    /**
     * Start (or re-speed) playback. Calling it on the last bar plays nothing and
     * reports `replay:end` instead of arming a timer that could never advance.
     */
    play(options?: {
        speed?: number;
    }): void;
    /** Halt playback, leaving the playhead (and the chart) where it is. */
    pause(): void;
    /**
     * Leave replay: every driven series gets its pre-replay data back and the
     * viewport is restored to the pixel, so a user who exits does not lose their
     * place. Safe to call twice; a later `seek`/`step`/`play` re-enters replay
     * from `startIndex`.
     */
    stop(): void;
    state(): ReplayState;
    /**
     * Put the chart at `index`. Every transition goes through here (seek, step
     * and each played frame alike), so arriving at a bar leaves the chart in the
     * same state however the user got there.
     */
    private _apply;
    private _write;
    /**
     * One timer tick. The number of bars owed comes from the clock, not from the
     * tick count, so a coarse or throttled timer still plays at the requested
     * speed, and a host may drive this from rAF instead with no change here.
     */
    private readonly _tick;
    /**
     * The chart is gone: there is nothing to restore to and nothing to draw on,
     * so the clock stops and the controller leaves replay without writing. A
     * write in progress sees the transition move and goes no further.
     */
    private readonly _gone;
    /** True on the last step of the last bar, which is where playback stops. */
    private _atEnd;
    /** The session is over: stop the timer and tell the host once. */
    private _end;
    private _stopTimer;
}
