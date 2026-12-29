/**
 * P&L and risk math (ARCHITECTURE.md §9.1). Pure functions: the hot path on
 * every LTP tick, and the part most worth unit-testing.
 */
import type { Position } from './types.js';
/** Unrealized P&L for a position at the given last price. */
export declare function unrealizedPnl(position: Position, ltp: number): number;
/** Unrealized P&L as a percentage of the entry notional. */
export declare function unrealizedPnlPercent(position: Position, ltp: number): number;
/** Breakeven price (entry ± per-unit charges; charges default 0). */
export declare function breakeven(position: Position, chargesPerUnit?: number): number;
/** Risk:reward for a bracket relative to entry. Returns null if risk is zero. */
export declare function riskReward(entry: number, stop: number, target: number): number | null;
/** True if a stop/target is correctly placed for the side (long: SL<entry<TP). */
export declare function bracketValid(side: 'BUY' | 'SELL', entry: number, stop: number, target: number): boolean;
