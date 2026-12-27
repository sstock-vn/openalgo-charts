import type { WidgetContext } from './context.js';
import { type PanelHandle } from './form.js';
import type { LayoutsController } from './layouts.js';
/**
 * Open the Layouts menu for `controller`: under `anchor`, or centred as a
 * dialog without one and on a phone layout. Returns its handle.
 */
export declare function mountLayoutsMenu(ctx: WidgetContext, controller: LayoutsController, anchor?: HTMLElement): PanelHandle;
