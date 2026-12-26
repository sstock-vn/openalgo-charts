/**
 * The widget options that shape how drawings are placed, edited and offered
 * in menus. A module of their own, as the bottom bar's and the dialogs' are,
 * so the shell's option list stays one line per family. Every option defaults
 * to the widget's behaviour before it existed.
 */
import type { ContextMenuEvent } from 'openalgo-charts';
import type { DrawingControllerOptions, DrawingEvent } from 'openalgo-charts/draw';
import { drawingToolOf, type WidgetContext } from './context';
import { widgetText } from './localization';
import type { MenuEntry } from './dialogs/context-menu';
import { isTextContent, mountTextEditor } from './dialogs/text-editor';
import { mountDrawingProperties } from './dialogs/drawing-properties';
import { setDrawingPropertiesLayout, type DrawingPropertiesLayout } from './dialogs/drawing-properties-layout';
import { setColorPickerLook, type ColorPickerLook } from './color-picker';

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
export const EDITING_OPTION_KEYS = ['contextMenuArrange', 'editTextOnPlace', 'clickSelectedEditsText', 'drawing', 'doubleClickOpensProperties', 'rightClickCancelsPlacement', 'colorPicker', 'drawingProperties'] as const satisfies ReadonlyArray<keyof WidgetEditingOptions>;

/** What the widget builds its drawing controller with: the host's options, without a clipboard port. */
export function drawingOptions(options: WidgetEditingOptions): DrawingControllerOptions {
  const { clipboard: _port, ...rest } = (options.drawing ?? {}) as DrawingControllerOptions;
  void _port;
  return rest;
}

/** Wires the options above that act on chart events; returns the unsubscriber. */
export function attachEditing(ctx: WidgetContext, options: WidgetEditingOptions): () => void {
  const offs: Array<() => void> = [];
  setColorPickerLook(ctx, options.colorPicker);
  setDrawingPropertiesLayout(ctx, options.drawingProperties);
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
  if (options.clickSelectedEditsText === true) offs.push(...editOnSecondClick(ctx));
  if (options.doubleClickOpensProperties === true) {
    offs.push(ctx.chart.on('drawing:dblclick', ({ id }) => { if (id !== null && ctx.draw.get(id) !== undefined) mountDrawingProperties(ctx, undefined, { ids: [id] }); }));
  }
  return () => { for (const off of offs.splice(0)) off(); };
}

/**
 * The second click on a selected drawing opens its text editor. The controller
 * takes the click first (it subscribed first) and selects on it, so a
 * selection change in the same dispatch marks the click that selected; the
 * mark clears after the dispatch, so a drawing the host selected opens on the
 * user's first click.
 */
function editOnSecondClick(ctx: WidgetContext): Array<() => void> {
  let selecting = false;
  return [
    ctx.chart.on('drawing:select', () => { selecting = true; queueMicrotask(() => { selecting = false; }); }),
    ctx.chart.on('click', (payload) => {
      const hit = (payload as { id: string | null }).id;
      const selected = selecting;
      selecting = false;
      // A drawing's hit id is `draw:<id>`, with `#part` for a piece of one (the controller's own reading).
      const id = hit?.startsWith('draw:') === true ? hit.slice('draw:'.length).split('#')[0] : undefined;
      const sel = ctx.draw.selection();
      if (selected || id === undefined || sel.length !== 1 || sel[0] !== id) return;
      const d = ctx.draw.get(id);
      if (d === undefined || d.locked === true || d.policy?.editable === false) return;
      const labelled = drawingToolOf(d.tool)?.labelFrame !== undefined;
      if (isTextContent(d)) mountTextEditor(ctx, undefined, { id });
      else if (labelled) {
        mountTextEditor(ctx, undefined, { id, target: 'label', placeholder: widgetText(ctx, 'Add text') });
      }
    }),
  ];
}
