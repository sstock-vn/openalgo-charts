import { type WidgetContext } from './context.js';
import type { MenuRow } from './menu.js';
import { type RailBtnSpec, type RailCursorMode } from './rail-controls.js';
export declare const RAIL_CURSORS_CSS = "\n.oac-widget .oac-presenter { position: absolute; width: 40px; height: 40px; margin: -20px 0 0 -20px; border-radius: 50%;\n  background: rgba(242, 54, 69, .25); pointer-events: none; z-index: 5; }\n";
export interface RailCursorDeps {
    ctx: WidgetContext;
    makeBtn(spec: RailBtnSpec): HTMLButtonElement;
    openMenu(anchor: HTMLElement, rows: ReadonlyArray<MenuRow | string>): void;
    /** The stored mode, and where a new one is kept. */
    mode(): RailCursorMode;
    setMode(mode: RailCursorMode): void;
    /** Back to the pointer: no drawing tool. */
    disarm(): void;
    /** The chart element the pointer reads on. */
    target: HTMLElement | undefined;
    cleanups: Array<() => void>;
}
export interface RailCursors {
    button: HTMLButtonElement;
    /** Put the stored mode on the chart: on mount and after a restore. */
    apply(): void;
    refresh(): void;
}
export declare function railCursors(d: RailCursorDeps): RailCursors;
