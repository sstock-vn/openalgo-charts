import type { ContextMenuEvent, ContextMenuTarget, TradingCapabilityRequest, TradingCapabilitySource } from '../../index.js';
import { type WidgetContext } from '../context.js';
import { type PanelHandle } from '../form.js';
/** What the menu asks a host to do when an order row is picked. */
export interface OrderRequest {
    side: 'BUY' | 'SELL';
    type: 'MARKET' | 'LIMIT' | 'SL';
    /**
     * The price under the pointer, not snapped to the instrument's tick or
     * tick schedule, which the widget does not know; round it (`validatePrice`
     * does) before sending. Null for a market order raised off the plot.
     */
    price: number | null;
    paneIndex: number;
}
export interface MenuItem {
    kind?: 'item';
    label: string;
    /** Chrome icon id, or inline SVG markup starting with `<svg`. */
    icon?: string;
    /** Chord hint, shown at the right. */
    chord?: string | undefined;
    /** A switch (tick) or one option of a choice (dot). */
    mark?: 'check' | 'radio';
    on?: boolean;
    disabled?: boolean;
    /** Why a disabled row is disabled; an empty greyed row reads as a bug. */
    note?: string | undefined;
    danger?: boolean;
    /** Keep the menu up after running (a switch the user may flip twice). */
    keepOpen?: boolean;
    /** Stable id, for tests and for a host that wants to find a row. */
    id?: string;
    /**
     * Rows of a second level, opened beside this row on hover, a click or
     * ArrowRight. The row itself runs nothing; a pick in the submenu runs that
     * row and closes every level. One level deep. Since 2.7.5.
     */
    submenu?: MenuEntry[];
    run?(): void;
}
export type MenuEntry = MenuItem | {
    kind: 'separator';
} | {
    kind: 'header';
    label: string;
};
export interface ContextMenuHooks {
    /** Order entry. Without it no trade rows are drawn: the engine places no orders itself. */
    onOrder?(order: OrderRequest): void;
    /** Omitted capabilities preserve the host's existing supported order routes. */
    tradingCapabilities?: TradingCapabilitySource | undefined;
    /** Required when the capability declaration limits live or analyzer mode. */
    tradingMode?: TradingCapabilityRequest['mode'];
    /** Host replay selection or workspace transitions that also prevent order entry. */
    tradingLocked?(): boolean;
    /** Extra rows a host appends, built per event. A hook that throws adds none. */
    items?: ((e: ContextMenuEvent) => MenuEntry[]) | undefined;
    /**
     * The last word on the menu: receives every row, the host's included, and
     * returns the rows to show, reordered, relabelled, filtered or grouped into
     * submenus. Separators left at an end or doubled by a filter are dropped. A
     * hook that throws or returns no array leaves the rows as built. Since 2.7.5.
     */
    arrange?: ((entries: MenuEntry[], e: ContextMenuEvent) => MenuEntry[]) | undefined;
    /**
     * A right-click while a drawing tool is armed cancels the placement (as
     * Escape does) and opens no menu. Default false. Since 2.7.5.
     */
    cancelsPlacement?: boolean | undefined;
}
export interface ContextMenuOptions {
    /** The chart's event. Without one the menu is the chart-level menu at the anchor. */
    event?: ContextMenuEvent;
    hooks?: ContextMenuHooks;
}
/** The drawing id behind a `drawing` target: `draw:<id>` for the body, `draw:<id>#<n>` for an anchor. */
export declare function drawingIdOf(target: ContextMenuTarget): string | null;
/**
 * Every row the menu shows for `e`, in order, after the host's `arrange`.
 * Pure apart from the closures: nothing is rendered, so a test (or a host
 * building its own menu) can read the list.
 */
export declare function contextMenuEntries(ctx: WidgetContext, e: ContextMenuEvent, hooks?: ContextMenuHooks): MenuEntry[];
/**
 * Show the menu for `opts.event` at the pointer, or the chart-level menu below
 * `anchor` when no event is given.
 */
export declare function mountContextMenu(ctx: WidgetContext, anchor?: HTMLElement, opts?: ContextMenuOptions): PanelHandle;
/**
 * Wire the chart's `contextmenu` event to the menu. Returns the unsubscriber.
 * The browser's own menu is suppressed only once ours is up, so a host that
 * detaches this gets the native one back.
 */
export declare function attachContextMenu(ctx: WidgetContext, hooks?: ContextMenuHooks): () => void;
