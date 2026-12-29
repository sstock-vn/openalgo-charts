/**
 * The rail's controls that act on every drawing at once, each a button whose
 * face does the common thing and whose chevron (or right-click) lists the
 * rest: a magnet switched on and off at the strength last chosen, a lock and
 * an eye over all drawings rather than the selection, and a trash that clears
 * the chart. A host asks for them by name in `RailOptions.controls`
 * (`'magnet-toggle'`, `'lock-all'`, `'hide-all'`, `'remove-all'`); the
 * built-in controls keep their own behaviour.
 */
import type { MagnetMode } from '../draw/index.js';
import { type TipSpec, type WidgetContext } from './context.js';
import { type ToolbarSpot } from './drawing-toolbar-spot.js';
import type { MenuRow } from './menu.js';
/** A rail button's tip, with the tool it stands for so `RailOptions.tips.hint` can word it. */
export type RailTip = TipSpec & {
    tool?: string | undefined;
};
export interface RailBtnSpec {
    cls?: string;
    glyphEl: HTMLElement;
    tip: () => RailTip | null;
    onClick: (e: MouseEvent) => void;
    onContext?: (e: MouseEvent) => void;
}
/** What the eye hides: the drawings, the studies, or both. */
export type RailHideMode = 'drawings' | 'indicators' | 'all';
/** The preferences these controls keep beside the rail's own. */
export interface RailModePrefs {
    /** The strength the magnet comes back at when switched on. */
    magnetStrength?: 'weak' | 'strong';
    hideMode?: RailHideMode;
    /** The eye is shut; with studies in the mode, the ones it hid. */
    hiding?: boolean;
    hiddenStudies?: string[];
    locking?: boolean;
    /** The trash takes locked drawings too. */
    removeLocked?: boolean;
    /** The magnet snaps to overlay studies too; unset leaves the host's `magnetIndicators`. */
    magnetIndicators?: boolean;
    /** The favourites bar (`RailOptions.favoritesBar`) was hidden by its control. */
    favoritesBarHidden?: boolean;
    /** Where the favourites bar was dragged to, from the chart's top left, in px. */
    favoritesBarSpot?: ToolbarSpot;
    /** How the pointer reads on the chart (`RailOptions.cursors`). */
    cursorMode?: RailCursorMode;
}
export type RailCursorMode = 'cross' | 'dot' | 'arrow' | 'demo';
export declare const RAIL_CURSOR_MODES: readonly RailCursorMode[];
/** Read the stored fields, dropping what is not of the right kind. */
export declare function sanitizeModePrefs(r: Record<string, unknown>, out: RailModePrefs): void;
/** The stored fields of `p`, for the handle's copy of the preferences. */
export declare function modePrefsOf(p: RailModePrefs): RailModePrefs;
export interface RailModeDeps {
    ctx: WidgetContext;
    makeBtn(spec: RailBtnSpec): HTMLButtonElement;
    openMenu(anchor: HTMLElement, rows: ReadonlyArray<MenuRow | string>): void;
    prefs(): RailModePrefs;
    save(): void;
    magnet(): MagnetMode;
    setMagnet(mode: MagnetMode): void;
    /** Where the controls leave what has to be undone when the rail goes. */
    cleanups: Array<() => void>;
    /** The chart element a zoom box is dragged on; without it there is no zoom. */
    target?: HTMLElement | undefined;
    /** `RailOptions.zoomPrice`: the zoom box fits prices as well as time. */
    zoomPrice?: boolean | undefined;
}
export interface RailModeControls {
    /** The control by name, or undefined for a name these do not cover. */
    button(name: string): HTMLButtonElement | undefined;
    /** Put the stored lock and eye back on the chart: on mount and after a restore. */
    apply(): void;
    /** Follow the chart: pressed states, glyphs, what the trash would take. */
    refresh(): void;
}
/** Show a button pressed or not. */
export declare function setPressed(b: HTMLElement, on: boolean): void;
/** Put a chrome glyph on a button's face, when it is not the one it shows. A chevron's own comes after the face's. */
export declare function setFace(b: HTMLElement, glyph: string): void;
/** The chevron that says a button holds a list. */
export declare function railChevron(doc: Document): HTMLElement;
/** A button whose face does `act`, and whose chevron (or a right-click) lists `rows`. */
export declare function splitButton(d: Pick<RailModeDeps, 'makeBtn' | 'openMenu'>, spec: Pick<RailBtnSpec, 'cls' | 'glyphEl' | 'tip'>, act: () => void, rows: () => ReadonlyArray<MenuRow | string>): HTMLButtonElement;
export declare function railModeControls(d: RailModeDeps): RailModeControls;
