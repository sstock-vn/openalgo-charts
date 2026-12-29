import type { Bar } from './bar.js';
import type { IndicatorAlertContext, IndicatorAlertPayload, IndicatorAlertSpec, IndicatorCalcContext, IndicatorSettings, IndicatorValues } from './indicator-registry.js';
/** What a declared alert delivers before the instance adds whose it is. */
type PolicyAlert = Omit<IndicatorAlertPayload, 'indicatorId' | 'instanceId'>;
/** Original calculation inputs and an ownership fence supplied by the instance. */
export interface IndicatorAlertPolicyPass {
    bars: readonly Bar[];
    values: IndicatorValues;
    settings: Readonly<IndicatorSettings>;
    calculation: IndicatorCalcContext;
    tailOnly: boolean;
    refresh: boolean;
    current(): boolean;
    /** The first bar this pass appended after an unchanged prefix; `bars.length` when it appended none. */
    from: number;
    /** A study computed on the bars under a transform: those bars, and the one each element reads. */
    sampled?: {
        bars: readonly Bar[];
        sourceIndex: readonly number[];
    } | null;
}
/**
 * What an alert judges at `index`: the bars and outputs through it. A bar
 * before the newest is judged as it stood when it was the newest, so a pass
 * that appended several bars reads each the way separate appends would have.
 */
export declare function alertContext(bars: readonly Bar[], values: IndicatorValues, settings: Readonly<IndicatorSettings>, index: number): IndicatorAlertContext;
/**
 * The time of the bar the study read at each element, the time an alert's
 * marks are kept in: the element's own, or for a study computed on the bars
 * under a transform the source bar its values were read at. The elements that
 * one source bar completed all read that bar, so they are one bar of the
 * study, judged once, at the first of them.
 */
export declare function studyBarTime(bars: readonly Bar[], sampled?: IndicatorAlertPolicyPass['sampled']): (index: number) => number;
/** Explicit policies only. The instance retains the omitted-frequency legacy path. */
export declare class IndicatorAlertPolicy {
    private readonly _entries;
    private readonly _legacyCalculations;
    private _initialized;
    private _native;
    private _sourceId;
    private _historyRevision;
    private _revision;
    private _replaying;
    private _epoch;
    constructor(specs: readonly IndicatorAlertSpec[]);
    /** Evaluate one observed calculation. There is no timer or notification transport. */
    evaluate(pass: IndicatorAlertPolicyPass, emit: (payload: PolicyAlert) => void): void;
    /**
     * The newest bar was dated again at `to` and is the same bar: a transformed
     * chart's forming element moved forward by a newer source bar. A bar it
     * already delivered or closed stays delivered or closed at its new time.
     */
    redate(from: number, to: number): void;
    private _seed;
    private _judgeClose;
    /** The elements whose bar has closed and is still to judge, the first element that reads each. */
    private _closeIndices;
}
export {};
