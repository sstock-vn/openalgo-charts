import type { IndicatorDescriptor } from '../index.js';
export declare const INDICATORS_TIER: 'indicators';
export { createTimeframeProvider } from './timeframe-provider.js';
export type { TimeframeProviderOptions } from './timeframe-provider.js';
export type { TimeframeOptions } from './timeframe.js';
/** Every built-in descriptor, in picker order. */
export declare const BUILTIN_INDICATORS: readonly IndicatorDescriptor[];
/**
 * Register every built-in indicator. Called as a side effect on import, and
 * exported so bundlers that aggressively tree-shake a bare side-effect import
 * can call it explicitly. Idempotent.
 */
export declare function registerBuiltinIndicators(): void;
export { SMA, EMA, WMA, VWAP, BOLLINGER, SUPERTREND, HALFTREND, PARABOLIC_SAR, ICHIMOKU } from './trend.js';
export { RSI, MACD, STOCHASTIC, ADX, CCI, MFI, ATR, WILLIAMS_VIX_FIX } from './momentum.js';
export { VOLUME, OBV, ADL } from './volume.js';
export { OPEN_INTEREST, OPEN_INTEREST_CHANGE, OPEN_INTEREST_BUILDUP } from './open-interest.js';
export * from './overlay.js';
export * from './oscillators.js';
export * from './volatility.js';
export * from './flow.js';
export * from './adaptive.js';
export * from './averages.js';
export * from './strength.js';
export * from './indices.js';
export * from './ranges.js';
export * from './signals.js';
export * from './studies.js';
export * from './wavetrend.js';
export * from './seasonality.js';
export * from './exponential.js';
export * from './swings.js';
export { sma, wma, rma, stdev, highest, lowest, nulls } from './calc.js';
export { smaSeededEma, change, roc, dev, percentRank, alma, vwma, highestBars, lowestBars, rollingSum, cumulative, linreg, swma, stoch, percentileNearestRank, correlation, cci, pivotHigh, pivotLow, barsSince, valueWhen, } from './calc.js';
export { createTier2Indicator, type Tier2Descriptor, type Tier2Context, type Tier2Point } from './external.js';
export { securitySeries, securityExpression, type SecuritySeries, type SecurityOptions, type SecurityExpressionOptions } from './security.js';
export { withTimeframe } from './timeframe.js';
export { rollingMedian, rollingMode, rollingVariance, rollingRange, percentileLinear, rankCorrelation, centerOfGravity, runningMin, runningMax, crossesAbove, crossesBelow, crosses, rising, falling, type NumericalWindowOptions, type RollingVarianceOptions, } from './statistics.js';
export { alignRequestedExpression, requestedIntrabars, type RequestedBarsSnapshot, type RequestedExpression, type RequestedAlignmentOptions, type RequestedTimeWindow, type RequestedIntrabarOptions, type RequestedIntrabarValues, } from './requested-context.js';
export { createRequestedIndicator, type RequestedIndicatorDescriptor, type RequestedIndicatorContext } from './requested-indicator.js';
export { inheritedDataVariant } from './inherited-variant.js';
