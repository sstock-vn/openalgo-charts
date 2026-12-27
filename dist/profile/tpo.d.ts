/**
 * Time Price Opportunity / Market Profile (ARCHITECTURE.md §6A). Buckets
 * intraday bars into TPO periods and counts how many periods traded at each
 * price. Derives POC, Value Area, and the Initial Balance (first periods'
 * range). Derivable from OHLCV intraday bars. Pure + testable.
 */
import type { Bar } from '../model/bar.js';
import type { TpoResult } from './profile-model.js';
/**
 * One TPO profile over all of `bars`, a period every `periodBars` bars. A
 * `periodBars` below 1 counts as 1; otherwise the arguments are taken as
 * given: a `tickSize` that is not a positive finite number gives an empty
 * profile, and `valueAreaPercent` is a fraction that is not clamped.
 */
export declare function computeTpo(bars: readonly Bar[], periodBars: number, tickSize: number, valueAreaPercent?: number, ibPeriods?: number): TpoResult;
