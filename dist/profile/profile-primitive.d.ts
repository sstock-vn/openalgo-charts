/**
 * Horizontal profile renderer (ARCHITECTURE.md §6A): volume-at-price / TPO-count
 * bars drawn sideways with POC + Value-Area lines. A pane primitive that
 * overlays the existing price range, so it does not drive autoscale.
 *
 * The footprint renderer lives in `footprint-primitive.ts`.
 */
import type { IPrimitive, PrimitiveHost, PrimitiveRenderContext, ZOrder } from '../index.js';
export interface ProfileLevel {
    price: number;
    value: number;
}
export interface HorizontalProfileOptions {
    buckets: ProfileLevel[];
    poc: number;
    vah: number;
    val: number;
    /** Strip width in media px. */
    width: number;
    side: 'left' | 'right';
    barColor: string;
    vaColor: string;
}
export declare class HorizontalProfile implements IPrimitive {
    private _opts;
    private _host;
    constructor(opts: HorizontalProfileOptions);
    attached(host: PrimitiveHost): void;
    detached(): void;
    zOrder(): ZOrder;
    autoscaleInfo(): null;
    setData(opts: HorizontalProfileOptions): void;
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
}
