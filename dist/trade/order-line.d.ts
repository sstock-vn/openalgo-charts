/**
 * Working-order line (ARCHITECTURE.md §9.1). A horizontal dashed line at the
 * order price, colored by side, with a broker-style segmented pill group on the
 * line ([SIDE][qty][TYPE price ±LTP-distance][close]) and a compact price tag on
 * the axis. Pending (un-acked) orders draw dimmed; partial fills show progress
 * (3/10). Hover thickens the line (hit-test `order:<id>`, ns-resize cursor for
 * drag-to-modify; the close segment hit-tests as `order:<id>::close`).
 */
import type { IPrimitive, PrimitiveHost, PrimitiveRenderContext, PrimitiveHit, ZOrder } from '../index.js';
import type { Order } from './types.js';
export declare class WorkingOrderLine implements IPrimitive {
    private _order;
    private _ltp;
    private _host;
    private _group;
    private readonly _extent;
    /** Pre-drag price, self-captured on the first dragged frame (drag ghost). */
    private _ghost;
    constructor(order: Order, options?: {
        extentFromRight?: number;
    });
    attached(host: PrimitiveHost): void;
    detached(): void;
    zOrder(): ZOrder;
    get order(): Order;
    update(order: Order): void;
    setLtp(ltp: number): void;
    autoscaleInfo(): {
        min: number;
        max: number;
    };
    private _price;
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
    hitTest(x: number, y: number, rc: PrimitiveRenderContext): PrimitiveHit | null;
}
