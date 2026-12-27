import type { ChartEvent, ChartEventDetails, EventMarkerDetails } from '../index.js';
import { type OverlayStack } from './context.js';
import { type WidgetTranslationOptions } from './localization.js';
export type EventDetailsLoader = (event: ChartEvent, context: {
    signal: AbortSignal;
}) => Promise<ChartEventDetails | string | null>;
/** A button under an event's details. */
export interface EventDetailAction {
    /** Shown as text. */
    label: string;
    /** Called with a copy of the shown event, once the popup has closed. */
    run(event: ChartEvent): void;
}
export interface EventDetailsLabels {
    title: string;
    close: string;
    events: string;
    loading: string;
    empty: string;
    error: string;
}
export interface EventDetailsPopupOptions {
    /** Host-owned lookup. No request is made unless a loader is supplied. */
    loadDetails?: EventDetailsLoader;
    /** Receives the original UTC timestamp in seconds. Defaults to Asia/Kolkata. */
    formatTime?: (time: number) => string;
    labels?: Partial<EventDetailsLabels>;
    /** The buttons for an event, asked each time one is shown. None by default. */
    actions?: (event: ChartEvent) => readonly EventDetailAction[];
    /** Pass the widget context's stack to share focus, Escape and shortcut handling. */
    overlays?: OverlayStack;
    styleNonce?: string | undefined;
    /** Set false when the host already includes EVENT_DETAILS_CSS. */
    injectStyles?: boolean;
}
export declare const EVENT_DETAILS_CSS = "\n.oac-event-layer{position:absolute;inset:0;pointer-events:none;z-index:50}\n.oac-event-details{position:absolute;pointer-events:auto;box-sizing:border-box;width:340px;max-width:calc(100% - 16px);max-height:calc(100% - 16px);overflow:auto;background:var(--oac-panel,#171b23);color:var(--oac-tx,#d9dfe8);border:1px solid var(--oac-bd,#343b48);border-radius:8px;box-shadow:var(--oac-shadow,0 12px 32px #0005);font:12px/1.5 var(--oac-font,system-ui,sans-serif);scrollbar-width:thin;scrollbar-color:var(--oac-sb-thumb,#414958) var(--oac-panel,#171b23)}\n.oac-event-details::-webkit-scrollbar{width:6px;height:6px}\n.oac-event-details::-webkit-scrollbar-track{background:var(--oac-panel,#171b23)}\n.oac-event-details::-webkit-scrollbar-thumb{background:var(--oac-sb-thumb,#414958);border-radius:3px}\n.oac-event-details::-webkit-scrollbar-thumb:hover{background:var(--oac-sb-thumb-hover,#586276)}\n.oac-event-details__header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px;border-bottom:1px solid var(--oac-bd,#343b48)}\n.oac-event-details__heading{margin:0;font:600 12px/1.5 var(--oac-font,system-ui,sans-serif)}\n.oac-event-details button{font:inherit;cursor:pointer;border:1px solid var(--oac-bd,#343b48);border-radius:4px;padding:4px 8px;background:var(--oac-elev,#252c37);color:inherit;text-align:left}\n.oac-event-details button:hover{background:var(--oac-elev-2,#333d4b)}\n.oac-event-details button:focus-visible{outline:2px solid var(--oac-ring,#74a7fa);outline-offset:2px}\n.oac-event-details__members{display:flex;flex-wrap:wrap;gap:6px;padding:10px 12px 0}\n.oac-event-details__members button{max-width:100%;overflow-wrap:anywhere}\n.oac-event-details__members button[aria-pressed=\"true\"]{border-color:var(--oac-acc,#74a7fa);background:var(--oac-on-bg,#274263)}\n.oac-event-details__content{padding:12px;overflow-wrap:anywhere}\n.oac-event-details__title{margin:0 0 4px;font-size:14px;font-weight:600}\n.oac-event-details__time,.oac-event-details__status{color:var(--oac-mut,#a0aabc)}\n.oac-event-details__summary{white-space:pre-wrap;margin:10px 0 0}\n.oac-event-details__fields{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:5px 12px;margin:10px 0 0}\n.oac-event-details__fields dt{color:var(--oac-mut,#a0aabc)}\n.oac-event-details__fields dd{margin:0;text-align:right;white-space:pre-wrap}\n.oac-event-details__status{padding:0 12px 10px}\n.oac-event-details__status:empty{display:none}\n.oac-event-details__subhead{margin:10px 0 0;font-size:12px;font-weight:600}\n.oac-event-details__text,.oac-event-details__list{margin:6px 0 0}\n.oac-event-details__list{padding-left:18px}\n.oac-event-details a{color:var(--oac-acc,#74a7fa)}\n.oac-event-details__actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px;padding:0 12px 12px}\n.oac-event-details__actions:empty{display:none}\n";
/**
 * The popup's words in the host's language. The widget passes its own
 * translator, so a translated widget shows a translated popup; a host that
 * mounts the popup itself gets English, or its own `labels`.
 */
export declare function eventDetailsLabels(translation: WidgetTranslationOptions): EventDetailsLabels;
/**
 * A selectable event popup. Feed content is untrusted: every string becomes
 * text, and a link opens only an http or https URL. Destroy it when its host
 * is disposed.
 */
export declare class EventDetailsPopup {
    private readonly _container;
    private readonly _options;
    readonly element: HTMLElement;
    private readonly _doc;
    private readonly _overlays;
    private readonly _ownOverlays;
    private readonly _labels;
    private readonly _formatTime;
    private _close;
    private _abort;
    private _revision;
    private _disposed;
    private _events;
    private _members;
    private _content;
    private _status;
    private _actions;
    private _anchor;
    constructor(_container: HTMLElement, _options?: EventDetailsPopupOptions);
    /** Anchor coordinates are CSS pixels relative to the supplied container. */
    open(details: EventMarkerDetails, anchor?: {
        x: number;
        y: number;
    }): void;
    close(): void;
    destroy(): void;
    private _cancel;
    private _select;
    private _render;
    /** Text only: a feed's string never reaches the page as markup, and a link only as a vetted URL. */
    private _inline;
    private _position;
}
