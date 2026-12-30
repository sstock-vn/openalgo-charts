/**
 * What drawings put on the axes (`IPrimitive.axisMarks`, painted by the pane):
 * a selected drawing's anchor prices and times with a band between, when the
 * selection look asks for them, and the marks a drawing keeps whether
 * selected or not (`priceTag: 'axis'`, `showTime`), in its own colour. Text is
 * left to the pane, which formats it as the crosshair readout.
 */
import type { AxisMarks, PrimitiveRenderContext } from '../index.js';
import type { Drawing, DrawingSelectionStyle } from './types.js';
/** The marks of `drawings` in one layer, or null when there are none. */
export declare function drawingAxisMarks(drawings: readonly Drawing[], selected: readonly string[], look: DrawingSelectionStyle, rc: Pick<PrimitiveRenderContext, 'theme'>): AxisMarks | null;
