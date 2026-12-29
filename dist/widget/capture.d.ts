/**
 * The two ways a picture of a chart leaves the page, shared by the chart's
 * capture menu (topbar.ts) and the chart grid's (grid-capture.ts): a PNG
 * handed to the browser as a download, and a PNG put on the clipboard. Each
 * reports what really happened, so a menu never says saved or copied for a
 * picture that did not leave.
 */
import { type WidgetTranslationOptions } from './localization.js';
/**
 * Hand the `picture` to the browser as a PNG named `filename`. False when
 * there is none, or it could not be handed over: a canvas tainted by a
 * cross-origin image refuses to be read, and a runtime without a document
 * cannot click.
 */
export declare function downloadCanvas(doc: Document, picture: () => HTMLCanvasElement | null, filename: string): boolean;
/** Whether the runtime can put an image on the clipboard: it needs https or localhost. */
export declare function canCopyImage(): boolean;
/**
 * Put `canvas` on the clipboard as a PNG. `say` hears the outcome in the
 * words a status line or a toast shows: `copied` once the clipboard has it,
 * or why it does not, as an error.
 */
export declare function copyCanvasImage(text: WidgetTranslationOptions, canvas: HTMLCanvasElement, copied: string, say: (message: string, kind: 'info' | 'error') => void): void;
