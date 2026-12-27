/**
 * Depth-of-market ladder (ARCHITECTURE.md §9.4). Docked to the right of the
 * plot, price-aligned to the price scale. Depth-agnostic: it reads the level
 * count from the payload (5 / 20 / 30 / 50 / 200) at runtime. Viewport
 * virtualization keeps a deep book at 60 fps; price-bucket aggregation compacts
 * deep books; a size heatmap highlights resting liquidity; and it degrades
 * gracefully to nothing when no depth is available.
 *
 * Pure helpers (capability / aggregation / virtualization) are split out for
 * unit testing; the primitive draws on the top (overlay) canvas so frequent
 * depth updates only repaint the cheap overlay.
 */
import type { IPrimitive, PrimitiveHost, PrimitiveRenderContext, PrimitiveHit, TickSchedule, ZOrder } from '../index.js';
import type { MarketDepth } from '../feed/types.js';
export type LadderTier = 'none' | 'compact' | 'deep';
/** Capability tier from the live payload: drives graceful degradation. */
export declare function ladderCapability(depth: MarketDepth): LadderTier;
export interface LadderRow {
    price: number;
    bidQty: number;
    askQty: number;
}
/**
 * Merge bids + asks into price rows, optionally bucketing every `groupBy` ticks
 * (price-step aggregation for deep books), a bid into the group at or below its
 * price and an ask into the one at or above. Returns rows sorted high to low price.
 * Pass a `TickSchedule` in place of the tick size for an instrument whose tick
 * changes with price: each row is then a price its band allows, and a group
 * spans `groupBy` ticks of that band, so the step changes at a boundary.
 * There `groupBy` counts whole ticks, a fraction rounding down (2.5 groups by
 * 2), because a fractional group would label rows between the prices a band
 * allows. The constant path multiplies `tickSize * groupBy` as it always has.
 */
export declare function buildRows(depth: MarketDepth, tickSize: number | TickSchedule, groupBy?: number): LadderRow[];
/**
 * Virtualize: keep only rows whose y is inside the plot (± one row) and cap the
 * count to `maxRows` nearest the vertical centre (around the LTP). This is what
 * keeps a 200-level book cheap and readable.
 */
export declare function visibleRows(rows: readonly LadderRow[], priceToY: (p: number) => number, plotHeight: number, rowHeight: number, maxRows: number): LadderRow[];
export interface DomLadderOptions {
    tickSize: number;
    /**
     * Price-dependent ticks. When set, every row is a price the instrument can
     * trade at in its own band, `groupBy` counts whole ticks of that band (a
     * fraction rounds down), and `tickSize` is unused. Absent or null, rows step
     * by `tickSize`.
     */
    tickSchedule?: TickSchedule | null;
    /** Strip width in media px. */
    width: number;
    /**
     * Group every N ticks into one row (deep-book aggregation). With a
     * `tickSchedule`, N is whole ticks of each band: 2.5 groups by 2.
     */
    groupBy: number;
    /** Max rows drawn per frame (virtualization cap). */
    maxRows: number;
    rowHeight: number;
}
export declare const DEFAULT_DOM_LADDER_OPTIONS: DomLadderOptions;
export declare class DomLadder implements IPrimitive {
    private _opts;
    private _depth;
    private _host;
    private _rowHits;
    constructor(options?: Partial<DomLadderOptions>);
    attached(host: PrimitiveHost): void;
    detached(): void;
    zOrder(): ZOrder;
    setDepth(depth: MarketDepth): void;
    tier(): LadderTier;
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
    hitTest(x: number, y: number, rc: PrimitiveRenderContext): PrimitiveHit | null;
}
