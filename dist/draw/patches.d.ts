/**
 * What an edit changed, read off two versions of a drawing: the one anchor a
 * points patch moved, and a history step's change laid over the drawing as
 * it stands now. Pure, and kept apart from the controller so it can grow
 * without the controller growing with it.
 */
import type { DrawingPoint } from './types.js';
/**
 * The index of the one anchor that differs between two sets, or null when
 * none or several do. What a tool's constraint is told a points patch moved.
 */
export declare function changedAnchor(prev: readonly DrawingPoint[], next: readonly DrawingPoint[]): number | null;
/**
 * `current` with only what differs between `before` and `after` applied, key
 * by key and into nested records. A history step is replayed this way rather
 * than by putting `after` back whole, so a field it never touched keeps what
 * happened to it since: a later edit made on a linked chart, say.
 */
export declare function historyPatch(current: unknown, before: unknown, after: unknown): unknown;
