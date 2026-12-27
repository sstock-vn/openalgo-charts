import type { Drawing } from '../../draw/index.js';
import type { Chart } from '../../index.js';
import { type WidgetContext } from '../context.js';
import { type PanelHandle } from '../form.js';
export interface TextEditorOptions {
    /** The drawing to edit. Default: the one selected drawing. */
    id?: string;
    /** Runs once after the box is gone; `committed` is true when the text changed. */
    onDone?(committed: boolean): void;
    /**
     * The drawing was just placed: the box opens empty over an opaque plate
     * (the tool's stand-in word is not the user's text), and Escape counts as
     * an empty commit. Since 2.7.5.
     */
    startEmpty?: boolean;
    /** Shown, dimmed, while the box is empty. Since 2.7.5. */
    placeholder?: string;
    /**
     * What committing an empty box does: `'keep'` (default) leaves the drawing
     * with its text as it was, `'remove'` deletes the drawing. Since 2.7.5.
     */
    emptyCommit?: 'keep' | 'remove';
    /**
     * What to edit: the drawing's text content (the text tool, a note), or the
     * label a line or shape carries, framed where its tool's `labelFrame` says
     * and turned with it. Default `'content'`. Since 2.7.5.
     */
    target?: 'content' | 'label';
}
export interface TextEditorHandle extends PanelHandle {
    commit(): void;
    cancel(): void;
}
export declare const TEXT_PAD = 5;
interface TextFrame {
    /** Set on a label's box: the turn it shares with its line. */
    angle?: number;
    x: number;
    y: number;
    width: number;
    height: number;
    lineHeight: number;
    lines: string[];
    font: string;
    size: number;
}
/**
 * Where the text tool paints `d`, in the chart container's media px: the
 * box's top-left, its size, and the typesetting it used. `fallback` is what
 * the tool prints for an empty value (the text tool says "Text"), because
 * that is the frame actually on screen. Null when an anchor is off the pane.
 * `at` is the anchor in the same container px when the caller already has
 * it, which a drawing pinned to the viewport needs: its position is not a
 * time and a price the chart could map.
 */
export declare function textFrame(chart: Pick<Chart, 'timeToCoordinate' | 'priceToCoordinate'>, d: Drawing, measure: (s: string) => number, fallback?: string, at?: {
    x: number;
    y: number;
} | null): TextFrame | null;
/**
 * The text in a contentEditable, with the browser's line structure folded
 * back to newlines: a `<br>` is one, and a `<div>` or `<p>` the browser
 * opened for a new line starts on one. The placeholder `<br>` a browser
 * leaves at the very end is not a line the user typed.
 */
export declare function readEditable(node: Node): string;
/** The element the chart's panes sit in, which is where its coordinates are measured from. */
export declare function chartContainer(chart: Chart): HTMLElement | null;
/** Whether a drawing's text is the drawing (the text tool, a note), rather than a label on a shape. */
export declare function isTextContent(d: Drawing | undefined): d is Drawing;
/**
 * Open the editor over the drawing. `anchor` is accepted for the registry's
 * uniform signature and not used: the box sits where the text is painted.
 */
export declare function mountTextEditor(ctx: WidgetContext, _anchor?: HTMLElement, opts?: TextEditorOptions): TextEditorHandle;
export {};
