/**
 * Bracket group (ARCHITECTURE.md §9.1). SL + Target lines tied to a position,
 * with theme-derived shaded risk/reward zones, rounded "SL/TP @ price" chips at
 * the left edge, and an R:R chip near entry: the core advanced-trade-management
 * visualisation. The SL/TP lines thicken on hover and are draggable (OCO modify).
 * They hit-test as `bracket-sl:<symbol>` and `bracket-tp:<symbol>`, or with a
 * `hitKey` in place of the symbol, as `PositionMarker` does.
 */
import type { IPrimitive, PrimitiveHost, PrimitiveRenderContext, PrimitiveHit, ZOrder } from '../index.js';
import type { OrderSide } from './types.js';
export interface BracketState {
    symbol: string;
    /** The exchange and product of the position it protects, when the book names them. */
    exchange?: string | undefined;
    product?: string | undefined;
    side: OrderSide;
    entry: number;
    stop: number;
    target: number;
}
export declare class BracketGroup implements IPrimitive {
    private _state;
    private _host;
    private readonly _hitKey;
    constructor(state: BracketState, options?: {
        hitKey?: string | undefined;
    });
    /** What its hit ids name after `bracket-sl:` and `bracket-tp:`: the `hitKey` it was built with, else the symbol. */
    get hitKey(): string;
    attached(host: PrimitiveHost): void;
    detached(): void;
    zOrder(): ZOrder;
    get state(): BracketState;
    update(state: BracketState): void;
    autoscaleInfo(): {
        min: number;
        max: number;
    };
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
    hitTest(x: number, y: number, rc: PrimitiveRenderContext): PrimitiveHit | null;
}
