import type { ChartGridLinkGroup } from './grid-links.js';
import type { Keymap } from './keymap.js';
import { type WidgetTranslationOptions } from './localization.js';
/** A group's mark: its letter on its colour. The letter carries the meaning; the colour only helps. */
export declare function groupMark(doc: Document, group: Pick<ChartGridLinkGroup, 'letter'> | null): HTMLSpanElement;
type GridDirection = 'left' | 'right' | 'up' | 'down';
/** The slice of a cell the moves read. */
interface PlacedCell {
    readonly element: HTMLElement;
    readonly widget: {
        readonly root: HTMLElement;
    };
    row: number;
    column: number;
    rowSpan: number;
    columnSpan: number;
}
/**
 * The chart beside `cell` in `dir`: one whose edge meets `cell`'s edge and
 * whose span overlaps it across, the one nearest its top or left corner when
 * a spanning chart has several neighbours on that side.
 */
export declare function neighbour<C extends PlacedCell>(cells: readonly C[], cell: C, dir: GridDirection): C | undefined;
interface GridKeysHost {
    readonly keymap: Keymap;
    readonly text: WidgetTranslationOptions;
    /** Maximize or restore this chart; false declines the chord. */
    toggleMaximize(): boolean;
    maximized(): boolean;
    restore(): void;
    /** Make the neighbouring chart active; false when there is none. */
    focus(dir: GridDirection): boolean;
    /** Trade places with the neighbouring chart; false when there is none or the grid shows one chart. */
    swap(dir: GridDirection): boolean;
}
/**
 * Register the grid's chords on one chart's keymap and return their
 * disposers. Alt+Enter maximizes or restores; Escape restores when nothing
 * else on the chart wants it (layered under the widget's own Escape);
 * Alt+Shift+arrow moves to a neighbour; Ctrl or Cmd with Shift and an arrow
 * swaps with it.
 */
export declare function installGridKeys(host: GridKeysHost): Array<() => void>;
interface HeaderDragHost<C extends PlacedCell> {
    readonly doc: Document;
    /** The cells area, which hears the press. */
    readonly body: HTMLElement;
    /** The grid root, which carries the drag state for the stylesheet. */
    readonly root: HTMLElement;
    cells(): readonly C[];
    /** False while the grid shows one chart at a time or has only one. */
    enabled(): boolean;
    swap(from: C, to: C): void;
    toggleMaximize(cell: C): void;
}
/**
 * Drag a chart by its bar's background onto another chart to trade places,
 * and double-click that background to maximize it. A press on a control on
 * the bar stays the control's. Escape or a cancelled pointer drops the drag
 * where it started. Returns the detacher.
 */
export declare function installHeaderDrag<C extends PlacedCell>(host: HeaderDragHost<C>): () => void;
export {};
