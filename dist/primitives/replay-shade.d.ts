/**
 * Dims everything from a bar onward, and draws the line where the cut falls.
 *
 * Two jobs, one shape. Picking a replay start means answering "from here, what
 * happens next?", and the honest way to ask it is to hide the answer: the bars
 * to the right of the cursor are greyed while the user chooses, so a start bar
 * is picked on what was known at the time rather than on the shape of what
 * followed. Once replay is running the same veil marks the part of the session
 * that has not been reached yet.
 *
 * The shade is drawn over the series rather than under it, because covering the
 * future is the entire point: a translucent wash still shows the shape faintly,
 * which is what tells a user there is more session there to walk into.
 */
import type { IPrimitive, PrimitiveHost, PrimitiveRenderContext, ZOrder } from './primitive.js';
export interface ReplayShadeOptions {
    /**
     * The last bar left uncovered. Everything after it is dimmed. Null draws
     * nothing at all, which is how a host keeps one instance around across
     * entering and leaving the mode.
     */
    index: number | null;
    /** Wash colour over the covered bars. Default a dark, low-alpha neutral. */
    color?: string;
    /** The rule at the cut. Default a muted blue, the colour of a chosen thing. */
    lineColor?: string;
    lineWidth?: number;
    /** Draw the divider. Default true. */
    lineVisible?: boolean;
    zOrder?: ZOrder;
    id?: string;
}
export declare class ReplayShade implements IPrimitive {
    private _opts;
    private _host;
    constructor(opts: ReplayShadeOptions);
    attached(host: PrimitiveHost): void;
    detached(): void;
    zOrder(): ZOrder;
    /** Takes no part in autoscale: it covers bars, it is not one. */
    autoscaleInfo(): null;
    /** Never hit, so the click that picks a bar reaches the chart. */
    hitTest(): null;
    /** Moving or clearing the cut repaints at once: a host sets it on a click, not only on a pointer move. */
    setOptions(patch: Partial<ReplayShadeOptions>): void;
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
}
