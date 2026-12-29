/**
 * The presets of the Visibility submenu, shared by the drawing
 * toolbar's "more" menu and the right-click menu: each writes the selection's
 * visibility per interval unit (`visibilityPreset` from the chart's interval)
 * as one undo step.
 */
import { type VisibilityPreset } from '../draw/index.js';
import { type WidgetContext } from './context.js';
import type { WidgetBuiltinMessage } from './localization.js';
/** The presets in the order the menu lists them, with the words it shows. */
export declare const VISIBILITY_PRESETS: ReadonlyArray<{
    readonly preset: VisibilityPreset;
    readonly label: WidgetBuiltinMessage;
}>;
/** Whether `preset` can be measured from the chart's interval: every one but `'all'` needs a unit. */
export declare const presetAvailable: (ctx: WidgetContext, preset: VisibilityPreset) => boolean;
/** Write `preset` to every editable drawing of `ids`, as one undo step. */
export declare function applyVisibilityPreset(ctx: WidgetContext, preset: VisibilityPreset, ids: readonly string[]): void;
