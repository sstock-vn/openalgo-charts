/**
 * Saved layouts and indicator templates for one widget, from the store its
 * host passes as `WidgetOptions.workspaces`: a layouts controller over the
 * widget itself (or the one a chart grid hands every chart), the Layouts menu
 * the top bar and the phone layout open, and the store the indicator picker
 * offers templates from.
 *
 * Its own module so widget.ts carries only the option and the mount call.
 * On creation it reopens the layout that was active when the page last
 * closed, so a reload continues where autosave left off; the layout replaces
 * the chart the host started with, as opening it from the menu would.
 *
 * The menu itself loads on first use (lazy.ts, layouts-menu.ts); what the
 * top bar and the grid bar show before anyone opens it, the held layout's
 * status and its button, is here.
 */
import type { WorkspaceStore } from '../workspace/index.js';
import type { WidgetContext } from './context.js';
import type { PanelHandle } from './form.js';
import { type LayoutsController, type LayoutsState } from './layouts.js';
import { type PartSlot } from './lazy.js';
import type { Widget } from './widget.js';
import { type WidgetDialogOptions } from './dialog-dismiss.js';
type Text = (key: string, fallback: string, values?: Record<string, string | number>) => string;
/** The Layouts menu's messages, under `schema.ui.layouts`. Internal. */
export declare const layoutText: (ctx: WidgetContext) => Text;
/**
 * What the held layout's status line says, and what the top bar button's tip
 * repeats: the one sentence a user needs about whether the chart is kept.
 */
export declare function layoutStatusText(ctx: WidgetContext, state: LayoutsState): string;
/**
 * Say, once when it starts, that the autosave of a controller the widget or
 * the chart grid made itself has stopped, or that its layout was changed in
 * another window: the menu may be closed, and a screen reader hears no mark.
 * Returns the unsubscribe. Internal, shared with the chart grid.
 */
export declare function sayLayoutFailures(controller: LayoutsController, text: Text, say: (message: string) => void): () => void;
/** Whether the top bar should mark the held layout: unsaved, failing or changed elsewhere. */
export declare function layoutNeedsAttention(state: LayoutsState): boolean;
/** The Layouts menu, fetched when it first opens. Internal. */
export declare const layoutsMenuPart: import("./lazy.js").LazyPart<typeof import("./layouts-menu.js")>;
/**
 * Open the Layouts menu for `controller`: under `anchor`, or centred as a
 * dialog without one and on a phone layout. The menu loads on first use
 * (since 2.5.10), so this resolves with its handle once it is open, and
 * rejects when it could not load or the widget was destroyed by then.
 */
export declare function openLayoutsMenu(ctx: WidgetContext, controller: LayoutsController, anchor?: HTMLElement): Promise<PanelHandle>;
/** The menu a control of the shell opens, and the request it has on its way (lazy.ts). Internal. */
export interface LayoutsMenuSlot extends PartSlot {
    handle: PanelHandle | null;
}
/**
 * Open the menu for a control of the shell: at once when it has arrived,
 * else when it does, unless `live` says the control has gone by then or the
 * user has moved on, and once however often the control is pressed
 * meanwhile. Internal.
 */
export declare function showLayoutsMenu(ctx: WidgetContext, controller: LayoutsController, anchor: HTMLElement | undefined, menu: LayoutsMenuSlot, live: () => boolean): void;
/** The top bar's Layouts button, which shows before the menu has loaded. */
export declare const LAYOUTS_BUTTON_CSS = "\n.oac-widget .oac-topbar__layouts { max-width: 190px; }\n.oac-widget .oac-topbar__layouts-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n/* The name gives way before the bar wraps to a second row: the glyph, the unsaved mark, the tip and the\n   accessible name still carry it. Measured on the default bar, which needs about 1000 px on one row. */\n.oac-widget .oac-topbar.has-layouts { container: oac-topbar / inline-size; }\n@container oac-topbar (max-width: 1199px) { .oac-widget .oac-topbar__layouts-name { max-width: 96px; } }\n@container oac-topbar (max-width: 1139px) { .oac-widget .oac-topbar__layouts-name { display: none; } }\n.oac-widget .oac-topbar__layouts[data-attention=\"true\"]::after { content: ''; width: 6px; height: 6px; flex: none; border-radius: 50%; background: var(--oac-amber); }\n";
/** What the widget holds for its layouts; internal. */
export interface WidgetLayouts {
    /** What the Layouts menu drives, or null when the widget shows no menu. */
    readonly controller: LayoutsController | null;
    /** Open the Layouts menu, under `anchor` when given. False without a controller or after destroy. */
    open(anchor?: HTMLElement): boolean;
    destroy(): void;
}
interface WidgetLayoutsOptions extends WidgetDialogOptions {
    workspaces?: WorkspaceStore;
    layouts?: LayoutsController | false;
}
/** Wire `widget`'s layouts and templates, or null when its host passed neither a store nor a controller. */
export declare function attachWidgetLayouts(widget: Widget, options: WidgetLayoutsOptions): WidgetLayouts | null;
export {};
