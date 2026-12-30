import { type WidgetContext } from './context.js';
/**
 * The shortcuts panel: every group from `keymap.describe()`, two columns,
 * closed by Escape or its button, with the editing controls when `edit`.
 * Returns the closer.
 */
export declare function mountShortcutsPanel(ctx: WidgetContext, edit: boolean): () => void;
