import type { Chart } from '../index.js';
import type { WidgetContext } from './context.js';
import { type WidgetTranslationOptions } from './localization.js';
export interface DataWindowRow {
    key: string;
    label: string;
    value: string;
    /** Null means absent, never an inferred zero. */
    raw: number | null;
}
export interface DataWindowSection {
    id: string;
    title: string;
    rows: DataWindowRow[];
}
export interface DataWindowSnapshot {
    symbol: string;
    exchange: string;
    time: number | null;
    timestamp: string;
    sections: DataWindowSection[];
}
export interface DataWindowOptions extends WidgetTranslationOptions {
    locale?: string | undefined;
}
export interface DataWindowHandle {
    el: HTMLElement;
    refresh(): void;
    destroy(): void;
}
/** Read an exact candle, or the latest when time is omitted. Does not change the crosshair. */
export declare function readDataWindow(chart: Chart, time?: number, options?: DataWindowOptions): DataWindowSnapshot;
/** Mount selectable readings in a host-owned panel. No polling or single-callback subscription. */
export declare function mountDataWindow(ctx: WidgetContext, host: HTMLElement): DataWindowHandle;
export declare const DATA_WINDOW_CSS = "\n.oac-widget .oac-data-window { padding: 12px; font-size: 12px; user-select: text; -webkit-user-select: text; }\n.oac-widget .oac-data-window__instrument { font-weight: 600; color: var(--oac-tx); overflow-wrap: anywhere; }\n.oac-widget .oac-data-window__time { font-size: 11px; color: var(--oac-mut); margin: 4px 0 14px; line-height: 1.5; }\n.oac-widget .oac-data-window__section + .oac-data-window__section { margin-top: 16px; }\n.oac-widget .oac-data-window__title { margin: 0 0 6px; padding: 0; font: 600 11px/1.4 var(--oac-font); color: var(--oac-mut); text-transform: uppercase; letter-spacing: .04em; }\n.oac-widget .oac-data-window__row { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; min-height: 26px; padding: 4px 0; }\n.oac-widget .oac-data-window__label { min-width: 0; overflow-wrap: anywhere; }\n.oac-widget .oac-data-window__value { font-variant-numeric: tabular-nums; text-align: right; overflow-wrap: anywhere; }\n.oac-widget .oac-data-window__value.is-unavailable { font-size: 11px; color: var(--oac-mut); }\n";
