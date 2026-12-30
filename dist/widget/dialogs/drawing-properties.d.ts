import type { Drawing, DrawingTool, SettingsSchema } from '../../draw/index.js';
import { type WidgetContext } from '../context.js';
import { type PanelHandle } from '../form.js';
export interface DrawingPropertiesOptions {
    /** The drawings to edit; they become the selection. Default: the current selection. */
    ids?: readonly string[];
    /** The id of the tab to open on: by default `'style'` (the settings, default) or `'coordinates'` (the anchors). */
    tab?: string;
    /** Runs once when the dialog is gone. */
    onClose?(): void;
}
/**
 * The fields every one of `toolIds` declares, with the same kind, in the
 * first tool's order. A multi-selection edits this intersection: a field one
 * tool lacks would be a control doing nothing for that drawing.
 */
export declare function commonSchema(toolIds: readonly string[]): SettingsSchema;
/**
 * The default of every field in `schema`: the tool's own `defaultStyle` and
 * `defaultText` first, then the layer's fallbacks, then `themeLine` for the
 * stroke colour (what the controller gives a drawing added without one).
 */
export declare function drawingDefaults(tool: DrawingTool | null, schema: SettingsSchema, themeLine: string): Record<string, unknown>;
/** A drawing's settings with every unset field filled from its defaults, so no control is blank. */
export declare function resolvedDrawingValues(d: Drawing, schema: SettingsSchema, tool: DrawingTool | null, themeLine: string): Record<string, unknown>;
/**
 * Open the properties dialog for the selection, below `anchor` when there is
 * one (a toolbar button), else beside the drawing.
 */
export declare function mountDrawingProperties(ctx: WidgetContext, anchor?: HTMLElement, opts?: DrawingPropertiesOptions): PanelHandle;
