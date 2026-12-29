/**
 * Position marker (ARCHITECTURE.md §9.1). A line at the average entry price
 * with a broker-style segmented pill group ([LONG|SHORT][qty][P&L (pct)][close]),
 * a compact avg-price tag on the axis, and a shaded entry-to-LTP band colored by
 * P&L sign. Updates cheaply on every LTP tick. The close segment hit-tests as
 * `position:<symbol>::close` (wire it to your square-off flow), or with a
 * `hitKey` in place of the symbol: `TradeController` gives one to each row of a
 * symbol it draws more than once, so a click names one product.
 */
import type { IPrimitive, PrimitiveHost, PrimitiveRenderContext, PrimitiveHit, ZOrder } from '../index.js';
import type { Position } from './types.js';
export declare class PositionMarker implements IPrimitive {
    private _position;
    private _ltp;
    private _host;
    private _group;
    private readonly _extent;
    private readonly _hitKey;
    constructor(position: Position, options?: {
        extentFromRight?: number;
        hitKey?: string | undefined;
    });
    /** What its hit ids name after `position:`: the `hitKey` it was built with, else the symbol. */
    get hitKey(): string;
    attached(host: PrimitiveHost): void;
    detached(): void;
    zOrder(): ZOrder;
    get position(): Position;
    update(position: Position): void;
    setLtp(ltp: number): void;
    autoscaleInfo(): {
        min: number;
        max: number;
    };
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
    hitTest(x: number, y: number, rc: PrimitiveRenderContext): PrimitiveHit | null;
}
