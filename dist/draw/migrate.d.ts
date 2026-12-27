/**
 * The drawing migration: 1.9.x to 2.0, and document version 2 to 3.
 *
 * Hosts persist `toJSON()` verbatim, and a 1.9.x host has done so for a long
 * time: a bare `Drawing[]` per pane in local storage, for a great many users.
 * Version 2 moved every text field out of the style bag, made `levels` a list
 * of {@link FibLevel} rather than bare ratios, and gave each drawing a
 * `zIndex`. Reading an old save through the new types would lose the text and
 * the levels silently, and the user would open 2.0 to a chart with holes in
 * it. This is the one place the old shape is understood, so nothing
 * downstream needs to.
 *
 * Rules, in the order of what they protect:
 *
 * - A drawing that can be rendered is kept. An optional field with the wrong
 *   type is dropped on its own; only an entry with no usable tool, anchors or
 *   pane is dropped, because it could never be drawn again anyway. The
 *   clipboard is stricter (a paste is all-or-nothing) and gates before it
 *   calls this.
 * - Ids and array order survive. The list order is the paint order, and a
 *   host may hold ids of its own against the drawings.
 * - Unknown fields are dropped, so the style bag stays closed and a stray key
 *   never reaches the model.
 * - An unregistered tool is not a reason to drop anything: a plugin tool may
 *   register after the layout is restored. This module never consults the
 *   registry, which also keeps it pure.
 * - A viewport drawing keeps its `viewportPoints` and carries no data
 *   anchors; one without usable viewport anchors is dropped, since falling
 *   back to its data anchors would put it somewhere it never was. Data is the
 *   default space and is never written out, so a document with no viewport
 *   drawing comes back exactly as it went in.
 * - Garbage yields an empty document. This runs on the load path, where an
 *   exception would take the whole chart down with it.
 *
 * Version 3 added one optional field, the interval range a drawing is shown
 * on, so a version 2 document needs no upgrade and comes back unchanged,
 * version and all. A range is kept when it names at least one bound, and the
 * document out is version 3 only when a drawing kept one. A document from a
 * later version is read the same lenient way: what this build knows is kept
 * and the rest dropped, since refusing it would empty the chart on load.
 *
 * 2.7.1 gave the Elliott impulse and correction an origin anchor. One saved
 * before has an anchor fewer, and gains an origin on its first anchor, where
 * it draws nothing (see elliott.ts); the document version stays as it was,
 * since the shape of a drawing did not change, only how many anchors a tool
 * takes.
 *
 * Idempotent on a version 2 or 3 document, so a host can call it on every load.
 */
import type { Drawing, DrawingsDocument, DrawingGroup } from './types.js';
/** Whether `v` is a colour a drawing may keep. Internal: the clipboard's gate shares it. */
export declare const isColor: (v: unknown) => v is string;
/**
 * Upgrade saved drawings to the current document shape. Accepts a 1.9.x
 * `Drawing[]` or a {@link DrawingsDocument} of any version. Every field is
 * validated, the 1.9.x text keys are lifted out of the style bag into `text`,
 * bare level ratios become coloured levels, and array order is kept. An entry
 * that could never be rendered is dropped; anything unparseable yields an
 * empty document rather than an error. The result is version 3 when a drawing
 * carries an interval range and version 2 otherwise.
 */
export declare function migrateDrawings(input: unknown): DrawingsDocument;
/**
 * A saved drawings document (an undo snapshot) with every drawing moved to the
 * pane `map` names, and those whose pane `map` drops removed along with their
 * group memberships. For a pane that moved or closed after the snapshot.
 */
export declare function remapDocumentPanes(value: string, map: (index: number) => number | null): string;
/** Ignore stale or malformed group records, with the first valid membership winning. */
export declare function migrateGroups(input: unknown, drawings: readonly Drawing[]): DrawingGroup[];
