import { IndicatorInputError } from '../index.js';
import type { IndicatorCalcContext, IndicatorDescriptor, IndicatorSettings } from '../index.js';
type Select = (settings: Readonly<IndicatorSettings>, context?: IndicatorCalcContext) => string | null;
/**
 * A timeframe the chart's own bars cannot be folded to, though requested
 * history of it could be drawn: refused by the local fold alone.
 */
export declare class UnfoldableTimeframe extends IndicatorInputError {
}
/** Share the requested lifecycle while retaining the original descriptor's rendering hooks. */
export declare function createTimeframeHistory(original: IndicatorDescriptor, folded: IndicatorDescriptor, historyBars: (settings: Readonly<IndicatorSettings>) => number | null, select: Select): IndicatorDescriptor;
export {};
