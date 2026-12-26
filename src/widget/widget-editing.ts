/**
 * The widget options that shape how drawings are placed, edited and offered
 * in menus. A module of their own, as the bottom bar's and the dialogs' are,
 * so the shell's option list stays one line per family. Every option defaults
 * to the widget's behaviour before it existed.
 */
import type { ContextMenuEvent } from 'openalgo-charts';
import type { MenuEntry } from './dialogs/context-menu';

export interface WidgetEditingOptions {
  /**
   * The last word on the right-click menu: receives every row, the host's
   * `contextMenuItems` included, and returns the rows to show, reordered,
   * relabelled, filtered or grouped into submenus (`MenuItem.submenu`). Rows
   * keep their `id`, so a host finds them by it. A hook that throws leaves the
   * menu as built. Since 2.7.5.
   */
  contextMenuArrange?: (entries: MenuEntry[], event: ContextMenuEvent) => MenuEntry[];
}

/** The keys above, which the shell keeps out of the chart's options. */
export const EDITING_OPTION_KEYS = ['contextMenuArrange'] as const satisfies ReadonlyArray<keyof WidgetEditingOptions>;
