import { type OverlayStack, type TipController } from './context.js';
import { type ChartGridLayoutId } from './grid-layouts.js';
import type { ChartGridLinkGroup, LinkChannel } from './grid-links.js';
import type { GridSaved } from './grid-saved.js';
import { type WidgetTranslationOptions } from './localization.js';
export { attachGridSaved } from './grid-saved.js';
/** What the bar and its menus read from the grid and ask it to do. */
export interface GridBarHost {
    readonly doc: Document;
    readonly text: WidgetTranslationOptions;
    readonly overlays: OverlayStack;
    readonly tips: TipController;
    /** The layouts the picker offers, in its order. */
    readonly layouts: readonly ChartGridLayoutId[];
    /** The layout in force, when it is one of the catalogue's. */
    layout(): string | null;
    setLayout(id: ChartGridLayoutId): void;
    maximized(): boolean;
    /** Why the active chart cannot be maximized now, or null when it can. */
    maximizeBlocked(): string | null;
    toggleMaximize(): void;
    links: {
        groups(): readonly ChartGridLinkGroup[];
        /** The active chart's group, or null when it is in none. */
        current(): ChartGridLinkGroup | null;
        setGroup(id: string | null): void;
        newGroup(): void;
        rename(id: string, name: string): void;
        setChannel(channel: LinkChannel | 'nearest', on: boolean): void;
        share(): number;
    };
    capture: {
        /** Why the grid cannot be captured whole now, or null. */
        blocked(): string | null;
        download(): void;
        copy(): void;
        canCopy(): boolean;
    };
    /** The desk's saved layouts, when the grid keeps them: the bar then has a Layouts control. */
    readonly saved?: Pick<GridSaved, 'controller' | 'open' | 'status'> | undefined;
    /** Open one of the bar's menus under `anchor` (grid-menus.ts, loaded on first use). */
    openMenu(which: 'layouts' | 'link' | 'capture', anchor: HTMLElement): void;
}
export interface GridBarHandle {
    readonly el: HTMLElement;
    /** Repaint every control from the host's state. */
    refresh(): void;
    destroy(): void;
}
/** A layout's tile: its own slots drawn on the chrome grid. */
export declare function layoutTileSvg(id: ChartGridLayoutId): string;
/** A chrome glyph for a bar control or a menu row. Internal. */
export declare const chrome: (doc: Document, svg: string) => HTMLSpanElement;
/** Mount the grid bar into `el`. */
export declare function mountGridBar(host: GridBarHost, el: HTMLElement): GridBarHandle;
