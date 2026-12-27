import type { Chart, ChartObjects } from '../index.js';
import { type WidgetContext } from './context.js';
import { type PanelHandle } from './form.js';
/** How the objects list looks (`WidgetOptions.objectsList`). Since 2.7.5. */
export interface ObjectsListLook {
    /**
     * `'panel'` (default): the dock's panel, or a modal card with Done when
     * there is no dock. `'dialog'`: a floating, draggable dialog with create
     * group and close in its head, opened even when the dock is on.
     */
    form?: 'panel' | 'dialog';
    /**
     * `'cards'` (default): each row a card with its kind, pane and every
     * action. `'compact'`: the tool's glyph and the name on one line, with
     * lock, show/hide and delete on hover; a click selects, a double-click
     * opens the drawing's settings.
     */
    rows?: 'cards' | 'compact';
}
/** {@link ObjectsListLook} on the widget's options. */
export interface WidgetObjectsOptions {
    /** How the objects list looks. Default: the panel with card rows, as before. Since 2.7.5. */
    objectsList?: ObjectsListLook;
}
export interface ObjectsPanelOptions extends ObjectsListLook {
    /** Overrides the widget's inventory for a custom host. The caller owns it. */
    objects?: ChartObjects;
    /** Runs once for either programmatic or overlay dismissal. */
    onClose?: () => void;
}
/**
 * Names that tell apart objects of one name, by id: the second listed "Trend
 * Line" is "Trend Line (2)", and a name nothing listed repeats carries no
 * number. Objects, the alert editor, study settings and the data export all
 * number through this, over the chart's own order (drawings back to front,
 * studies as the chart lists them), so one object carries one number wherever
 * it is named. Only listed items count, so a host's unlisted object never
 * moves a number a user has seen; one a list shows anyway is numbered after.
 */
export declare function numberedNames<T extends {
    readonly id: string;
}>(items: readonly T[], name: (item: T) => string, listed?: (item: T) => boolean): Map<string, string>;
/** The chart's studies named apart, as `numberedNames` says. */
export declare const studyNames: (chart: Chart) => Map<string, string>;
export interface ObjectsPanelContent {
    element: HTMLElement;
    initialFocus: HTMLElement;
    /** Group the selected drawings under `name` (a numbered "Group" without one). False when nothing was grouped. Since 2.7.5. */
    groupSelected(name?: string): boolean;
    destroy(): void;
}
/** Searchable object tree for a host-owned dock or sheet. */
export declare function createObjectsPanelContent(ctx: WidgetContext, opts?: ObjectsPanelOptions): ObjectsPanelContent;
/**
 * Open the object tree in the existing popup interface, or with `form:
 * 'dialog'` as a floating dialog that moves by its title bar and leaves the
 * chart usable around it.
 */
