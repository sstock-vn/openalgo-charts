/** Wheel deltas arrive in CSS pixels, lines or pages, depending on the device. */
export declare function wheelPixels(event: Pick<WheelEvent, 'deltaX' | 'deltaY' | 'deltaMode'>, width: number, height: number): {
    x: number;
    y: number;
};
/** Preserve the established 100 px mouse notch while allowing finer trackpad input. */
export declare function wheelLogFactor(delta: number): number;
