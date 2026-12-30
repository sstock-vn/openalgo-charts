import { type WidgetContext } from './context.js';
/**
 * A study legend's eye, gear and cross, the cross on an order or position line,
 * and the buttons of a pane and of a price axis are painted on the canvas, with no element to carry a name, so the
 * chart's hover id raises the widget's tip at the pointer saying what a press
 * does. Returns the teardown.
 */
export declare function canvasButtonTips(ctx: WidgetContext, chartEl: HTMLElement): () => void;
