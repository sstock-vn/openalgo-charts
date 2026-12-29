import { type ReplayChartHost, type ReplayOptions, type ReplayScheduler, type ReplayState } from './controller.js';
import type { ReplayTiming } from './timeline.js';
export type ReplayScope = 'focused' | 'all';
/** Chart implements this; headless hosts may supply the lifecycle hooks too. */
export interface ReplayGroupChartHost extends ReplayChartHost {
    readonly isDestroyed?: boolean;
    on?(event: 'destroy', callback: () => void): () => void;
}
export interface ReplayGroupMember {
    id: string;
    chart: ReplayGroupChartHost;
    /** Transport and clock options belong to the group. */
    options: Pick<ReplayOptions, 'series' | 'bars' | 'subBars' | 'onFrame'> & {
        timing: ReplayTiming;
    };
}
export interface ReplayGroupState {
    active: boolean;
    destroyed: boolean;
    scope: ReplayScope;
    focusedId: string;
    /** UTC availability time, or null when the active histories have no observations. */
    time: number | null;
    /** Index in the union of active observation times; -1 before the first. */
    index: number;
    total: number;
    playing: boolean;
    speed: number;
    members: readonly {
        id: string;
        active: boolean;
        state: ReplayState;
    }[];
}
export interface ReplayGroupOptions {
    /** Default focused. Changing toolbar focus alone does not redirect replay. */
    scope?: ReplayScope;
    /** Default the first member. */
    focusedId?: string;
    startTime?: number;
    /** Wall-clock milliseconds per observation at speed 1. Default 1000. */
    barMs?: number;
    speed?: number;
    now?: () => number;
    scheduler?: ReplayScheduler;
    /**
     * Runs after all active charts reach a frame or transport transition. One that
     * throws ends replay, as any failure inside a transport call does: the group
     * restores its charts, destroys itself and rethrows.
     */
    onChange?: (state: ReplayGroupState) => void;
}
/** One opt-in clock driving validated ReplayControllers by availability time. */
export declare class ReplayGroup {
    private _members;
    private _activeIds;
    private _times;
    private _scope;
    private _focusedId;
    private _time;
    private _startTime;
    private _active;
    private _destroyed;
    private _playing;
    private _busy;
    private _closing;
    private _revision;
    private _speed;
    private readonly _barMs;
    private readonly _now;
    private readonly _scheduler;
    private readonly _onChange?;
    private _cancel;
    private _clockRevision;
    private _lastAdvance;
    private _pending;
    constructor(members: readonly ReplayGroupMember[], options?: ReplayGroupOptions);
    state(): ReplayGroupState;
    seekTime(time: number): void;
    /** Seek an observation index, clamped to the active timeline. */
    seek(index: number): void;
    step(n?: number): void;
    stepBack(n?: number): void;
    private _move;
    setScope(scope: ReplayScope, focusedId?: string): void;
    play(options?: {
        speed?: number;
    }): void;
    pause(): void;
    /** Restore data/viewports, retaining the captured session for later re-entry. */
    stop(): void;
    /** Restore surviving charts and release snapshots, listeners and ownership. */
    destroy(): void;
    private _validateScope;
    private _prepare;
    private _prepareEntering;
    private _install;
    private _wanted;
    private _rebuildTimes;
    private _check;
    private _apply;
    private _atEnd;
    private _tick;
    private _clearClock;
    private _emit;
    private _notify;
    private _execute;
    private _chartGone;
    private _cleanup;
}
