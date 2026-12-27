import { type WidgetContext } from './context.js';
/** An action `runDrawingAction` performs. */
export type DrawingAction = 'lock' | 'visible' | 'front' | 'back' | 'above' | 'behind' | 'duplicate' | 'delete';
/** What the controls for a selection show, read by the one set of rules. */
interface DrawingActionState {
    /** The drawings an edit reaches: the selection without its read-only ones. */
    readonly editable: readonly string[];
    /** Why a selection has nothing to edit, else null. Null for an empty selection. */
    readonly readOnly: string | null;
    /** Every editable drawing is locked. */
    readonly locked: boolean;
    /** Some editable drawings are locked and some are not. */
    readonly partlyLocked: boolean;
    /** Every editable drawing is hidden. */
    readonly hidden: boolean;
    /** Why delete and cut are off (read-only, or every drawing locked), else null. */
    readonly noDelete: string | null;
    /** The side of the series every drawing sits on; null when they differ or one sits between studies. */
    readonly side: 'above' | 'behind' | null;
}
/** The state every surface draws the drawing actions for `ids` from. */
export declare function drawingActionState(ctx: Pick<WidgetContext, 'draw' | 'chart' | 'translate'>, ids: readonly string[]): DrawingActionState;
/**
 * Do `action` to the drawings `ids` as one step of the chart's history, by
 * the rules above. An action the rules refuse (deleting a locked selection)
 * does nothing.
 */
export declare function runDrawingAction(ctx: Pick<WidgetContext, 'draw' | 'chart' | 'history'>, action: DrawingAction, ids: readonly string[]): void;
export {};
