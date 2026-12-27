/**
 * The pencil in the title bar of the drawing properties dialog, which renames
 * the drawing (`DrawingPropertiesLayout.rename`, written to `props.name`).
 */
import type { WidgetContext } from '../context.js';
/**
 * The pencil that turns the title into a name box: Enter or leaving the box
 * writes the trimmed name through `write` (empty removes it), Escape keeps
 * the old one. `current` reads the name the box opens with.
 */
export declare function renameControl(ctx: WidgetContext, head: HTMLElement, current: () => string, write: (name: string | undefined) => void): HTMLElement;
