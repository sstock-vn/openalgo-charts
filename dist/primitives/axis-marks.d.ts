/**
 * Marks a primitive puts on the axes: price tags in its pane's price axis and
 * date pills on the time axis, each with its own fill and ink, and a band
 * washing the stretch of either axis between two values. `text` is optional:
 * left out, the pane formats the value as its crosshair readout does. Since 2.7.5.
 */
export interface AxisMarks {
    prices?: ReadonlyArray<{
        price: number;
        text?: string;
        fill: string;
        ink: string;
    }>;
    priceBand?: {
        from: number;
        to: number;
        fill: string;
    };
    times?: ReadonlyArray<{
        time: number;
        text?: string;
        fill: string;
        ink: string;
    }>;
    timeBand?: {
        from: number;
        to: number;
        fill: string;
    };
}
