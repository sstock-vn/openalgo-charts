import type { WidgetContext } from './context.js';
export type PanelDockId = 'data' | 'objects' | 'watchlist' | 'news';
export interface PanelDockState {
    panel: PanelDockId | null;
    width: number;
}
export interface PanelDockContent {
    initialFocus?: HTMLElement;
    destroy(): void;
}
export interface PanelDockOptions {
    data(host: HTMLElement): PanelDockContent;
    objects(host: HTMLElement): PanelDockContent;
    /** Named symbol lists. Its tab appears only when this is supplied. */
    watchlist?(host: HTMLElement): PanelDockContent;
    /** The chart instrument's news. Its tab appears only when this is supplied. */
    news?(host: HTMLElement): PanelDockContent;
    state?: unknown;
    onChange?(state: PanelDockState): void;
}
export interface PanelDockHandle {
    el: HTMLElement;
    open(panel: PanelDockId, focus?: boolean): void;
    close(): void;
    toggle(panel: PanelDockId): void;
    state(): PanelDockState;
    restore(state: unknown): void;
    destroy(): void;
}
/** Older documents have no dock; malformed preferences cannot hide the plot. */
export declare function sanitizePanelDockState(raw: unknown): PanelDockState;
/** A host-owned information dock. It mounts just one content observer at a time. */
export declare function mountPanelDock(ctx: WidgetContext, stage: HTMLElement, opts: PanelDockOptions): PanelDockHandle;
export declare const PANEL_DOCK_CSS = "\n.oac-widget .oac-panel-dock { position: relative; flex: none; min-width: 0; min-height: 0; display: flex; flex-direction: column; background: var(--oac-panel); border-left: 1px solid var(--oac-bd); }\n.oac-widget .oac-panel-dock__header { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 9px 10px; border-bottom: 1px solid var(--oac-bd-soft); flex: none; }\n.oac-widget .oac-panel-dock__tabs { display: flex; flex-wrap: wrap; gap: 3px; min-width: 0; }\n.oac-widget .oac-panel-dock__tabs .oac-btn, .oac-widget .oac-panel-dock__close { padding: 0 6px; }\n.oac-widget .oac-panel-dock__tabs .oac-btn { border-color: transparent; background: transparent; }\n.oac-widget .oac-panel-dock__tabs .oac-btn[aria-pressed=\"true\"] { background: var(--oac-elev); color: var(--oac-tx); border-color: var(--oac-bd); }\n.oac-widget .oac-panel-dock__close { color: var(--oac-mut); }\n.oac-widget .oac-panel-dock__body { overflow: auto; min-height: 0; flex: 1 1 auto; overscroll-behavior: contain; }\n.oac-widget .oac-panel-dock__resize { position: absolute; z-index: 2; top: 0; bottom: 0; left: -4px; width: 8px; cursor: col-resize; touch-action: none; }\n.oac-widget .oac-panel-dock__resize:hover, .oac-widget .oac-panel-dock__resize:focus-visible { background: var(--oac-ring-soft); }\n.oac-widget .oac-panel-dock[data-sheet=\"true\"] { position: absolute !important; inset: 0 !important; width: 100% !important; max-width: none !important; height: 100%; max-height: none; transform: none !important; border: 0; border-radius: 0; }\n.oac-widget .oac-panel-dock[data-sheet=\"true\"] .oac-panel-dock__header { padding: 12px; }\n.oac-widget .oac-panel-dock[data-sheet=\"true\"] .oac-btn { min-height: 40px; }\n.oac-widget .oac-panel-dock__body > .oac-objects { width: auto; max-width: none; border: 0; box-shadow: none; }\n";
