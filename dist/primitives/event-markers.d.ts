/** Time-anchored event badges. Event feeds and detail loading belong to the host. */
import type { IPrimitive, PrimitiveHost, PrimitiveRenderContext, PrimitiveHit, ZOrder } from './primitive.js';
export interface EventDetailField {
    label: string;
    value: string;
}
/** A run of text in a rich block, shown as text: nothing in it is read as markup. */
export interface EventDetailSpan {
    text: string;
    strong?: boolean;
    em?: boolean;
    /** Opened in a new tab when it is an absolute http or https URL; any other value shows the text alone. */
    href?: string;
}
/** One plain run, or runs with emphasis and links. */
export type EventDetailInline = string | readonly EventDetailSpan[];
/** Rich detail content as structure, never as markup, so a feed's text cannot run as code. */
export type EventDetailBlock = {
    type: 'heading' | 'paragraph';
    text: EventDetailInline;
} | {
    type: 'list';
    items: readonly EventDetailInline[];
};
/** Detail content. Every string is plain text: none is interpreted as markup. */
export interface ChartEventDetails {
    summary?: string;
    fields?: readonly EventDetailField[];
    /** Headings, paragraphs and lists shown after the fields. */
    blocks?: readonly EventDetailBlock[];
}
export interface ChartEvent {
    /** Original UTC timestamp in seconds, including times between candles. */
    time: number;
    type: 'earnings' | 'dividend' | 'split' | 'news' | string;
    label: string;
    color?: string;
    id?: string;
    title?: string;
    details?: string | ChartEventDetails;
    group?: string;
}
export interface EventGroup {
    id: string;
    label: string;
    parentId?: string;
    /** Local visibility. A hidden ancestor also hides this group. */
    visible?: boolean;
}
export interface EventMarkersOptions {
    /** Combine nearby badges. Defaults to false. */
    clustering: boolean;
    /** Maximum distance between cluster members in CSS pixels, from 1 to 200. Default 18. */
    clusterRadius: number;
}
export interface EventMarkerDetails {
    id: string;
    cluster: boolean;
    /** Independent copies, in timestamp order. */
    events: ChartEvent[];
}
/** An event a caller can keep: the widget's details popup copies with this too. */
export declare function copyEvent(event: ChartEvent): ChartEvent;
export declare class EventMarkers implements IPrimitive {
    private _entries;
    private _groups;
    private _options;
    private _host;
    private _positions;
    private _hits;
    private _providedIds;
    private _duplicateIds;
    private _width;
    private _height;
    constructor(options?: Partial<EventMarkersOptions>);
    attached(host: PrimitiveHost): void;
    detached(): void;
    zOrder(): ZOrder;
    /** Replace data atomically. Caller mutations never change installed events. */
    setEvents(events: readonly ChartEvent[]): void;
    events(): ChartEvent[];
    /** Replace the hierarchy; duplicate IDs, missing parents and cycles are rejected. */
    setGroups(groups: readonly EventGroup[]): void;
    groups(): EventGroup[];
    setGroupVisible(id: string, visible: boolean): void;
    /** Ungrouped events and group IDs not yet configured remain visible. */
    isGroupVisible(id: string): boolean;
    setOptions(options: Partial<EventMarkersOptions>): void;
    options(): EventMarkersOptions;
    /** Resolve only hits from the latest layout, with independent member details. */
    detailsForHit(externalId: string): EventMarkerDetails | null;
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
    hitTest(x: number, y: number): PrimitiveHit | null;
    private _invalidate;
}
