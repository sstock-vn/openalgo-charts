/**
 * A line's own label: one block of text centred on the segment its two
 * anchors span, turned to the segment's angle and kept upright, sitting above
 * it, on it or below it. The painter and `labelFrame` share one layout, so an
 * inline editor laid over the frame covers exactly the painted text.
 */
import type { DrawContext, Drawing, LabelFrame, ScreenPoint } from './types.js';
/**
 * Where the label of the segment from `a` to `b` goes, in the px of `a` and `b` at
 * ratio `d`: its centre, size and angle. `measure` sizes the text; `null`
 * estimates it from the character count, and leaving it out uses the shared
 * probe canvas. An empty label still has a frame (one empty line), which is
 * where an editor opens on it.
 */
export declare function lineLabelFrame(a: ScreenPoint, b: ScreenPoint, drawing: Drawing, d?: number, measure?: CanvasRenderingContext2D | null): LabelFrame;
/** Paint the label of the segment from `a` to `b` (device px). An empty label paints nothing. */
export declare function lineLabel(c: DrawContext, a: ScreenPoint, b: ScreenPoint): void;
/**
 * `text`, dimmed, in the label's place on a selected drawing that has none:
 * `frame` is in media px, laid out for `text` itself.
 */
export declare function labelPlaceholder(ctx: CanvasRenderingContext2D, dpr: number, frame: LabelFrame, text: string, drawing: Drawing, color: string): void;
