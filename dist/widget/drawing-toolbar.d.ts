import type { Drawing, SettingsField } from '../draw/index.js';
import { type WidgetContext } from './context.js';
import { type DrawingTemplates } from './drawing-templates.js';
import { type DrawingToolbarConfig } from './drawing-toolbar-config.js';
export interface DrawingToolbarOptions {
    /** The chart's container; the toolbar keeps inside it. Default: the chart's own. */
    chart?: HTMLElement;
    /** Saved looks, for the template rows of the more menu. */
    templates?: DrawingTemplates | null;
    /** The host's layout: controls, position, widths, more rows. Since 2.7.5. */
    config?: DrawingToolbarConfig | undefined;
}
export interface DrawingToolbarHandle {
    readonly el: HTMLElement;
    /** Read the selection again: values, enabled states and position. */
    refresh(): void;
    destroy(): void;
}
/** Widths offered in the width menu: the steps a stroke visibly changes at. */
export declare const TOOLBAR_LINE_WIDTHS: readonly number[];
declare const MIXED: unique symbol;
type Across<T> = T | typeof MIXED | undefined;
/**
 * The value every drawing agrees on at `path`, `MIXED` when they differ, or
 * undefined when none has the field. Values are compared as JSON, so two
 * equal colours written the same way are one value.
 */
export declare function valueAcross(drawings: readonly Drawing[], field: SettingsField, themeLine: string): Across<unknown>;
/**
 * Mount the toolbar in `host` (the widget's stage), right after the chart in
 * the tab order, so Tab from the focused chart reaches it.
 */
export declare function mountDrawingToolbar(ctx: WidgetContext, host: HTMLElement, opts?: DrawingToolbarOptions): DrawingToolbarHandle;
/** Append beside the shared widget styles when mounting the toolbar yourself. */
export declare const DRAWING_TOOLBAR_CSS = "\n.oac-widget .oac-drawbar { position: absolute; z-index: 25; display: flex; align-items: center; gap: 2px; padding: 3px;\n  background: var(--oac-panel); border: 1px solid var(--oac-bd); border-radius: 9px; box-shadow: var(--oac-shadow); }\n.oac-widget .oac-drawbar .oac-btn { height: 28px; }\n.oac-widget .oac-drawbar .oac-sep { height: 18px; margin: 0 3px; }\n.oac-widget .oac-drawbar__color { margin: 0 2px; }\n.oac-widget .oac-drawbar__handle { align-self: stretch; width: 10px; margin: -3px 0 -3px -3px; cursor: grab; border-radius: 4px 0 0 4px;\n  background: radial-gradient(circle, var(--oac-tx-2, #9598a1) 1px, transparent 1.5px) 1px 2px / 4px 4px; opacity: .7; }\n.oac-widget .oac-drawbar__handle:active { cursor: grabbing; }\n.oac-widget .oac-drawbar__width { min-width: 44px; padding: 0 7px; font-size: 11.5px; font-variant-numeric: tabular-nums; color: var(--oac-tx); }\n.oac-widget .oac-drawbar .is-mixed { color: var(--oac-mut); font-style: italic; }\n.oac-widget .oac-drawbar .oac-btn[aria-pressed=\"mixed\"] { border-color: var(--oac-on-bd); border-style: dashed; }\n.oac-widget.is-mobile .oac-drawbar { display: none; }\n/* The properties dialog edits the same selection in full; two surfaces for it would sit on each other. */\n.oac-widget:has(.oac-layer > .oac-props) .oac-drawbar { visibility: hidden; }\n";
export {};
