/**
 * Clipboard transfer for drawings: the layer between the drawing model and the
 * OS clipboard.
 *
 * Two things make this more than `JSON.stringify`:
 *
 * 1. **The OS clipboard is shared with everything else on the machine.** A
 *    paste can arrive from a spreadsheet, another application, or a hand-edited
 *    copy of our own payload. So the payload is written under a namespaced key
 *    and everything read back is validated field by field before it can reach
 *    the model. Foreign text is *not ours* and is ignored, never an exception
 *    the host has to catch on every Ctrl+V.
 * 2. **Clipboard access is async and permission-gated.** `navigator.clipboard`
 *    rejects when the document is not focused, the page is not secure, or the
 *    user denied the permission. Copy must still work inside the tab, so every
 *    write also lands in a module-level in-memory clipboard which is shared by
 *    every controller in the page. That is what makes chart-to-chart paste work
 *    with the permission denied, and it is why the memory store is a singleton
 *    rather than per-controller state.
 *
 * The payload body is a drawings document (`DrawingsDocument`), so a copy made
 * by a 1.9.x build (a version 1 body carrying the old style-bag text fields)
 * is upgraded by the same migration a saved layout goes through.
 *
 * A `paneIndex` in the payload counts the price pane as 0 and the study panes
 * after it in their order, whatever slot the price pane holds on the chart it
 * came from: `DrawingController` converts on copy and on paste, so a drawing
 * copied beside the candles pastes beside the candles on a chart that keeps
 * its price pane below its studies. On a chart with the price pane on top,
 * the default, that is the chart's own slot, as it always was.
 */
import type { Drawing } from './types.js';
/**
 * Top-level key of the JSON payload. Namespaced so a paste of arbitrary text,
 * or of JSON belonging to some other application, is recognisable as not ours
 * by looking at one property.
 */
export declare const DRAWING_CLIPBOARD_KEY = "openalgo-charts/drawings";
/**
 * The newest payload version this build reads. Tracks the model version, since
 * the body *is* a drawings document: version 1 carried 1.9.x drawings,
 * version 2 carries the split text and levelled fibs, and version 3 adds the
 * interval range a drawing is shown on. A payload is written as the lowest
 * version that holds it, so a copy with no range still pastes into a build
 * that reads only version 2, which refuses anything newer.
 */
export declare const DRAWING_CLIPBOARD_VERSION: number;
/** The async slice of `navigator.clipboard` this module uses. */
export interface ClipboardPort {
    writeText(text: string): Promise<void>;
    readText(): Promise<string>;
}
/** Test seam: drop whatever the in-memory clipboard is holding. */
export declare function clearMemoryClipboard(): void;
/** `navigator.clipboard` when the browser exposes it, else null. */
export declare function systemClipboard(): ClipboardPort | null;
/**
 * Drawings as the clipboard carries them: panes counted price pane first,
 * the study panes after it in their order, the way a portable template
 * counts them. A price pane at the top, where every build before the move
 * kept it, is written exactly as before, and a drawing copied beside the
 * candles pastes beside the candles on any chart in any arrangement.
 */
export declare function portablePanes(list: readonly Drawing[], price: number): Drawing[];
/**
 * Fold a clipboard pane onto a pane a chart of `count` panes with its price
 * pane at `price` actually has: clamped to the pane count in clipboard order,
 * so a study drawing from a taller stack lands on the last study pane rather
 * than on the price pane, then put in the chart's own slots around its price pane.
 */
export declare function clampClipboardPane(paneIndex: number, count: number, price: number): number;
/**
 * A deep copy of `d` to insert as the user's own new drawing: no id, no
 * creation time and no policy, as a duplicate or a drag that copies makes.
 */
export declare function freshCopy(d: Drawing): Omit<Drawing, 'id' | 'createdAt' | 'policy'>;
/** Deep copy of the persisted fields, so a clone shares nothing with its source. */
export declare function cloneDrawing(d: Drawing): Drawing;
/** Serialise drawings into the namespaced payload written to the clipboard. */
export declare function encodeClipboardPayload(drawings: readonly Drawing[]): string;
/**
 * Validate one entry into a drawing with no id. Returns null for anything that
 * cannot be rendered: an unknown tool would throw inside the controller, and a
 * NaN anchor produces a drawing that can never be drawn or hit-tested again.
 * Accepts the 1.9.x shape too, lifting its text fields into `text`.
 */
export declare function sanitizeDrawing(value: unknown): Omit<Drawing, 'id'> | null;
/**
 * Parse clipboard text into drawings, or null when the text is not ours or is
 * not usable. All-or-nothing on purpose: a payload with one corrupt entry is a
 * corrupt payload, and pasting the other nine silently would be worse than
 * pasting none.
 */
export declare function decodeClipboardPayload(text: unknown): Omit<Drawing, 'id'>[] | null;
export interface DrawingClipboardOptions {
    /** Where to read and write. Defaults to `navigator.clipboard` when present. */
    port?: ClipboardPort | null;
    /**
     * Keep a copy in the shared in-memory clipboard so copy and paste keep
     * working when the OS clipboard is unavailable or the permission is refused.
     * Default true. Set false to make a failed system write a failed copy, which
     * a host that must not silently lose cross-tab transfer may prefer.
     */
    fallbackToMemory?: boolean;
}
/**
 * The clipboard as the controller sees it: drawings in, drawings out, no
 * exceptions escaping. Every failure mode (no clipboard API, refused
 * permission, foreign text, corrupt payload) reduces to `false` or `null`.
 */
export declare class DrawingClipboard {
    private _port;
    private _fallback;
    /** Why the last operation did not reach the OS clipboard, if it did not. */
    private _lastError;
    constructor(options?: DrawingClipboardOptions);
    /** Swap the port at runtime (a host granting permission later, or a test). */
    setPort(port: ClipboardPort | null): void;
    /**
     * Turn the in-memory backstop off or on. With it off, a refused system write
     * is a failed copy, which is what a host wants when a cut that cannot reach
     * the OS clipboard must not delete the drawing.
     */
    setFallbackToMemory(enabled: boolean): void;
    /**
     * Why the OS clipboard was not used by the last call, or null when it was.
     * Set on a successful copy too, when the payload reached memory but not the
     * system clipboard: that copy works in this tab and will not appear in
     * another, which is exactly what a host wants to be able to tell the user.
     */
    lastError(): string | null;
    /**
     * Write drawings out. Resolves true when the payload is retrievable by a
     * later `read()` (through the system clipboard, or through memory when the
     * fallback is on), false when it is not, so a caller doing a cut knows
     * whether it is safe to delete the original.
     */
    write(drawings: readonly Drawing[]): Promise<boolean>;
    /**
     * Read drawings back, or null when there is nothing of ours to paste. The
     * system clipboard wins when it holds our payload, so a copy made in another
     * tab beats a stale in-tab one; memory is consulted when the read fails or
     * returns something that is not ours. That last case can paste an older copy
     * after the user has copied unrelated text elsewhere, which is the deliberate
     * trade: losing the copy whenever a browser refuses the read half of the
     * permission would be the worse surprise.
     */
    read(): Promise<Omit<Drawing, 'id'>[] | null>;
}
