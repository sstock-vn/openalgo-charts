import { type MagnetMode } from '../draw/index.js';
import { type WidgetContext } from './context.js';
import { type RailModePrefs } from './rail-controls.js';
import { type RailGroup } from './rail-groups.js';
export { RAIL_GROUPS, type RailGroup, type RailGroupItem } from './rail-groups.js';
export declare const MAGNET_MODES: readonly MagnetMode[];
/** A tool's display name from the registry, or the id itself for one the registry lacks. */
export declare const toolName: (id: string | null) => string;
export interface RailPrefs extends RailModePrefs {
    favorites: string[];
    magnet: MagnetMode;
    stay: boolean;
    /** Group id to the tool its button stands for. */
    last: Record<string, string>;
    /** The rail is folded away, leaving its tab. Absent means shown. */
    collapsed?: boolean;
}
export interface RailOptions {
    /** Restrict the rail to these tool ids. Default: every registered tool the groups know. */
    tools?: readonly string[];
    /** Pins to start with when nothing is stored. */
    favorites?: readonly string[];
    /**
     * The element the armed tool's cursor goes on: the chart container. The
     * cursor rides a custom property the stylesheet reads, not the inline
     * cursor, which the engine owns for its own hover hints.
     */
    cursorTarget?: HTMLElement;
    /**
     * The `'zoom'` control's box takes prices as well as time: the drag draws a
     * rectangle, and its release fits both its span of bars and its prices to
     * the plot, turning the price axis' auto-fit off; a zoom out puts the axis
     * back as it was. Default false: the box spans the plot's height and only
     * the time axis zooms. Since 2.7.5.
     */
    zoomPrice?: boolean;
    /** The groups, in order, in place of `RAIL_GROUPS`. Unregistered tools drop out, and a group left empty with them. */
    groups?: readonly RailGroup[];
    /**
     * The block under the groups, in order, in place of the built-in one (magnet,
     * stay, lock, hide, delete, undo, redo, fold). Given, it follows the groups
     * instead of sitting at the rail's foot, and a `'~'` spacer pushes what
     * comes after it there.
     */
    controls?: readonly RailControl[];
    /**
     * False drops the dot that marks the magnet's mode on its button (weak a
     * ring, strong a disc), for a plainer rail; the mode still shows in its
     * menu. Default true. Since 2.7.5.
     */
    modeMarks?: boolean;
    /**
     * The rail's tips: `layout` `'inline'` puts the second line beside the
     * name (default `'stacked'`), `chord: false` leaves the chord out (default
     * true), and `hint` words the second line for a tool (a "Click and drag"
     * hint, say); undefined keeps the rail's own. Since 2.7.5.
     */
    tips?: RailTipOptions;
    /**
     * True puts the starred tools in a floating bar over the chart instead of
     * pinning them in the rail;
     * its grip drags it, the `'favorites-bar'` control shows and hides it, and
     * both are kept in the rail's preferences. Default false. Since 2.7.5.
     */
    favoritesBar?: boolean;
    /** What the `'objects'` control opens. The widget passes its objects list. */
    onObjects?: () => void;
    /** Sizes in CSS pixels. Default: the built-in compact rail. */
    metrics?: RailMetrics;
    /**
     * The cursor as a group: its list picks a cross, a dot, a plain arrow (no
     * crosshair lines) or the presenter's ring, or the eraser. Default false: a
     * single cursor button.
     */
    cursors?: boolean;
    /**
     * The cursor over the chart while a tool is armed: `'tool'` (default) the
     * tool's own glyph, `'crosshair'` the plain cross. Since 2.7.5.
     */
    armedCursor?: 'tool' | 'crosshair';
    /** The look of a group's list. Default: the built-in compact list. */
    flyout?: RailFlyoutStyle;
    /** The rail's own colours and the rule under the cursor. Default: the theme's. Since 2.7.5. */
    look?: RailLook;
    /**
     * How a group button shows it holds a list: `'corner'` (default) a notch in
     * its corner and a chevron there on hover, `'hover-strip'` no notch and an
     * 11 by 34 px strip down its right edge on hover, its chevron turned while
     * the list is open. Since 2.7.5.
     */
    flyoutArrow?: 'corner' | 'hover-strip';
    /**
     * The chord a tip and a list row show for a tool, by tool id, in place of
     * the one that arms it: for a host whose key for the tool does something
     * else (draws it at once, say) and so is not the tool's own.
     */
    chords?: Readonly<Record<string, string>>;
}
/** A group's list: sizes in CSS pixels, the armed tool's row in CSS colours. */
export interface RailFlyoutStyle {
    rowHeight?: number;
    fontSize?: number;
    /** Space between the list's edge and its rows. */
    padding?: number;
    /** Space either side of a row's content, which the section headings line up with. */
    rowPadding?: number;
    rowRadius?: number;
    /** A tool glyph's box in the list. */
    glyph?: number;
    /** The widest the list grows before a long name is cut short. */
    maxWidth?: number;
    /** A rule above every section heading after the first. */
    headRules?: boolean;
    activeBackground?: string;
    activeColor?: string;
    /** Space between the rail and the list. Default 6. Since 2.7.5. */
    offset?: number;
    /** The list's top relative to its button's, then held inside the widget. Default 0. Since 2.7.5. */
    offsetY?: number;
    /** Corner radius in CSS pixels. Since 2.7.5. */
    radius?: number;
    /** CSS values for the list's `box-shadow`, `border` and `background`. Since 2.7.5. */
    shadow?: string;
    border?: string;
    background?: string;
}
/** {@link RailOptions.look}: CSS colours; the active ones dress an armed or switched-on button. */
export interface RailLook {
    background?: string;
    activeBackground?: string;
    activeColor?: string;
    activeBorder?: string;
    /** A button's background under the pointer. Since 2.7.5. */
    hoverBackground?: string;
    /** The rule under the cursor button. Default true. */
    cursorSeparator?: boolean;
}
/** {@link RailOptions.tips}. */
export interface RailTipOptions {
    layout?: 'stacked' | 'inline';
    chord?: boolean;
    hint?: (tool: string) => string | undefined;
}
/**
 * One entry of `RailOptions.controls`: a built-in control by name, a tool's
 * own button (`{ tool }`), a separator (`'|'`) or a spacer (`'~'`). A tool
 * button's `label` (since 2.7.5) replaces the tool's name in that button's
 * tip and accessible name only; the tool lists keep the tool's own name.
 * `ruler: true` (since 2.7.5) on `{ tool: 'measure' }` makes the button arm
 * the controller's ruler mode (`DrawingController.setRuler`), a temporary
 * measure that is never a drawing, in place of the measure shape.
 */
