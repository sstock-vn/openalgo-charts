/**
 * A word stamped faintly across the plot, to say what mode the chart is in.
 *
 * The case it exists for is replay: a chart showing a past session looks exactly
 * like a chart showing the present one, and a trader who forgets which they are
 * looking at can read a live decision off history. The mark is large, centred
 * and static on purpose. It is not decoration and not a brand: it is the answer
 * to "am I looking at the market or a recording of it", and it has to be
 * readable without being looked for.
 *
 * Distinct from `LogoWatermark`, which is a small corner image with a hover
 * label. This one draws text, takes no interaction, and reports no hit, so it
 * never intercepts a click meant for the chart under it.
 */
import type { IPrimitive, PrimitiveHost, PrimitiveRenderContext, ZOrder } from './primitive.js';
export interface TextWatermarkOptions {
    /** The word itself. Kept short: it is read at a glance, not studied. */
    text: string;
    /**
     * Cap height in px at the plot's natural size, scaled down on a narrow chart
     * so a long word never runs past the edges. Default 64.
     */
    fontSize?: number;
    /** 0..1. Default 0.08, which reads as present without competing with bars. */
    opacity?: number;
    /** Default a neutral grey that works on either theme. */
    color?: string;
    font?: string;
    /**
     * Below the series by default. A mode marker that covered the candles would
     * be worse than no marker, since the candles are what the mode is about.
     */
    zOrder?: ZOrder;
    id?: string;
}
export declare class TextWatermark implements IPrimitive {
    private _host;
    private _opts;
    constructor(opts: TextWatermarkOptions);
    zOrder(): ZOrder;
    attached(host: PrimitiveHost): void;
    detached(): void;
    autoscaleInfo(): null;
    /** Never hit: the mark must not eat a click aimed at the chart beneath it. */
    hitTest(): null;
    setOptions(patch: Partial<TextWatermarkOptions>): void;
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
}
