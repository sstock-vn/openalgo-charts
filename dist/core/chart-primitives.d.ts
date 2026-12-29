import type { ChartEventOptions } from './chart-types.js';
import type { Chart } from './chart.js';
import type { SeriesRecord } from '../model/series.js';
import type { IndicatorEditOptions } from '../model/indicator-policy.js';
import type { IPrimitive, PrimitiveAnchor } from '../primitives/primitive.js';
import { EventMarkers, type ChartEvent } from '../primitives/event-markers.js';
/**
 * The slice of the chart the primitives, the series band and the event strip
 * read, write and drive. The chart itself is the host: each member carries the
 * name and the type of the chart's own, so the moved code reads as it did in
 * chart.ts, and a member the chart renames or retypes fails to compile here.
 * The writable fields are the chart's own, assigned here.
 */
export interface PrimitivesHost {
    readonly _panes: Chart['_panes'];
    readonly _indicators: Chart['_indicators'];
    readonly _primary: Chart['_primary'];
    readonly _seriesRecords: Chart['_seriesRecords'];
    readonly _seriesOwners: Chart['_seriesOwners'];
    readonly _legends: Chart['_legends'];
    readonly _anchored: Chart['_anchored'];
    readonly _statusLine: Chart['_statusLine'];
    readonly _legendIconSize: Chart['_legendIconSize'];
    readonly isDestroyed: Chart['isDestroyed'];
    readonly hasOpenInterest: Chart['hasOpenInterest'];
    _events: Chart['_events'];
    _eventMarkers: Chart['_eventMarkers'];
    _eventPane: Chart['_eventPane'];
    _sourceAbove: Chart['_sourceAbove'];
    /** The chart's other collaborators, whose methods this code calls directly. */
    readonly _layout: Chart['_layout'];
    readonly _legendStack: Chart['_legendStack'];
    readonly _studies: Chart['_studies'];
    _primaryIndex: Chart['_primaryIndex'];
    _bottomPaneIndex: Chart['_bottomPaneIndex'];
    _paneLayout: Chart['_paneLayout'];
    _policyAllows: Chart['_policyAllows'];
    seriesStack: Chart['seriesStack'];
    removePrimitive: Chart['removePrimitive'];
    invalidate: Chart['invalidate'];
    on: Chart['on'];
    _emit: Chart['_emit'];
}
export declare class ChartPrimitives {
    private readonly _host;
    readonly _eventVisible: ChartEventOptions;
    constructor(host: PrimitivesHost);
    setEvents(events: readonly ChartEvent[], paneIndex?: number): void;
    _ensureEventMarkers(): EventMarkers;
    _syncEvents(): void;
    seriesStack(paneIndex: number): string[];
    moveInSeriesStack(id: string, target: string, where: 'above' | 'below', options: IndicatorEditOptions): boolean;
    setPrimitiveStackAbove(primitive: IPrimitive, above: string | null): boolean;
    /** Each series of a pane that belongs to one of its series-band entries, with that entry's id. */
    private _stackOwners;
    /** The series an entry paints last on a pane: what a primitive placed above it paints after. */
    _stackSlot(paneIndex: number, entry: string): SeriesRecord | undefined;
    /**
     * Put the price source where it was placed: directly above its study, or
     * behind every study of its pane. A source nobody placed stays where it was
     * added. Host series keep their slots, so only the source record moves, and
     * only when it is out of place.
     */
    _placeSource(): void;
    /**
     * The study directly below the source, read from the band as it stands:
     * how the source keeps its place when the study it sat on leaves the pane.
     */
    _reanchorSource(): void;
    /** The pane a chart anchor currently resolves to. */
    _anchorTarget(anchor: PrimitiveAnchor): number;
    /**
     * The pane that wears the price pane's furniture: the primary pane while it
     * is on screen, else the pane at the top, which is the one maximized over
     * it. A host's symbol line and OHLC readout describe the price, so they,
     * the study count, the background text and the legend offset belong with
     * the price pane wherever it sits, and the price pane is hidden only while
     * another pane fills the chart in its place.
     */
    _priceCornerIndex(): number;
    /**
     * Move every chart-anchored primitive to the pane its anchor now names.
     *
     * Called after anything that changes which pane sits at an edge or holds the
     * price: a pane added, removed, moved, collapsed or maximized. Maximize matters
     * most and is the case a host cannot easily handle itself: it HIDES the other
     * panes, so a mark pinned to the price pane vanishes with it rather than
     * merely sitting in the wrong place.
     */
    _rehomeAnchored(): void;
    _addPrimitive(paneIndex: number, primitive: IPrimitive): void;
    removePrimitive(primitive: IPrimitive): void;
}
