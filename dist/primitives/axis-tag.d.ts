/**
 * The price tag a price line or a price level puts in the price-axis column,
 * one routine so the level tags and the alert and order tags keep lining up
 * when tag geometry changes.
 *
 * A tag sits in the column of the scale the pane binds, on its side, shrinks
 * its text to fit a narrow column, and is held whole inside the plot when its
 * price runs near an edge. A context that gives no placement keeps the
 * right-edge tag every primitive has always drawn.
 */
/**
 * The slice of a primitive's render context a tag reads, which
 * `PrimitiveRenderContext` has. Declared here rather than imported so this
 * module stays out of the import loop the primitive types sit in.
 */
interface AxisTagContext {
    dpr: number;
    plotWidth: number;
    plotHeight: number;
    priceAxisWidth: number;
    priceAxisSide?: 'left' | 'right' | 'hidden';
    priceAxisOffset?: number;
}
/**
 * Draw `text` on a tag of `fill` at device-pixel `y`, `height` device pixels
 * tall, in the caller's 11px font. Nothing is drawn for a hidden or zero-width
 * axis.
 *
 * `clipAlways` confines a left-column tag to its column even when the chart
 * gives no offset, measuring the column from its edges; without it such a tag
 * is measured from the axis width and not clipped. Price levels clip always
 * and price lines do not, which is how each has always drawn.
 */
export declare function drawAxisTag(ctx: CanvasRenderingContext2D, rc: AxisTagContext, y: number, text: string, fill: string, ink: string, height: number, clipAlways: boolean): void;
export {};
