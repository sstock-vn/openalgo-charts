/**
 * A drawing a host hands the controller, made into the drawing it stores.
 * Pure: the controller mints the id and appends the result, so this needs no
 * registry, no chart and no history.
 */
import type { Drawing, DrawingInput, DrawingStyle, DrawingTool } from './types.js';
/** @internal Reserved persistence metadata; a duplicate is a new drawing lineage. */
export declare const DRAWING_LINK_METADATA_KEY = "openalgo-charts/drawing-link";
/** The stored drawing for `drawing` under `id`, its tool's defaults under the caller's own. */
export declare function drawingFromInput(drawing: DrawingInput, id: string, tool: DrawingTool, defaultStyle: DrawingStyle): Drawing;
