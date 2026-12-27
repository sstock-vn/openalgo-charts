/**
 * Painting the marks primitives put on the axes (`IPrimitive.axisMarks`): price
 * tags and a band in the price strip of their own pane, date pills and a band
 * on the time strip under the bottom pane. Both go on the overlay canvas before
 * the crosshair, whose readouts are painted last and win where they meet; a
 * mark the crosshair tag would cut in half is left out rather than half shown.
 */
import type { AxisMarks } from '../primitives/axis-marks.js';
/** What the marks read off the scales, kept structural so this module stays out of the pane's type graph. */
type PriceScale = {
    priceToY(price: number): number;
    format(price: number): string;
};
type TimeScale = {
    indexToX(index: number): number;
};
type DataLayer = {
    timeToIndexFloat(time: number): number;
};
type ChartTheme = {
    background: string;
};
/**
 * The axis renderers the marks paint with: the crosshair's own tag and pill,
 * handed in by the pane, which already imports them, so this module does not
 * join the render modules' import cycle with the pane.
 */
export interface MarkPainters<S> {
    tag(g: CanvasRenderingContext2D, text: string, x: number, y: number, dpr: number, bg: string, fg: string, anchor: 'right', style: S): void;
    tagWidth(g: CanvasRenderingContext2D, text: string, dpr: number, style: S): number;
    tagHeight(dpr: number): number;
    pill(g: CanvasRenderingContext2D, text: string, x: number, y: number, dpr: number, look: {
        background: string;
        textColor: string;
        backplate: string;
    }, style: S): void;
}
/** The marks of every primitive that has them; one that throws contributes none. */
export declare function collectAxisMarks<C, P extends {
    axisMarks?(rc: C): AxisMarks | null;
}>(primitives: readonly P[], rc: (p: P) => C): AxisMarks[];
/**
 * The price marks in one axis strip, already clipped to it: `start` and `end`
 * are its device-px edges, `crossY` the crosshair's media y in this pane.
 */
export declare function paintPriceMarks<S>(g: CanvasRenderingContext2D, marks: readonly AxisMarks[], scale: PriceScale, paint: MarkPainters<S>, strip: {
    start: number;
    end: number;
    side: 'left' | 'right';
}, dpr: number, axisStyle: S, crossY: number | null): void;
/** The time marks on the bottom pane's time strip, which starts at `top` (media px). */
export declare function paintTimeMarks<S>(g: CanvasRenderingContext2D, marks: readonly AxisMarks[], paint: MarkPainters<S>, at: {
    timeScale: TimeScale;
    dataLayer: DataLayer;
    theme: ChartTheme;
    top: number;
    height: number;
    width: number;
}, dpr: number, axisStyle: S, label: ((time: number) => string) | undefined, timezone: string | undefined): void;
export {};
