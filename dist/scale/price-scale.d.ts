export interface PriceRange {
    min: number;
    max: number;
}
/**
 * Price-scale mode, each one a coordinate transform (see `PriceScale._t`):
 * `linear` is the identity, `logarithmic` is log10, and `percentage` /
 * `indexed-to-100` rebase every price against a baseline: percent change from
 * it, or the baseline rebased to 100. The rebasing pair needs a baseline from
 * the data before it can transform anything, see `PriceScale.setBaseline`.
 *
 * Overlay scales are supported in every mode: a series added with
 * `priceScaleId: ''` gets a hidden scale with its own autoscale, see
 * `Pane._scaleFor`.
 */
export type PriceScaleMode = 'linear' | 'logarithmic' | 'percentage' | 'indexed-to-100';
/**
 * The four price-scale modes, in the order a menu lists them. The one list:
 * restore, the hit prefilter and the settings schema read it, so a fifth mode
 * is added here and in the type above.
 */
export declare const PRICE_SCALE_MODES: readonly PriceScaleMode[];
/** Whether a mode rebases prices against a baseline rather than mapping them directly. */
export declare function isRebasing(mode: PriceScaleMode): boolean;
export interface PriceScaleOptions {
    /** Fraction of pane height kept empty at top/bottom (default 0.1 each). */
    marginTop: number;
    marginBottom: number;
    /**
     * Instrument tick size (minMove), e.g. 0.05. 0 infers it from the range.
     *
     * A property of the instrument and not of the axis, so it belongs only on a
     * scale that quotes one. An oscillator's pane reads in its own units and is
     * left at 0 there, which is why `Chart.setPriceScaleOptions` withholds it
     * from those panes rather than broadcasting it like the rest of this block.
     */
    minMove: number;
    /**
     * Least decimals a scale with no tick will print. 0 leaves the span to
     * decide alone, which is right for a price axis and too coarse for a bounded
     * oscillator: see `precision()`.
     *
     * Ignored once `minMove` is set, because a declared tick is a stronger
     * statement about the instrument than a floor is about the axis.
     */
    minPrecision: number;
    /** Linear, logarithmic or rebased (percentage / indexed-to-100) mapping between price and y. */
    mode: PriceScaleMode;
    /** Flip the axis (price increases downward): for spread/short views. */
    inverted: boolean;
}
export declare const DEFAULT_PRICE_SCALE_OPTIONS: PriceScaleOptions;
/**
 * Pure: compute a price range from data extremes plus top/bottom margins.
 * Returns a padded [min,max]; widens a degenerate (flat) range so it's drawable.
 *
 * The margins are fractions of the **pane height**, so the data band occupies
 * the `1 - marginTop - marginBottom` left between them. Padding the data span
 * by the margin instead (which is what this did) makes the reserved space
 * depend on how tall the data happens to be: an overlay asking for `0.82` to
 * sit in the bottom 18% got `high + 0.82 * span`, leaving its bars 55% of the
 * pane. The difference only shows at large margins; at the 0.1 default the two
 * readings land within a few percent of each other.
 */
export declare function autoscaleRange(low: number, high: number, marginTop: number, marginBottom: number): PriceRange;
/**
 * `autoscaleRange` in the space the scale draws in. The margins are fractions
 * of the pane, so a log scale pads in log units: padded in price units, a
 * series from 150 to 1230 got a floor near 15 and a whole empty decade under
 * its lowest bar. A range a log scale cannot take the log of (zero, a
 * negative low, a flat series) keeps the price-space padding, and so does an
 * unbounded one, whose fallback is a range in price units, not in log units.
 */
