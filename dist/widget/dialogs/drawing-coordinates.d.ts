import { type WidgetContext } from '../context.js';
export interface DrawingCoordinatesHandle {
    readonly el: HTMLElement;
    /** Read the drawings again; a row being edited keeps what is typed in it. */
    refresh(): void;
    destroy(): void;
}
/** A typed price: digits with an optional sign and decimal point; thousands separators and spaces are ignored. */
export declare function parseTypedPrice(text: string): number | null;
/**
 * A price as the field shows it: rounded to `digits`, the series precision
 * the axis and the status line print at, never in exponent form. Since 2.7.5
 * an off-grid price is rounded too; the field is written back only when its
 * text changed, so the anchor keeps its full value.
 */
export declare function formatAnchorPrice(price: number, digits: number): string;
/**
 * Render the anchors of `ids()` into `host`. `why` is the reason the
 * selection cannot be edited, or null; with one, every field is read-only.
 */
export declare function mountDrawingCoordinates(ctx: WidgetContext, host: HTMLElement, ids: () => readonly string[], why: () => string | null): DrawingCoordinatesHandle;
export declare const DRAWING_COORDINATES_CSS = "\n.oac-widget .oac-coords { display: flex; flex-direction: column; gap: 4px; min-width: 0; }\n.oac-widget .oac-coords__head, .oac-widget .oac-coords__fields { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr) minmax(0, 1fr); align-items: center; gap: 6px; }\n.oac-widget .oac-coords__head { order: -1; color: var(--oac-faint); font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: .5px; padding: 2px 0 0; }\n.oac-widget .oac-coords__zone { margin: 0 0 4px; color: var(--oac-faint); font-size: 11px; }\n.oac-widget .oac-coords__row { display: flex; flex-direction: column; gap: 3px; }\n.oac-widget .oac-coords__label { color: var(--oac-mut); font-size: 11px; }\n.oac-widget .oac-coords input { min-width: 0; width: 100%; height: var(--oac-ctl-h); padding: 0 6px; border: 1px solid var(--oac-bd);\n  border-radius: var(--oac-radius); background: var(--oac-elev); color: var(--oac-tx); color-scheme: inherit; font-variant-numeric: tabular-nums; }\n.oac-widget .oac-coords input:disabled { opacity: .6; cursor: not-allowed; }\n.oac-widget .oac-coords .oac-input-error { margin: 0; }\n.oac-widget .oac-coords__note { margin: 4px 0; color: var(--oac-mut); font-size: 12px; overflow-wrap: anywhere; }\n";
