/**
 * Drawings shared between linked charts of one instrument: a drawing made,
 * moved or removed on one chart is made, moved or removed on the others,
 * each with its own undo history. A shared drawing carries a lineage mark in
 * its props, so the link finds it again after a restore.
 */
import type { DrawingController, DrawingChartHost } from './controller.js';
/** Both fields must be known. A host may use its feed namespace as the exchange. */
export interface DrawingLinkContext {
    symbol?: string;
    exchange?: string;
}
/** Resolve a host-owned identity without modifying the chart's data context. */
export type DrawingLinkContextSource = DrawingLinkContext | (() => DrawingLinkContext | null | undefined);
export interface DrawingLinkOptions {
    enabled?: boolean;
}
export interface DrawingLinkChart extends Pick<DrawingChartHost, 'on' | 'primaryPaneIndex'> {
    readonly isDestroyed?: boolean;
    getDataContext?(): Readonly<DrawingLinkContext> | undefined;
}
/**
 * Existing local drawings stay local until `share` is called. Persisted shared
 * lineage reconnects across restores. Only price-pane drawings participate; time anchors
 * cross the boundary unchanged so each interval uses its own coordinate map.
 *
 * The price pane is each chart's own, in whatever slot that chart keeps it: one
 * chart can hold it at the top and another below its studies. A shared drawing
 * is therefore kept on slot 0 and put on each member's price pane as it is
 * applied there, never copied across by slot.
 *
 * A drawing pinned to the viewport never participates, and pinning a shared one
 * takes it out of the link on that chart alone: the other charts keep their copy.
 */
export declare class DrawingLinkGroup {
    private readonly _members;
    private _enabled;
    private _broadcasting;
    private _destroyed;
    constructor(options?: DrawingLinkOptions);
    options(): Required<DrawingLinkOptions>;
    add(chart: DrawingLinkChart, controller: DrawingController, context?: DrawingLinkContextSource): void;
    setOptions(options: DrawingLinkOptions): void;
    /** Report the current instrument. Unknown identity stops sharing immediately. */
    setContext(chart: DrawingLinkChart, context: DrawingLinkContext | undefined): void;
    /** Share selected ids, or every existing eligible drawing when ids are omitted. */
    share(chart: DrawingLinkChart, ids?: readonly string[]): number;
    has(chart: DrawingLinkChart): boolean;
    /** Committed drawings remain on peers; transient previews are discarded. */
    remove(chart: DrawingLinkChart): void;
    destroy(): void;
    /** The slot this member keeps its price pane in, read at each use because it moves. */
    private _pricePane;
    /** A shared drawing as it lands on one member: on that member's own price pane. */
    private _onPricePane;
    private _eligible;
    private _create;
    private _reconnect;
    private _change;
    /**
     * A shared drawing pinned to the screen leaves the link on this chart. Its
     * lineage mark goes too, or a restore would find the peers' copy by it and
     * pull the drawing back to where they keep it.
     */
    private _unlink;
    /**
     * An unbound drawing that carries this chart's lineage mark, while a peer
     * still holds that lineage, is one that left the link by being pinned and
     * came back by undo: the undo put the mark back but no binding. It joins
     * again, as the newest edit, so its state goes to the peers the way any
     * other undo on a linked drawing does. If the peers have since deleted
     * their copies it stays on this chart alone and loses the mark, since an
     * edit never brings back another chart's deletion, and a later restore
     * must not apply that deletion here. A mark no peer holds is left for a
     * peer that has yet to join, as after any restore.
     */
    private _rejoin;
    private _commit;
    private _preview;
    private _syncOrder;
    private _orderFrom;
    private _clearPreview;
    private _clearMemberPreviews;
    private _detachDrawings;
}
export declare function createDrawingLinkGroup(options?: DrawingLinkOptions): DrawingLinkGroup;
