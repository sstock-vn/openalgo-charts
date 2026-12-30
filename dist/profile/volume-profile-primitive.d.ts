/**
 * Volume Profile renderer (ARCHITECTURE.md §8, §6A). Draws the output of
 * `computeVolumeProfileSessions` as a horizontal volume histogram per session,
 * anchored at the session's left or right edge. Display modes: `total` (one bar),
 * `buySell` (buy vs sell split), and `delta` (net, colored by sign). POC and
 * Value Area are drawn as lines with labels, with an optional value-area fill and
 * dimming of rows outside the value area. A pane primitive that overlays the
 * price range (its `autoscaleInfo` reports its extent so a profile-only chart
 * still frames correctly).
 */
import type { IPrimitive, PrimitiveHost, PrimitiveRenderContext, ZOrder } from '../index.js';
import type { VolumeProfileFamilyResult } from './volume-profile-family.js';
export type VolumeDisplayMode = 'total' | 'buySell' | 'delta';
export type VolumeProfileSide = 'left' | 'right';
export interface VolumeProfilePrimitiveOptions {
    displayMode: VolumeDisplayMode;
    /** Anchor the bars at the session's left or right edge. */
    side: VolumeProfileSide;
    /** Maximum bar length in media px. */
    width: number;
    opacity: number;
    barColor: string;
    buyColor: string;
    sellColor: string;
    showPoc: boolean;
    pocColor: string;
    showPocLabel: boolean;
    showValueArea: boolean;
    vahColor: string;
    valColor: string;
    showValueAreaLabels: boolean;
    highlightValueArea: boolean;
    valueAreaFillColor: string;
    valueAreaFillOpacity: number;
    /** Opacity multiplier for rows outside the value area (1 = no dimming). */
    valueAreaOpacityDim: number;
    /** Show a price label at the session edge for the POC/value area. */
    labelSide: VolumeProfileSide;
    zOrder: ZOrder;
}
export declare const DEFAULT_VOLUME_PROFILE_PRIMITIVE_OPTIONS: VolumeProfilePrimitiveOptions;
export declare class VolumeProfile implements IPrimitive {
    private _result;
    private _opts;
    private _host;
    constructor(result?: VolumeProfileFamilyResult | null, opts?: Partial<VolumeProfilePrimitiveOptions>);
    attached(host: PrimitiveHost): void;
    detached(): void;
    zOrder(): ZOrder;
    autoscaleInfo(): {
        min: number;
        max: number;
    } | null;
    setData(result: VolumeProfileFamilyResult): void;
    setOptions(patch: Partial<VolumeProfilePrimitiveOptions>): void;
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
    private _segments;
    private _drawSession;
}
