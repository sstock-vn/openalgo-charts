/**
 * The widget options that shape how drawings are placed, edited and offered
 * in menus. A module of their own, as the bottom bar's and the dialogs' are,
 * so the shell's option list stays one line per family. Every option defaults
 * to the widget's behaviour before it existed.
 */
import type { ContextMenuEvent } from '../index.js';
import type { DrawingControllerOptions } from '../draw/index.js';
import { type WidgetContext } from './context.js';
import type { MenuEntry } from './dialogs/context-menu.js';
import { type DrawingPropertiesLayout } from './dialogs/drawing-properties-layout.js';
import { type ColorPickerLook } from './color-picker.js';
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
    editTextOnPlace?: boolean | {
        emptyCommit?: 'keep' | 'remove';
    };
    /**
     * A click on the one drawing already selected edits its text in place: the
     * content of a text drawing or a note, or the label of a line or shape that
     * takes one (turned along a line, with an "Add text" placeholder while it
     * has none). The click that selects it only selects. Default false.
     * Since 2.7.5.
     */
    clickSelectedEditsText?: boolean;
    /**
     * The drawing controller's options (magnet, selection look, placement,
     * nudge and the rest), handed to it when the widget builds it. Change them
     * later on the controller itself: `widget.draw.setOptions(...)`. The
     * clipboard port stays the controller's own default, and the magnet and
     * stay-in-drawing-mode switches stay the rail's, which keeps the user's
     * last choice of each. Since 2.7.5.
     */
    drawing?: Omit<DrawingControllerOptions, 'clipboard'>;
    /** A double-click on a drawing opens its properties (`drawing:dblclick`). Default false. Since 2.7.5. */
    doubleClickOpensProperties?: boolean;
    /** A right-click while a drawing tool is armed cancels the placement and opens no menu. Default false. Since 2.7.5. */
    rightClickCancelsPlacement?: boolean;
    /** How every colour picker of the widget looks: palette, columns, opacity, custom colour, current ring. Since 2.7.5. */
    colorPicker?: ColorPickerLook;
    /** How the drawing properties dialog is laid out: placement, action row, Ok/Cancel, remembered tab. Since 2.7.5. */
    drawingProperties?: DrawingPropertiesLayout;
}
/** The keys above, which the shell keeps out of the chart's options. */
export declare const EDITING_OPTION_KEYS: readonly ["contextMenuArrange", "editTextOnPlace", "clickSelectedEditsText", "drawing", "doubleClickOpensProperties", "rightClickCancelsPlacement", "colorPicker", "drawingProperties"];
/** What the widget builds its drawing controller with: the host's options, without a clipboard port. */
export declare function drawingOptions(options: WidgetEditingOptions): DrawingControllerOptions;
/** Wires the options above that act on chart events; returns the unsubscriber. */
export declare function attachEditing(ctx: WidgetContext, options: WidgetEditingOptions): () => void;
