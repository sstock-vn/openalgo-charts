/**
 * The chart grid's persisted desk: the store behind `persist`, the debounced
 * and the prompt write after a change, the flush when the page goes away, the
 * user's chords shared by every chart, and reading the stored desk back when
 * the grid is built.
 *
 * Its own module so grid.ts carries the layout and the charts. Each function
 * takes the grid's state (`GridState`, grid.ts) and reads or writes only its
 * persistence fields besides what it names.
 */
import type { WorkspacePayload } from '../workspace/index.js';
import { type DrawingsDocument } from '../draw/index.js';
import { WidgetStorage } from './context.js';
import { type ChartDrawings } from './grid-payload.js';
import type { Cell, ChartGridApplyReport, GridState } from './grid.js';
/**
 * The store behind `persist`, or none. Its failures are said on the active
 * chart, and the desk follows what another tab on it saves (`heard`).
 */
export declare function gridStorage(s: GridState): WidgetStorage;
/**
 * What a cell's drawing store calls for each document the chart writes:
 * changed here, from the document it replaced, unless the grid is following
 * the store. A document changed again keeps the first: the change to save is
 * everything since.
 */
export declare const markChanged: (s: GridState, cell: string) => (key: string, before: DrawingsDocument | undefined) => void;
/**
 * The page is shown again after another tab saved the desk. With nothing of
 * its own to save, the grid opens that desk as a reload would, and holds it
 * (`held`) until the user changes something, so two tabs taking turns never
 * write one desk back and forth.
 */
export declare function catchUp(s: GridState, apply: Apply): void;
/** A stream of changes (a pan, a zoom, a drag) settles before it is written. */
export declare function scheduleSave(s: GridState): void;
/**
 * A discrete change (a preset, a link, an instrument) is written before the
 * task ends. A write left to a timer or to the unload flush can be lost when
 * the page reloads at once: one browser engine was seen to drop storage
 * writes made while the page unloads.
 */
export declare function saveSoon(s: GridState): void;
export declare function saveNow(s: GridState): void;
/**
 * The user's chords belong to the desk, not to one chart: one record in the
 * grid's storage, applied to every chart and passed on when a chart changes it.
 */
export declare function followChords(s: GridState, cell: Cell): void;
/**
 * A debounced save still pending when the tab closes or hides is the user's
 * last change, and so is a layout's inside autosave's quiet period; an
 * asynchronous store journals what may not land in time. Only a save still
 * pending, or one the store refused, is written: a tab left for another on
 * the same desk, or closed after it, would otherwise write its older desk
 * over the one saved there.
 */
export declare function leaving(s: GridState): void;
type Apply = (payload: WorkspacePayload, docs: ChartDrawings) => ChartGridApplyReport;
/** Open the stored desk now over a synchronous store, or once an asynchronous one has answered. */
export declare function openStoredDesk(s: GridState, apply: Apply): void;
export {};