export declare function scaleAutoscaleRange(mode: PriceScaleMode, low: number, high: number, marginTop: number, marginBottom: number): PriceRange;
export declare class PriceScale {
    private _options;
    private _height;
    private _min;
    private _max;
    private _autoScale;
    /**
     * True once a real range has been applied. The default 0..1 is a placeholder,
     * not a measurement: anything converting between y and price before that would answer
     * confidently with nonsense.
     */
    private _scaled;
    /**
     * Baseline for the rebasing modes. null is "nothing measured yet", the same
     * idea as `_scaled`: until the data supplies one there is no percent change
     * to report, so the transform stays the identity.
     */
    private _baseline;
    /**
     * A range declared by whoever owns this scale rather than measured from the
     * data: an oscillator's 0..100, a signal's -1..1. It is remembered, not just
     * applied, because "fit this axis" has a different answer on a declared axis:
     * the fit *is* the declared range, and a request to auto-fit has to be able
     * to find its way back to it. See `setFixedRange`.
     */
    private _fixedRange;
    private _fixedRangeOwner;
    /** Host writes can keep the same numeric range and still take control of the view. */
    private _manualRangeOverride;
    private _priceFormatter;
    constructor(options?: Partial<PriceScaleOptions>);
    get options(): PriceScaleOptions;
    /** Merge partial options (minMove, mode, inverted, margins) at runtime. */
    setOptions(opts: Partial<PriceScaleOptions>): void;
    setHeight(height: number): void;
    get height(): number;
    setPriceRange(range: PriceRange): void;
    /** Internal renderer projection update, preserving host ownership of the view. */
    setComputedRange(range: PriceRange): void;
    private _writePriceRange;
    /** Whether a real price range has been applied (see `_scaled`). */
    get scaled(): boolean;
    /**
     * Set the baseline the rebasing modes (`percentage`, `indexed-to-100`) quote
     * against. Ignored by `linear` and `logarithmic`.
     *
     * The baseline is *data*, not geometry, so the scale cannot find it alone:
     * the autoscale pass supplies the first value of the visible range each
     * frame. That is what makes panning re-base, so the axis always reads as
     * change measured from the left edge of what is on screen.
     *
     * Pass null when there is nothing to measure (no series, no visible bars).
     * A rebasing mode without a baseline falls back to the identity transform
     * and behaves exactly like `linear`, rather than answering confidently with
     * nonsense before the first frame.
     *
     * Note what a rebase does *not* do: it is affine over a range held in price
     * units, so it relabels the pane rather than reshaping it. One series looks
     * the same as it does on a linear scale, by definition (percent change is a
     * straight-line function of price). Two instruments become comparable when
     * each sits on its own scale with its own baseline, which is the overlay
     * mechanism, not a second transform here.
     */
    setBaseline(value: number | null): void;
    /** The baseline last supplied, or null if none (see `setBaseline`). */
    get baseline(): number | null;
    priceRange(): PriceRange;
    /** Whether the range tracks the data (true) or has been set manually (false). */
    get autoScale(): boolean;
    setAutoScale(on: boolean): void;
    /**
     * Declare the range this scale must hold, or pass null to withdraw it.
     *
     * It is what an indicator that owns its pane asks for (RSI 0..100, a signal
     * line -1..1): a band whose meaning is in the numbers themselves, so fitting
     * it to the values on screen would destroy the reading rather than improve
     * it. The scale goes manual while one is held, because the range is declared
     * and not measured, and `setAutoScale(true)` returns to it.
     *
     * Withdrawing (null) leaves the range where it is; the caller decides whether
     * the scale goes back under autoscale, because it is the one that knows
     * whether anything is left on the pane to measure.
     */
    setFixedRange(range: PriceRange | null): void;
    /** Internal host helper: install a study default without taking over a host-controlled range. */
    setOwnedFixedRange(owner: object, range: PriceRange): boolean;
    /** Internal host helper: withdraw only this owner's default, preserving later host range writes. */
    clearOwnedFixedRange(owner: object): boolean;
    /** Internal host helper: ownership is identity-based, independent of equal numeric endpoints. */
    ownsFixedRange(owner: object): boolean;
    /** Internal host metadata for saving an owned default and any later manual view override. */
    ownedFixedRangeState(owner: object): {
        manual: boolean;
    } | null;
    /** Whether an unused scale retains configuration beyond a measured automatic range. */
    hasConfiguration(): boolean;
    /** The declared range this scale is holding, or null. See `setFixedRange`. */
    get fixedRange(): PriceRange | null;
    /**
     * Whether the axis is where a fit would put it. An oscillator's declared range
     * (0 to 100) is its fit and is held rather than measured, so `autoScale` alone
     * would answer no on a pane nobody has touched.
     */
    get fitted(): boolean;
    /**
     * Forget the measured range and go back to the placeholder.
     *
     * Called when a scale loses its last series: the range it holds described
     * something that is no longer on the chart, and whatever arrives next may
     * plot nothing at all. An indicator whose entire output is a table plots no
     * values, and inheriting a departed oscillator's 0..100 left its pane
     * labelled with a ladder it had no prices for.
     *
     * A manually scaled axis is left alone: the user set that range, and nothing
     * would recompute it if it were thrown away.
     */
    reset(): void;
    /**
     * Manually scale the visible range around its centre. `factor` > 1 widens the
     * range (compress / zoom out), < 1 narrows it (expand / zoom in). Switches the
     * scale to manual mode so autoscale stops overriding it.
     *
     * Scaled in the space the axis draws in, as `scaleAtY` is. In price units,
     * widening a log axis over 100 to 1000 by a fifth dropped its floor under 1,
     * two empty decades beneath the data, and a little more took it past zero.
     */
    scaleAroundCenter(factor: number): void;
    /** Scale around a screen coordinate, retaining its price in every scale mode. */
    scaleAtY(y: number, factor: number): void;
    /**
     * Pan the visible range vertically by `dy` media px (dragging the plot up/down).
     * Works in transformed space so it's correct for log scales, and respects
     * `inverted`. Switches to manual mode so autoscale stops overriding it.
     */
    panByPixels(dy: number): void;
    /**
     * Recompute the visible range from data extremes + configured margins.
     *
     * The range stays in *price* units in every mode, so the rebasing modes need
     * no separate pass: their transform is affine with a positive scale factor,
     * which maps a margin of 10% of the price span onto a margin of 10% of the
     * percent span. Log pads in log space (`scaleAutoscaleRange`), so the data
     * keeps the same share of the pane there too.
     */
    autoscale(low: number, high: number, progress?: number): boolean;
    /**
     * The baseline actually in force, or null when this mode does not rebase or
     * the value it was given cannot carry one.
     *
     * Zero and negative baselines are rejected on purpose. Percent change from
     * zero is undefined (every price is an infinite move away), and a negative
     * baseline flips the sign of the whole transform, so a rising price would
     * draw *downward* on an axis that still labels itself normally. Falling back
     * to the identity is recoverable and obvious on screen; an axis that
     * silently runs backwards is neither. Instruments that legitimately cross
     * zero (spreads, oscillators) have no percent-of-baseline reading to want.
     */
    private _rebase;
    /**
     * Coordinate transform for the active mode: identity for linear, log10 for
     * log, and a rebase against the baseline for percentage/indexed-to-100.
     * The rebasing pair share one ladder: percent change is the index minus the
     * 100 it is rebased to.
     */
    private _t;
    private _tInv;
    /** Price to y (media px). A higher price gives a smaller y (top of pane), unless inverted. */
    priceToY(price: number): number;
    /** y (media px) to price. */
    yToPrice(y: number): number;
    /**
     * Decimal precision implied by minMove (or the visible range if unset).
     *
     * While a rebase is in force the labels are percent/index points, where a
     * price tick size means nothing: precision comes from the transformed span
     * instead, with two decimals as the floor traders expect of a percentage
     * ("+3.42%") and more only when the visible band is tighter than that.
     *
     * A scale carrying no tick is not quoting an instrument, so the span is all
     * there is to go on. That alone reads too coarse on a bounded oscillator: an
     * RSI spanning 0 to 100 implies a step of 1 and prints a whole-number ladder,
     * so a reading of 62.24 lands on a rung labelled "62" and a trader comparing
     * it to a 70 level is reading a number that has been rounded past the part
     * they care about. `minPrecision` is the floor for that case, and it is the
     * same two decimals the percent branch above already settles on for the same
     * reason.
     *
     * A log axis gives the bottom of the pane the most pixels per price, so the
     * span is read there: a hundredth of the pane at its foot. Read off the
     * linear span, a log chart from 2 to 3000 printed a crosshair at 2.35 as "2".
     */
    precision(): number;
    /**
     * Tick prices for the axis ladder, at most `maxTicks` of them. Linear gets
     * the nice ladder over the price range, exactly what the axis renderer used
     * to build for itself, and log a ladder whose rungs keep their spacing down
     * every decade (`logTicks`). Both keep to `minMove` when one is declared, so
     * no rung falls between two prices the instrument trades at.
     *
     * The rebasing modes need it built in *label* space: a nice price is an ugly
     * percentage, and a ladder of "+3.47%, +6.94%" is not a ladder. So the nice
     * values are chosen over the transformed range and mapped back to the prices
     * the axis positions with.
     */
    ticks(maxTicks?: number): number[];
    /** Snap a price to the instrument tick size (no-op if minMove is 0). */
    snapToTick(price: number): number;
    /**
     * Override the numeric formatting used for axis tick labels, the last-price
     * tag, and price-line labels (e.g. a currency or percent format). Pass null
     * to restore the default tick-size-aware `toFixed`.
     */
    setPriceFormatter(fn: ((price: number) => string) | null): void;
    /**
     * Format a price for axis/label display. While a rebase is in force the
     * label is the rebased value, "+3.42%" or "103.42", and it outranks a custom
     * price formatter: a currency prefix on a percent change would read as money
     * that is not there. The formatter takes over again the moment the mode does.
     * `signGains` false leaves the "+" off a percent change.
     */
    format(price: number, signGains?: boolean): string;
    /** Clamp a y to the pane (used by crosshair/order dragging). */
    clampY(y: number): number;
}
