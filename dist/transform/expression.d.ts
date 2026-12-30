/**
 * Symbol arithmetic: a chart of `NIFTY1!/NSE:RELIANCE`, `(A+B)/2`, `1/GOLD`.
 *
 * Two halves, deliberately separate. `parseExpression` turns a string into an
 * AST and, crucially, tells the caller which symbols it needs *before* any data
 * is fetched, so a host can resolve and load exactly those legs.
 * `evaluateExpression` then folds the legs into one synthetic bar series.
 *
 * The engine does no fetching. A host owns symbol resolution and history, the
 * same way `addComparison` takes bars rather than a symbol.
 *
 * ## Why the high and low are approximations
 *
 * A bar says where a market opened, closed, and how far it travelled, but not
 * *when* it was at each price. For `A/B` the true high of the ratio needs the
 * instant A was highest relative to B, and two OHLC bars do not record that.
 *
 * So the extremes are computed by interval arithmetic: each leg contributes
 * `[low, high]`, every operator maps intervals to intervals, and the result's
 * interval is the range the expression *could* have covered. That bound is
 * guaranteed to contain the truth and is usually wider than it, because it
 * assumes the legs hit their extremes at the worst possible moments. Open and
 * close need no such trick: they are read from the legs' own opens and closes,
 * which are simultaneous by definition, and so are exact.
 *
 * One consequence worth knowing: an interval cannot tell that two mentions of
 * the same symbol move together, so `A/A` bounds to `[low/high, high/low]`
 * rather than collapsing to 1. That is the classic dependency problem, and it
 * is why `ohlc: 'close'` (a line from exact closes) is the default.
 */
import type { Bar } from '../model/bar.js';
/** A parsed expression, with the symbols it needs. */
export interface SymbolExpression {
    /** The source, as typed. */
    readonly source: string;
    /** Distinct symbols, in first-seen order. The first is the default time grid. */
    readonly symbols: readonly string[];
    /** Opaque syntax tree. */
    readonly ast: ExpressionNode;
}
export interface EvaluateOptions {
    /**
     * `'close'` (default) evaluates only the closes, giving a flat bar whose four
     * values are equal: exact, and honest about what two OHLC bars can support.
     * `'interval'` additionally bounds the high and low as described above.
     */
    ohlc?: 'close' | 'interval';
    /**
     * The leg whose bars define the time grid. Defaults to the first symbol.
     * Every other leg is matched to it by timestamp; a bar with no match on some
     * leg produces a gap rather than a guess.
     */
    primary?: string;
    /**
     * Omitted by default. 'sum' reports the activity of distinct expression legs,
     * once each, without price coefficients or signs. This is combined leg
     * activity, not a traded quantity of the synthetic instrument. All matched
     * legs must have finite nonnegative volume; otherwise volume stays absent.
     */
    volume?: 'sum';
}
/**
 * The syntax tree behind a parsed expression. Exported so the type of
 * `SymbolExpression.ast` has a name; a host builds one with `parseExpression`,
 * never by hand.
 */
export type ExpressionNode = {
    k: 'num';
    v: number;
} | {
    k: 'sym';
    name: string;
} | {
    k: 'neg';
    a: ExpressionNode;
} | {
    k: 'bin';
    op: '+' | '-' | '*' | '/' | '^';
    a: ExpressionNode;
    b: ExpressionNode;
} | {
    k: 'fn';
    name: ExpressionFunctionName;
    args: ExpressionNode[];
};
/** The functions an expression may call. */
export type ExpressionFunctionName = 'abs' | 'sqrt' | 'ln' | 'log' | 'log10' | 'exp' | 'min' | 'max' | 'pow';
export declare class ExpressionError extends Error {
    readonly position: number;
    constructor(message: string, position: number);
}
/**
 * Parse `source` into an expression and the symbols it needs.
 *
 * ```ts
 * const e = parseExpression('NIFTY1!/NSE:RELIANCE');
 * e.symbols; // ['NIFTY1!', 'NSE:RELIANCE'] -> fetch exactly these
 * ```
 *
 * Throws `ExpressionError` with the offending character's index, so a search
 * box can underline it. A bare symbol parses too, which lets one code path
 * handle both an ordinary chart and a synthetic one.
 */
export declare function parseExpression(source: string): SymbolExpression;
/** True when `source` is a single plain symbol, needing no arithmetic. */
export declare function isPlainSymbol(source: string): boolean;
/**
 * Fold the legs into one synthetic series.
 *
 * `legs` maps each symbol in `expr.symbols` to its bars. A symbol with no
 * entry, or a bar the primary has and a leg does not, yields no output bar: the
 * series gaps there rather than carrying a stale price forward, because a
 * ratio against yesterday's close is a number that was never true.
 *
 * ```ts
 * const e = parseExpression('NIFTY1!/NSE:RELIANCE');
 * const bars = evaluateExpression(e, { 'NIFTY1!': a, 'NSE:RELIANCE': b });
 * chart.addSeries('line').setData(bars);
 * ```
 *
 * Volume is absent by default. Opt into `volume: 'sum'` to report the combined
 * activity of the matched legs, independently of the price expression.
 * Open interest is always absent: an expression has no single contract position.
 */
export declare function evaluateExpression(expr: SymbolExpression, legs: Readonly<Record<string, readonly Bar[]>>, options?: EvaluateOptions): Bar[];
