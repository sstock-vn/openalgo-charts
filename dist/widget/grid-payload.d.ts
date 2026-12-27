import type { DrawingDocumentStore, DrawingsDocument } from '../draw/index.js';
import type { WorkspacePayload } from '../workspace/index.js';
/** Each chart's drawing documents, by pane id, then by instrument key. */
export type ChartDrawings = Map<string, Map<string, DrawingsDocument>>;
/**
 * One cell's store, inside `docs`. The documents are copied on the way in,
 * so a later change on the chart never edits one the grid is about to save.
 * `changed` hears the key of each document the chart writes, with the one it
 * replaces. An instrument whose last drawing was deleted keeps an empty
 * document rather than none, so a layout saved before the deletion, which
 * seeds only an instrument with nothing stored, does not bring it back.
 */
export declare function cellDrawingStore(id: string, docs: ChartDrawings, changed: (key: string, before: DrawingsDocument | undefined) => void): DrawingDocumentStore;
/** The saved drawings entry, read defensively: anything it cannot use is left out, never thrown. */
export declare function readChartDrawings(value: unknown): ChartDrawings;
/** What a grid cannot honour, checked before anything is built. Empty when the payload is usable. */
export declare function checkWorkspace(p: WorkspacePayload): string;
