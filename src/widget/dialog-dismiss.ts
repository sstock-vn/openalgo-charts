import type { WidgetContext, WidgetDialogName } from './context';

/** A dialog by its registered name, or the Layouts menu, as `dismissOnOutside` lists it. */
export type WidgetSurfaceName = WidgetDialogName | 'layouts';

export interface WidgetDialogOptions {
  /**
   * Surfaces a press on the scrim closes, as a press outside closes a popover.
   * They open modal, and a modal closes only by Escape or its own buttons,
   * which suits a dialog that edits and would revert on a stray press; a dialog
   * that only picks from a list reads better closed by a press anywhere.
   * Default none, so every modal keeps that rule.
   */
  dismissOnOutside?: readonly WidgetSurfaceName[];
  /**
   * A letter typed on the chart opens the symbol search dialog (title, field,
   * results listed in the dialog) instead of the small entry box. Default false.
   */
  symbolSearchDialog?: boolean;
}

/**
 * The context to open `surface` through. When the host listed it, the first
 * overlay opened through it, the surface itself, takes outside dismissal; a
 * confirmation the surface opens after that keeps the modal rule, and so does
 * an overlay that chose `dismissOnOutside` itself. Otherwise `ctx` as it is.
 */
export function surfaceContext(ctx: WidgetContext, listed: readonly WidgetSurfaceName[] | undefined, surface: WidgetSurfaceName): WidgetContext {
  if (listed?.includes(surface) !== true) return ctx;
  let first = true;
  const openOverlay: WidgetContext['openOverlay'] = (el, opts) => {
    const own = first && opts?.dismissOnOutside === undefined ? { ...opts, dismissOnOutside: true } : opts;
    first = false;
    return ctx.openOverlay(el, own);
  };
  // Derived, not copied: the shell's theme fields are getters, which a spread leaves behind.
  return Object.create(ctx, { openOverlay: { value: openOverlay } }) as WidgetContext;
}
