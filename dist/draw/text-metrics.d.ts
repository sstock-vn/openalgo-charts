/** Keep measurements within one paint so newly loaded fonts cannot leave stale widths. */
export declare function withDrawingTextMetrics<T>(ctx: CanvasRenderingContext2D, paint: () => T): T;
export declare function drawingTextWidth(ctx: CanvasRenderingContext2D, text: string): number;
