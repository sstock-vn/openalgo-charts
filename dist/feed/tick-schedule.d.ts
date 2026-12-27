/**
 * One band of a price-dependent tick schedule. Valid prices inside a band are
 * whole multiples of its tick, counted from zero rather than from `from`.
 */
export interface TickBand {
    /**
     * Lowest price the band covers, inclusive; it ends where the next band
     * starts. The first band has none: it covers every lower price, zero and
     * negative prices included. A floor is a price limit, not a tick rule.
     */
    readonly from?: number;
    readonly tick: number;
}
/**
 * A validated, ordered tick schedule: the increment an instrument trades in
 * at each price. Every boundary must be a multiple of the ticks on both of its
 * sides, so the boundary is itself a valid price, rounding within a band is
 * also the nearest valid price overall, and no step ever skips a boundary.
 */
export declare class TickSchedule {
    readonly bands: readonly TickBand[];
    /**
     * The finest grid every scheduled price lies on: the greatest common divisor
     * of the ticks. It is the smallest tick whenever the ticks nest, and finer
     * when they do not, because 20.05 on a 0.05 band is no multiple of 0.02.
     */
    readonly minMove: number;
    private readonly _digits;
    /** Validated like any host metadata: a plain JSON list is enough. */
    constructor(bands: readonly TickBand[]);
    /** The band a price falls in; an exact boundary belongs to the band it starts. */
    private _band;
    private _at;
    /** The tick at `price`, NaN when it is not finite. */
    tickAt(price: number): number;
    /**
     * The nearest valid price, NaN when `price` is not finite. A price halfway
     * between two valid prices, as written in decimal, rounds toward positive
     * infinity.
     */
    round(price: number): number;
    /**
     * The valid price `ticks` whole ticks from `price` (rounded first). Up from a
     * boundary uses the band that starts there, down from it the band below.
     */
    step(price: number, ticks: number): number;
}
