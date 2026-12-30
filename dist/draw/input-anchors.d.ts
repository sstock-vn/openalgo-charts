import type { IndicatorApi, PriceScaleId } from '../index.js';
import type { DrawingChartHost } from './controller-types.js';
/** Where a study's price input is picked and anchored: a pane, and a scale on it. */
export interface StudyInputTarget {
    paneIndex: number;
    priceScaleId: PriceScaleId;
}
/** The slice of the chart the anchors need. `Chart` satisfies it. */
type InputAnchorHost = Pick<DrawingChartHost, 'on' | 'addPrimitive' | 'removePrimitive' | 'dataLayer' | 'indicators' | 'panes'>;
/**
 * One anchor move as an undo step, walked by the drawing history or by the
 * host's timeline it was handed to (`DrawingController.delegateInputAnchorSteps`).
 * Each call writes the other side's point, and is false, writing nothing, once
 * the study no longer holds the point it starts from.
 */
export interface InputAnchorStep {
    undo(): boolean;
    redo(): boolean;
}
/**
 * The pane and scale a study's `price` input is picked on and anchored to,
 * or null when that cannot be told. An explicit `pick` target with both
 * halves is used as given. Otherwise the study's own plots decide: the price
 * belongs where they are drawn, which must be one scale on one pane (and
 * inside any half the descriptor did name), since a price read off the wrong
 * scale is a different number.
 */
export declare function studyInputTarget(chart: {
    panes?(): readonly unknown[];
}, study: IndicatorApi, key: string): StudyInputTarget | null;
/**
 * Keeps one handle per anchored input of every study on the chart, moves it
 * while it is dragged, and commits the release as one settings patch.
 * @internal Built and owned by `DrawingController`.
 */
export declare class InputAnchors {
    private readonly _chart;
    private readonly _hooks;
    private readonly _handles;
    /**
     * The point each anchored input of every study holds, hidden or not, and
     * the study object it was read from: a point that differs at the next sync
     * was written by someone else. The anchors' own writes note theirs first.
     */
    private readonly _points;
    private readonly _off;
    private _drag;
    private _picking;
    private _destroyed;
    constructor(_chart: InputAnchorHost, _hooks: {
        record(step: InputAnchorStep, outside: boolean): void;
        placing(): boolean;
    });
    destroy(): void;
    private _live;
    private _study;
    private _scaleOf;
    /** Add, move and retire handles to match the studies on the chart now. */
    private _sync;
    /**
     * Note the point one anchored input holds now, and record a move someone
     * else wrote since the last sync (a settings dialog's Pick point, a price
     * typed in) as one step, the way a drag is. A study first seen, or seen as
     * a new object under the same id, only has its point noted. A study the
     * user may not configure was moved by its host, whose act is no step.
     */
    private _watch;
    private _refresh;
    private _handle;
    /**
     * The point a pointer means, as the study stores it: the time of the bar
     * under it, since a time between two bars matches none, and both halves
     * held inside the bounds the inputs declare. Null when either is missing.
     */
    private _point;
    /**
     * Move one anchor to a point the way a drag release does, for a control of
     * the host's that sets the point another way (a pick): snapped, held in
     * bounds, refused for a study the user may not configure, and recorded as
     * one step. False when there is no such anchor, the move is refused, or the
     * study already holds the point.
     */
    move(studyId: string, key: string, time: number, price: number): boolean;
    private _onDragStart;
    private _onDrag;
    private _onDragEnd;
    /**
     * Write `to` over `from` in one patch, as the user: a study the user may not
     * configure refuses it. False when the study is gone, refuses, or no longer
     * holds `from` (an edit elsewhere since), which is how an undo step that
     * stopped describing the chart lets the press go on to the one before it.
     */
    private _apply;
    private _cancelDrag;
}
export {};
