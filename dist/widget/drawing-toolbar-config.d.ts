/**
 * The host's layout of the floating drawing toolbar (`WidgetOptions.
 * drawingToolbar` as an object): which controls show and in what order,
 * where the bar sits, the widths its menu offers and the rows of its "more"
 * menu. Kept out of `drawing-toolbar.ts` so the toolbar's own wiring stays
 * one readable function; everything here is a piece it composes.
 */
import type { SettingsField } from '../draw/index.js';
import type { WidgetContext } from './context.js';
import { type MenuRow } from './menu.js';
import type { DrawingAction } from './drawing-actions.js';
/** A control of the toolbar, or `'|'` for a separator. Since 2.7.5. */
export type DrawingToolbarItem = 'handle' | 'line-color' | 'text-color' | 'fill' | 'width' | 'style' | 'font-size' | 'settings' | 'lock' | 'delete' | 'more' | '|';
/** A row of the toolbar's "more" menu; `order` and `visibility` are submenus. Since 2.7.5. */
export type DrawingToolbarMoreItem = 'properties' | 'clone' | 'copy' | 'hide' | 'order' | 'visibility' | 'templates';
/** The toolbar as a host lays it out. Every field defaults to today's bar. Since 2.7.5. */
export interface DrawingToolbarConfig {
    /** `'follow'` (default) sits by the selection; `'fixed'` at the top centre of the chart. */
    position?: 'follow' | 'fixed';
    /** The controls, in order. Each still shows only where every selected drawing's schema has its field. */
    items?: readonly DrawingToolbarItem[];
    /** The widths the width menu offers, in px. Default `TOOLBAR_LINE_WIDTHS`. */
    lineWidths?: readonly number[];
    /** The rows of the "more" menu, in order. Default: today's rows. */
    moreItems?: readonly DrawingToolbarMoreItem[];
}
/** The text sizes the font-size menu offers, in px. */
export declare const TOOLBAR_FONT_SIZES: readonly number[];
/** Today's controls, in today's order. */
export declare const DEFAULT_TOOLBAR_ITEMS: readonly DrawingToolbarItem[];
export interface ToolbarExtras {
    /** The extra controls by item, as they go into the bar. */
    readonly nodes: Partial<Record<DrawingToolbarItem, HTMLElement>>;
    /** The element that takes focus for each extra control. */
    readonly focus: Partial<Record<DrawingToolbarItem, HTMLElement>>;
    /** Show, fill and enable them for the selection. */
    paint(fields: ReadonlyMap<string, SettingsField>, valueOf: (field: SettingsField) => unknown, why: string | null): void;
    destroy(): void;
}
/** The text colour and fill pickers and the gear, built only when the layout names them. */
export declare function toolbarExtras(ctx: WidgetContext, id: string, items: readonly DrawingToolbarItem[], setField: (path: string, value: unknown) => void, openProperties: () => void): ToolbarExtras;
/** The bar's children for `items`: the named controls in order, a fresh separator for each `'|'`. */
export declare function layoutToolbar(doc: Document, items: readonly DrawingToolbarItem[], named: Partial<Record<DrawingToolbarItem, HTMLElement>>): HTMLElement[];
/**
 * Hide every separator with nothing shown before it since the last one, or
 * nothing after it: a group whose controls all stood down leaves no stray rule.
 */
export declare function tidySeparators(bar: HTMLElement): void;
/** What the "more" rows act through: the toolbar's own action runner and dialogs. */
export interface MoreMenuHost {
    run(action: DrawingAction, targets: readonly string[]): void;
    openProperties(targets: readonly string[]): void;
    copy(targets: readonly string[]): void;
    hidden: boolean;
    readOnly: string | null;
    duplicateKey: string | undefined;
    templates(): Array<MenuRow | string>;
}
/**
 * The "more" menu as `items` lists it, the order rows grouped into one
 * submenu; with no list, today's menu, its order rows under a heading.
 */
export declare function moreMenuRows(ctx: WidgetContext, items: readonly DrawingToolbarMoreItem[] | undefined, targets: readonly string[], host: MoreMenuHost): Array<MenuRow | string>;
/** Where a `'fixed'` bar sits in a frame: centred along the top. */
export declare function fixedSpot(frame: {
    left: number;
    right: number;
    top: number;
}, width: number, pad: number): {
    x: number;
    y: number;
};
