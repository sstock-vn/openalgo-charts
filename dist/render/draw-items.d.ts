import type { DrawItem } from '../model/chart-type-registry.js';
import { type DataLayer, type SeriesId } from '../model/data-layer.js';
import type { TimeScale } from '../scale/time-scale.js';
import { type LodKind } from '../model/conflation.js';
/** The level of detail a frame asks for: the reduction, and the ratio and factor its columns follow. */
export interface LodRequest {
    kind: LodKind;
    dpr: number;
    factor: number;
}
/** What maps a price to media-px y: a price scale. */
interface PriceMapper {
    priceToY(price: number): number;
}
export interface SeriesDrawItems {
    /** This frame's items, in drawing order. The same array every frame. */
    readonly items: DrawItem[];
    /**
     * Maps with the scale the last `build` was given. One function for the life
     * of the series, so the renderer's call to it keeps a single target and the
     * compiler can fold it in, rather than a new closure every frame.
     */
    readonly priceToY: (price: number) => number;
    /** Logical index of the first bar in view in the last `build`, or -1 when none was. */
    firstIndex(): number;
    /**
     * Fill `items` with the bars of series `id` whose logical index, shifted by
     * `shift`, lands in [from + shift, to + shift], each at the x its shifted
     * index maps to. With `lod`, the bars go through the level of detail on the
     * way and `items` holds its columns instead. With `edges`, the series' bar
     * just before and just after that span are included too, off screen and
     * marked with `edgeX`, for a renderer that draws a segment between
     * neighbouring bars. They bypass the level of detail: a bar off screen
     * belongs to no column, and the columns in view stay what they are without it.
     */
    build(layer: DataLayer, id: SeriesId, from: number, to: number, shift: number, timeScale: TimeScale, scale: PriceMapper, lod: LodRequest | null, edges?: boolean): DrawItem[];
}
/**
 * One series' draw items. A closure rather than a class, for the same reason
 * as `createLodColumns`: its state costs the bundle a letter a name.
 */
export declare function createSeriesDrawItems(): SeriesDrawItems;
export {};
