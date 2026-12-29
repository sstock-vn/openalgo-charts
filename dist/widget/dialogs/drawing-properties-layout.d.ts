/**
 * The host's layout of the drawing properties dialog (`WidgetOptions.
 * drawingProperties`): where it opens, whether its action row shows, which
 * tab it opens on, and whether its edits apply as they are made (Done) or
 * wait for Ok, with Cancel taking every one of them back.
 *
 * The layout is kept beside the widget context, as the colour picker's look
 * is, so a custom context needs nothing new and the dialog reads it at mount.
 */
import type { IntervalUnit } from '../../draw/index.js';
import type { WidgetContext } from '../context.js';
/** How the drawing properties dialog is laid out. Every field defaults to today's dialog. Since 2.7.5. */
export interface DrawingPropertiesLayout {
    /** `'anchored'` (default) opens by the selection; `'center'` in the middle of the chart. */
    placement?: 'anchored' | 'center';
    /** The row of lock, hide, order, duplicate and delete buttons over the tabs. Default true. */
    actionsRow?: boolean;
    /**
     * `'done'` (default): every edit applies as it is made, each its own step.
     * `'ok-cancel'`: the edits preview live and are one undo step on Ok;
     * Cancel, Escape, the close button and a click outside take them all back
     * and leave no step.
     */
    footer?: 'done' | 'ok-cancel';
    /** Open on the tab last shown, for the life of the widget. Default false (the Style tab). */
    rememberTab?: boolean;
    /** The Coordinates tab lists each anchor's `'time'` (default: date and time) or `'bar'`: its index from the first loaded bar. */
    coordinates?: 'time' | 'bar';
    /** The tabs, in order. Default: Style (every field) and Coordinates. */
    tabs?: readonly DrawingPropertiesTab[];
    /** A pencil by the title renames the drawing (`props.name`), which the title then shows. Default false. */
    rename?: boolean;
    /** The rows of a `'visibility'` tab, shortest first. Default: the units the host's intervals fall in. */
    visibilityUnits?: readonly IntervalUnit[];
}
/** One tab of the dialog. Since 2.7.5. */
export interface DrawingPropertiesTab {
    /** Its id: what `rememberTab` keeps and `DrawingPropertiesOptions.tab` names. */
    id: string;
    /** Its words, shown as given. */
    label: string;
    /** `'fields'`: settings rows; `'coordinates'`: every anchor's time and price; `'visibility'`: the interval units it shows on. */
    kind: 'fields' | 'coordinates' | 'visibility';
    /**
     * `'fields'` only: the schema groups it shows (`SettingsField.group`:
     * `line`, `fill`, `text`, `levels`, `behavior`...). Absent: every field no
     * other tab names. A tab with groups and no field for the selection is left out.
     */
    groups?: readonly string[];
    /** A chrome icon id before the label. */
    icon?: string;
}
/** Set the dialog layout for the widget at `ctx` (`WidgetOptions.drawingProperties`). */
export declare function setDrawingPropertiesLayout(ctx: {
    readonly chart: object;
}, layout: DrawingPropertiesLayout | undefined): void;
/** The dialog layout for `ctx`: empty when the widget set none. */
export declare function drawingPropertiesLayout(ctx: {
    readonly chart: object;
}): DrawingPropertiesLayout;
/** The tab the dialog opens on: the one asked for, else the last shown under `rememberTab`, else Style. */
export declare function openingTab(ctx: {
    readonly chart: object;
}, asked: string | undefined): string;
/** Note the tab shown, for the next dialog under `rememberTab`. */
export declare function rememberTab(ctx: {
    readonly chart: object;
}, tab: string): void;
/** Where a centred dialog's top left goes inside `root`. */
export declare function centredPoint(root: HTMLElement, panel: HTMLElement): {
    point: {
        x: number;
        y: number;
    };
};
/** What the edit session of an Ok/Cancel dialog does when it ends. */
export interface PropertiesSession {
    /** End it: keep the edits as one step (`keep`) or put every drawing back as it was. */
    finish(keep: boolean): void;
}
/**
 * Open the edit session of an Ok/Cancel dialog over `ids`: one history group
 * from here (`ChartHistory.group`, whose changes that cancel out leave no
 * step), and a copy of each drawing to put back. Without a chart history the
 * controller records each edit, and Cancel's restore is one more step.
 */
export declare function openPropertiesSession(ctx: Pick<WidgetContext, 'draw' | 'history'>, ids: readonly string[]): PropertiesSession;
/**
 * The dialog's footer as the layout asks: Done, or Cancel and OK over an edit
 * session. Under Ok/Cancel every way out but OK is a Cancel: the close
 * button, Escape, a click outside. `finish` runs once the dialog has closed.
 */
export declare function propertiesFooter(ctx: WidgetContext, actions: HTMLElement, ids: readonly string[], close: () => void): {
    finish(): void;
};
