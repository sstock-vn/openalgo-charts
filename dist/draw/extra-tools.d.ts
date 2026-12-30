/**
 * Seven more tools: a filled arrow marker, text pinned to the screen, the
 * triangle and three-drives patterns, a projection sector, a pitchfork's fan
 * and a fixed-proportion Gann square. Geometry stays in media pixels, built
 * by `geometryTool` like the other analysis tools.
 */
import type { DrawingTool } from './types.js';
/** Text that keeps its place on the screen while the chart scrolls under it. */
export declare const ANCHORED_TEXT: DrawingTool;
/**
 * Three drives and the two corrections between them, seven turns in all. A
 * dotted line joins each drive's end to the next, labelled with how far that
 * drive ran against the correction before it.
 */
export declare const THREE_DRIVES: DrawingTool;
/** The seven, in the order the catalog lists them. Registration is owned by the built-in tool list. */
export declare const EXTRA_DRAWING_TOOLS: readonly DrawingTool[];
