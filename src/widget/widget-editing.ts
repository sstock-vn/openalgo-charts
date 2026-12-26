/**
 * The widget options that shape how drawings are placed, edited and offered
 * in menus. A module of their own, as the bottom bar's and the dialogs' are,
 * so the shell's option list stays one line per family. Every option defaults
 * to the widget's behaviour before it existed.
 */
import type { ContextMenuEvent } from 'openalgo-charts';
import type { DrawingEvent } from 'openalgo-charts/draw';
import type { WidgetContext } from './context';
import { widgetText } from './localization';
import type { MenuEntry } from './dialogs/context-menu';
import { isTextContent, mountTextEditor } from './dialogs/text-editor';

export interface WidgetEditingOptions {
  /**
   * The last word on the right-click menu: receives every row, the host's
   * `contextMenuItems` included, and returns the rows to show, reordered,
   * relabelled, filtered or grouped into submenus (`MenuItem.submenu`). Rows
   * keep their `id`, so a host finds them by it. A hook that throws leaves the
   * menu as built. Since 2.7.5.
   */
  contextMenuArrange?: (entries: MenuEntry[], event: ContextMenuEvent) => MenuEntry[];
  /**
   * Placing a drawing whose text is its content (the text tool, the notes)
   * opens the inline editor on it at once, empty, with an "Add text"
   * placeholder. `emptyCommit: 'remove'` deletes a drawing left empty (a
   * commit with nothing typed, or Escape); the default keeps it with its
   * tool's text. A paste, a duplicate or a host's `add` opens nothing.
   * Default false. Since 2.7.5.
   */
  editTextOnPlace?: boolean | { emptyCommit?: 'keep' | 'remove' };
}

/** The keys above, which the shell keeps out of the chart's options. */
export const EDITING_OPTION_KEYS = ['contextMenuArrange', 'editTextOnPlace'] as const satisfies ReadonlyArray<keyof WidgetEditingOptions>;

/** Wires the options above that act on chart events; returns the unsubscriber. */
export function attachEditing(ctx: WidgetContext, options: WidgetEditingOptions): () => void {
  const offs: Array<() => void> = [];
  const onPlace = options.editTextOnPlace;
  if (onPlace !== undefined && onPlace !== false) {
    const emptyCommit = onPlace === true ? 'keep' : onPlace.emptyCommit ?? 'keep';
    offs.push(ctx.chart.on('draw:add', (payload) => {
      const { drawing, placed } = payload as DrawingEvent;
      if (placed !== true || !isTextContent(drawing)) return;
      // After the click that placed it has run its course: the controller
      // selects the drawing and hands the pointer back once `add` returns.
      queueMicrotask(() => {
        if (ctx.chart.isDestroyed || ctx.draw.get(drawing.id) === undefined) return;
        mountTextEditor(ctx, undefined, { id: drawing.id, startEmpty: true, placeholder: widgetText(ctx, 'Add text'), emptyCommit });
      });
    }));
  }
  return () => { for (const off of offs.splice(0)) off(); };
}
