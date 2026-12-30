import type { PriceScaleId } from './series.js';
/**
 * Whether a value is a {@link PriceScaleId}. The one copy of the rule: a scale
 * id arrives untyped from saved state and script hosts, and a pane answers its
 * right scale for any id it does not know, so every reader checks here first.
 */
export declare function isPriceScaleId(value: unknown): value is PriceScaleId;
export type PriceAxisSide = 'left' | 'right' | 'hidden';
/** Placement is independent of scale identity, formatting and numeric range. */
export interface PriceAxisPlacement {
    side: PriceAxisSide;
    /** Zero is nearest the plot; hidden scales retain an order for restoration. */
    order: number;
}
/** A visible axis column. Chart.priceAxisLayout returns x in pane CSS coordinates. */
export interface PriceAxisSlot {
    scaleId: PriceScaleId;
    side: 'left' | 'right';
    order: number;
    x: number;
    width: number;
}
/** Retains placement for vacant scales; a pane decides which registered scales are active. */
export declare class PriceAxisLayout {
    private readonly _configured;
    private readonly _placements;
    register(id: PriceScaleId): void;
    /** A prospective default does not create a scale merely because a caller inspects it. */
    get(id: PriceScaleId): PriceAxisPlacement;
    /** Insert at a clamped rank. An omitted rank retains the current side's order or appends. */
    set(id: PriceScaleId, side: PriceAxisSide, order?: number): boolean;
    /** Registration order is stable even when a scale changes side or rank. */
    entries(): readonly {
        scaleId: PriceScaleId;
        side: PriceAxisSide;
        order: number;
    }[];
    /** A requested placement also configures peers whose ranks it changes. */
    configured(id: PriceScaleId): boolean;
    /** Apply a validated snapshot, resetting omitted entries to defaults before ranking each side. */
    restore(overrides: ReadonlyMap<PriceScaleId, PriceAxisPlacement>): void;
    private _sideIds;
    private _reorder;
}
