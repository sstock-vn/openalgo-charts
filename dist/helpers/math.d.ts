/** Clamp `value` into the inclusive range [min, max]. */
export declare function clamp(value: number, min: number, max: number): number;
/** Linear interpolation between `a` and `b` by fraction `t` (0..1). */
export declare function lerp(a: number, b: number, t: number): number;
/**
 * Round `value` to the nearest multiple of `step` (the instrument tick size).
 * Used for snapping dragged order/SL/TP prices to a valid tick. Returns
 * `value` unchanged when `step <= 0`.
 */
export declare function roundToTick(value: number, step: number): number;
/**
 * `x`, or the whole number it is within float noise of. A price divided by a
 * decimal step is seldom whole in binary when it is in decimal (100.3 / 0.1 is
 * 1002.9999999999999), so a count read through this reaches the level a price
 * touches exactly. Shared by the transforms' boxes and the profiles' rows.
 */
export declare function nearWhole(x: number): number;
/** Powers of ten a level on a grid of `step` is rounded to: eight decimals, or enough more to keep levels finer than 1e-8 apart. */
export declare function gridScale(step: number): number;
/**
 * Level `index` of a grid of `step` as a price, rounded so a level is one
 * number however it was reached: Renko edges added box by box drifted, 100
 * bricks of 0.1 from 100 closing at 109.99999999999943.
 */
export declare function gridPrice(index: number, step: number, scale?: number): number;
/** A canvas size: media px, or device px for a backing buffer. */
export interface Size {
    width: number;
    height: number;
}
/**
 * Pure: compute the integer device-pixel backing-buffer size for a canvas.
 * Here rather than in core/canvas.ts so a renderer can take it by path without
 * reaching back into the core.
 */
export declare function bitmapSize(mediaWidth: number, mediaHeight: number, dpr: number): Size;
/** Pure: snap a media-space coordinate to a crisp device-pixel edge. */
export declare function snapToDevicePixel(mediaCoord: number, dpr: number): number;
