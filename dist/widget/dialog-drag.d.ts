/**
 * Moving a centred dialog by its title bar. A dialog opens over the middle of
 * the chart, which is where the study or the candles being tuned usually are,
 * and its edits preview live: the reader has to be able to slide it aside to
 * see what a setting does.
 *
 * The move is an offset on top of wherever the dialog was placed, through the
 * `translate` property, so the centring transform, a panel placed at a point
 * and a dialog that grows with its tab all keep working as they did. Nothing
 * is remembered: a dialog that is closed and opened again is centred again.
 */
export interface DialogRest {
    /** The dialog's left edge inside the widget, before any offset. */
    left: number;
    /** Its top edge inside the widget, before any offset. */
    top: number;
    width: number;
    /** Height of its title bar. */
    head: number;
}
/**
 * The offset nearest the one asked for that leaves the title bar reachable:
 * all of its height inside the widget, and `KEEP` of its width. The body may
 * leave the widget, which is the point when the dialog is nearly as large as
 * the chart. A widget smaller than the bar pins it to the top left.
 */
export declare function clampDialogOffset(rest: DialogRest, bounds: {
    width: number;
    height: number;
}, x: number, y: number): {
    x: number;
    y: number;
};
/** Let `dialog` be dragged inside `root` by its `.oac-dialog__head`. A press on a control in the bar is that control's. */
export declare function dragDialog(root: HTMLElement, dialog: HTMLElement): void;
