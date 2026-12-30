import { type WidgetContext } from './context.js';
export interface ZoomBox {
    armed(): boolean;
    setArmed(on: boolean): void;
    /** Whether a zoom out has a view to go back to. */
    canZoomOut(): boolean;
    zoomOut(): void;
    destroy(): void;
}
export declare const ZOOM_BOX_CSS = "\n.oac-widget .oac-zoom-on { cursor: crosshair; }\n.oac-widget .oac-zoom-box { position: absolute; top: 0; bottom: 0; pointer-events: none; z-index: 4;\n  background: var(--oac-on-bg); border-left: 1px solid var(--oac-acc); border-right: 1px solid var(--oac-acc); }\n.oac-widget .oac-zoom-box--rect { bottom: auto; border: 1px solid var(--oac-acc); }\n";
/** `onChange` hears each arming, disarming, zoom and zoom out, for the controls that show them. */
export declare function createZoomBox(ctx: WidgetContext, target: HTMLElement, onChange: () => void, price?: boolean): ZoomBox;
