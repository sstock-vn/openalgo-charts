export declare const TRANSFORM_TIER: 'transform';
/**
 * Register the Family-B custom renderers (point-figure, kagi) and the six
 * transforms a chart can apply itself (`registeredSeriesTransforms`). Called
 * as a side effect when this tier is imported, and also exported so consumers
 * whose bundler aggressively tree-shakes a bare `import '@sstock/charts/transform'`
 * can call it explicitly. Idempotent.
 *
 * (Heikin Ashi / Renko / Range / Line Break render as a 'candlestick' series and
 * need no new type: only P&F and Kagi have custom renderers.)
 */
export declare function registerTransformChartTypes(): void;
export type { ISeriesTransform } from './transform.js';
export { runTransform, ensureIncreasingTimes } from './transform.js';
export { HeikinAshiTransform } from './heikin-ashi.js';
export { RenkoTransform, type RenkoOptions } from './renko.js';
export { RangeBarsTransform, type RangeOptions } from './range-bars.js';
export { LineBreakTransform, type LineBreakOptions } from './line-break.js';
export { PointFigureTransform, type PointFigureOptions, type PointFigureColumn, type PointFigureMethod, type PointFigureBoxMode, } from './point-figure.js';
export { KagiTransform, type KagiOptions } from './kagi.js';
export { parseExpression, evaluateExpression, isPlainSymbol, ExpressionError, type SymbolExpression, type ExpressionNode, type ExpressionFunctionName, type EvaluateOptions, } from './expression.js';