export type RailControl = 'magnet' | 'stay' | 'lock' | 'hide' | 'delete' | 'undo' | 'redo' | 'collapse' | 'objects' | '|' | '~' | RailToolControl | 'magnet-toggle' | 'lock-all' | 'hide-all' | 'remove-all' | 'zoom' | 'zoom-out' | 'favorites-bar';
/** A tool's own button in `RailOptions.controls` (see {@link RailControl}). */
export interface RailToolControl {
    tool: string;
    label?: string;
    ruler?: boolean;
}
export interface RailMetrics {
    /** The rail's width. */
    width?: number;
    buttonWidth?: number;
    buttonHeight?: number;
    /** A tool glyph's box. The controls keep their chrome glyphs, drawn for a smaller box. */
    glyph?: number;
}
export interface RailHandle {
    readonly el: HTMLElement;
    /** Reflect the armed tool on the buttons. The controller's `draw:tool` event drives it; a host may call it too. */
    sync(tool: string | null): void;
    /** Re-read the controller for the controls block (selection, history). */
    refresh(): void;
    prefs(): RailPrefs;
    restorePrefs(prefs: unknown): void;
    magnetMode(): MagnetMode;
    setMagnetMode(mode: MagnetMode): void;
    /** off -> weak -> strong -> off. Returns the new mode. */
    cycleMagnet(): MagnetMode;
    stayMode(): boolean;
    setStayMode(on: boolean): void;
    favorites(): string[];
    isFavorite(id: string): boolean;
    toggleFavorite(id: string, on?: boolean): void;
    /** The double-click hold: one tool kept armed until something leaves it. */
    setDrawLock(on: boolean): void;
    drawLocked(): boolean;
    /**
     * Whether the rail is folded away behind its tab. Optional because a host
     * may hand `mountMobile` a handle of its own, written before the fold.
     */
    collapsed?(): boolean;
    /** Fold the rail away, leaving its tab, or bring it back. Optional, as `collapsed`. */
    setCollapsed?(on: boolean): void;
    /** Open a group's flyout beside its button. */
    openGroup(groupId: string, viaKeyboard?: boolean): void;
    closeFlyout(): void;
    flyoutOpen(): boolean;
    destroy(): void;
}
/** Storage key the preferences live under. */
export declare const RAIL_PREFS_KEY = "rail";
/**
 * A tool's glyph as a `<use>` into the sprite. A tool the tier has no glyph
 * for (a host-registered one) gets its initial instead of a throw, so one
 * custom tool cannot blank the rail.
 */
export declare function toolGlyph(doc: Document, id: string): HTMLElement;
/** Validate a stored preference object field by field, dropping what this build cannot honour. */
export declare function sanitizeRailPrefs(raw: unknown, groups: readonly RailGroup[], toolsOf: (g: RailGroup) => string[]): RailPrefs;
export declare function mountRail(ctx: WidgetContext, host: HTMLElement, opts?: RailOptions): RailHandle;
