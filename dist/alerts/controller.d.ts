import type { Alert, AlertChartHost, AlertControllerOptions, AlertInput, AlertPatch, AlertAvailability, AlertsDocument } from './types.js';
/** Headless, chart-owned trader alerts. Hosts subscribe to alert:triggered for delivery. */
export declare class AlertController {
    private readonly _chart;
    private readonly _records;
    /** The alert whose line the pointer is over, for a key that acts on it. */
    private _hovered;
    private readonly _off;
    private readonly _now;
    private readonly _drawings;
    /** Whether a spent alert keeps its line; the host's choice, default 'show'. */
    private readonly _spentLines;
    private readonly _visuals;
    private _timer;
    private _timerAt;
    private _paused;
    private _restoring;
    private _replay;
    private _destroyed;
    private _revision;
    private _drag;
    constructor(_chart: AlertChartHost, options?: AlertControllerOptions);
    private _dragAvailability;
    /**
     * The alert the pointer is over, or none.
     *
     * Offered so a host can bind a key to it. The controller does not bind keys
     * itself: it owns no input and a chart embedded without the widget shell has
     * its own idea of what a keystroke means.
     */
    hovered(): string | undefined;
    private _dragPrice;
    private _startDrag;
    private _cancelDrag;
    /** Market evaluation keeps the committed source until a moved, owned gesture ends. */
    private _onDrag;
    add(input: AlertInput): Alert;
    update(id: string, patch: AlertPatch): Alert | undefined;
    remove(id: string): boolean;
    private _remove;
    list(): Alert[];
    toJSON(): AlertsDocument;
    /** Validate the complete replacement before touching current alerts or their visuals. */
    fromJSON(input: unknown): void;
    private _saveState;
    /** Availability is independent of lifecycle state; disabled records can still have valid anchors. */
    availability(id: string): AlertAvailability;
    enable(id: string): Alert | undefined;
    disable(id: string): Alert | undefined;
    /** Explicit host pause is independent of replay and never delivers a backlog. */
    setPaused(paused: boolean): void;
    destroy(): void;
    /**
     * Whether a drawing alert has lost its drawing. Only an alert on the
     * instrument the chart shows can tell: a host that keeps drawings per
     * instrument has another instrument's drawings off the chart, and an id in
     * one instrument's document may name an unrelated drawing in another's. So
     * an alert set on another instrument keeps its drawing reference, waits
     * without evaluating, and is judged when its instrument is back.
     */
    private _drawingGone;
    /** The slot the chart keeps its price pane in now; it moves, so it is never kept. */
    private _pricePane;
    private _assertAlive;
    private _seed;
    private _seedAll;
    private _onObjects;
    private _syncVisual;
    private _onData;
    /**
     * Where a replacement of the primary bars resumes a record: after the element
     * it last judged, or at that element when the replacement revised it.
     * Undefined seeds the record instead. A replacement without that element is
     * another series. One that only extends it is judged once the record has
     * watched the series grow: until then the bars it brings closed before
     * anyone looked, as when a warm load extends its cached bars. A front trimmed
     * at a retention cap is judged regardless, since every new bar arrives that
     * way there.
     */
    private _resumeAt;
    /**
     * The first element of this update a record has not judged. An update that
     * still has the record's tail at its index, at its time or later (a forming
     * Kagi vertex or range bar is dated again as bars arrive), appended the
     * elements after it: the tail is judged again only when it changed, then
     * each newer element. Fewer bars, or a tail that moved because history
     * changed, leave nothing to attribute, and the update is judged as one to
     * the newest element against the tail the record last saw.
     */
    private _firstNew;
    /**
     * Judge `bars[index]` for one record, as the single update that brought it
     * would have: an element newer than the record's tail closes the one before
     * it, and a touch is measured from that tail. Returns whether a checkpoint
     * moved.
     */
    private _judge;
    private _plot;
    private _reading;
    private _closedMatch;
    private _touchMatch;
    private _barMatch;
    private _drawingValue;
    private _drawingTouch;
    private _trigger;
    private _expireDue;
    private _clearTimer;
    private _scheduleExpiry;
}
