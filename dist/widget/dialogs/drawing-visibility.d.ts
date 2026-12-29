/**
 * The Visibility tab of the drawing properties dialog (a tab of kind
 * `'visibility'`): one row per interval unit, each a switch
 * and the lowest and highest count it shows at. Every edit writes the whole
 * set as visibility per unit (`Drawing.intervals` `{ units }`); a row left on
 * over its whole span writes nothing, so a drawing shown everywhere keeps no
 * field. A version 3 range opens as the rows it amounts to (`rangeToUnits`)
 * and is rewritten as units on the first edit.
 *
 * Between the two counts sits a two-ended slider: two native range inputs
 * laid over one track, since the platform has no two-thumb range. A handle
 * moves its count as it is dragged and writes on release, and cannot pass
 * the other handle.
 */
import { type IntervalUnit } from '../../draw/index.js';
import { type WidgetContext } from '../context.js';
export interface DrawingVisibilityHandle {
    /** Read the drawing again (an undo, another surface's edit). */
    refresh(): void;
    destroy(): void;
}
/** The rows: the layout's `visibilityUnits`, else the units the host's intervals fall in, else every unit but ticks. */
export declare function visibilityUnits(ctx: WidgetContext): IntervalUnit[];
/** Mount the rows into `pane` for the drawings `ids()` names; `lockedOut` greys them with its reason. */
export declare function mountDrawingVisibility(ctx: WidgetContext, pane: HTMLElement, ids: () => readonly string[], lockedOut: () => string | null): DrawingVisibilityHandle;
