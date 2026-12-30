import type { FibLevel } from '../../draw/index.js';
import { type WidgetContext } from '../context.js';
import { type PanelHandle } from '../form.js';
export interface LevelEditorOptions {
    /** The drawings to edit. Default: the controller's selection. */
    ids?: readonly string[];
}
/** The ladder a new level is drawn from: the conventional ratios, in order. */
export declare const FIB_SEQUENCE: readonly number[];
/**
 * The ratio for an added level: the first conventional ratio the ladder does
 * not have, else one past its largest, so "add" always adds something new.
 */
export declare function nextRatio(levels: readonly FibLevel[]): number;
/**
 * Open the editor for the selected ladder drawings, below `anchor` when there
 * is one (the properties dialog's button), else beside the selection.
 */
export declare function mountLevelEditor(ctx: WidgetContext, anchor?: HTMLElement, opts?: LevelEditorOptions): PanelHandle;