export declare function mountObjectsPanel(ctx: WidgetContext, anchor?: HTMLElement, opts?: ObjectsPanelOptions): PanelHandle;
/** Append beside the shared widget and dialog styles when mounting this panel. */
export declare const OBJECTS_PANEL_CSS = "\n.oac-widget .oac-objects { width: 440px; min-width: 0; }\n.oac-widget .oac-objects .oac-dialog__body { display: flex; flex-direction: column; gap: 8px; overflow: hidden; }\n.oac-widget .oac-objects-content { display: flex; flex-direction: column; min-height: 0; gap: 8px; }\n.oac-widget .oac-objects__pane-title { margin: 6px 2px; color: var(--oac-mut); font-size: 11px; text-transform: uppercase; }\n.oac-widget .oac-objects__grouping { display: flex; gap: 4px; }\n.oac-widget .oac-objects__group-name { min-width: 0; width: 100%; }\n.oac-widget .oac-objects__move { min-width: 90px; max-width: 130px; height: 26px; font-size: 11px; }\n.oac-widget .oac-objects__row.is-group-member { margin-left: 10px; border: 0; border-left: 1px solid var(--oac-bd-soft); border-radius: 0; }\n.oac-widget .oac-objects__members { min-width: 0; }\n.oac-widget .oac-objects__list { scrollbar-width: thin; scrollbar-color: var(--oac-bd-soft) var(--oac-bg); }\n.oac-widget .oac-objects__list::-webkit-scrollbar { width: 6px; }\n.oac-widget .oac-objects__list::-webkit-scrollbar-track { background: var(--oac-bg); }\n.oac-widget .oac-objects__list::-webkit-scrollbar-thumb { background: var(--oac-bd-soft); border-radius: 3px; }\n.oac-widget .oac-objects__list::-webkit-scrollbar-thumb:hover { background: var(--oac-mut); }\n.oac-widget .oac-objects__find { width: 100%; min-width: 0; flex: none; }\n.oac-widget .oac-objects__list { min-height: 0; overflow: auto; overscroll-behavior: contain; padding: 2px; }\n.oac-widget .oac-objects__row { position: relative; display: flex; flex-direction: column; gap: 4px; padding: 6px; margin-bottom: 4px;\n  border: 1px solid var(--oac-bd-soft); border-radius: 6px; min-width: 0; }\n.oac-widget .oac-objects__row[draggable=\"true\"] { cursor: grab; }\n.oac-widget .oac-objects__grip { display: none; position: absolute; top: 7px; right: 6px; color: var(--oac-faint); line-height: 0; pointer-events: none; }\n.oac-widget .oac-objects__row[draggable=\"true\"] > .oac-objects__grip { display: block; }\n.oac-widget .oac-objects__grip > svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; }\n.oac-widget .oac-objects__row[draggable=\"true\"] > .oac-objects__summary { padding-right: 18px; }\n.oac-widget .oac-objects__hint { margin: 0 2px; color: var(--oac-faint); font-size: 11px; line-height: 1.4; }\n.oac-widget .oac-objects__row.is-selected { border-color: var(--oac-acc); background: var(--oac-elev); }\n.oac-widget .oac-objects__row.is-drop-before { box-shadow: inset 0 2px 0 var(--oac-acc); }\n.oac-widget .oac-objects__row.is-drop-after { box-shadow: inset 0 -2px 0 var(--oac-acc); }\n.oac-widget .oac-objects__summary { display: flex; flex-direction: column; align-items: flex-start; justify-content: center;\n  gap: 2px; width: 100%; min-width: 0; height: auto; padding: 3px 4px; text-align: left; white-space: normal; }\n.oac-widget .oac-objects__name { font-weight: 600; overflow-wrap: anywhere; }\n.oac-widget .oac-objects__meta, .oac-widget .oac-objects__status { font-size: 11px; color: var(--oac-mut); overflow-wrap: anywhere; }\n.oac-widget .oac-objects__status[data-state=\"error\"] { color: var(--oac-danger); }\n.oac-widget .oac-objects__actions { display: flex; flex-wrap: wrap; gap: 3px; }\n.oac-widget .oac-objects__actions .oac-btn { height: 26px; padding: 0 6px; font-size: 11px; }\n.oac-widget .oac-objects__count { color: var(--oac-mut); font-size: 11px; }\n.oac-widget .oac-objects--dialog { width: 360px; }\n.oac-widget .oac-objects--dialog .oac-objects__grouping, .oac-widget .oac-objects--dialog .oac-objects__hint { display: none; }\n.oac-widget .oac-objects-content--compact .oac-objects__row { flex-direction: row; align-items: center; gap: 6px; padding: 2px 6px; margin: 0;\n  border: 0; border-radius: 4px; }\n.oac-widget .oac-objects-content--compact .oac-objects__row:hover { background: var(--oac-elev); }\n.oac-widget .oac-objects-content--compact .oac-objects__row.is-selected { background: var(--oac-elev-2); }\n.oac-widget .oac-objects-content--compact .oac-objects__row > .oac-objects__grip { display: none; }\n.oac-widget .oac-objects-content--compact .oac-objects__summary { flex-direction: row; padding: 4px 0; }\n.oac-widget .oac-objects-content--compact .oac-objects__name { font-weight: 400; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.oac-widget .oac-objects-content--compact .oac-objects__meta, .oac-widget .oac-objects-content--compact .oac-objects__status { display: none; }\n.oac-widget .oac-objects-content--compact .oac-objects__actions { flex-wrap: nowrap; visibility: hidden; }\n.oac-widget .oac-objects-content--compact .oac-objects__row:is(:hover, :focus-within) > .oac-objects__actions { visibility: visible; }\n.oac-widget .oac-objects-content--compact .oac-objects__actions .oac-btn { width: 26px; padding: 0; }\n";
