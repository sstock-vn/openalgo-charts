/** Wheel deltas arrive in CSS pixels, lines or pages, depending on the device. */
export declare function wheelPixels(event: Pick<WheelEvent, 'deltaX' | 'deltaY' | 'deltaMode'>, width: number, height: number): {
    x: number;
    y: number;
};
/** Preserve the established 100 px mouse notch while allowing finer trackpad input. */
export declare function wheelLogFactor(delta: number): number;
/** What a held key makes of a wheel turn over the plot. */
export interface WheelKeyOptions {
    /** With Shift: scroll through time (`'pan'`, the default) or zoom as an unheld turn does. */
    shift?: 'pan' | 'zoom';
    /** With Ctrl or Cmd, a trackpad pinch included: zoom about the `'cursor'` (default) or about the chart's `zoomAnchor`. */
    ctrl?: 'cursor' | 'anchor';
}
/**
 * What one turn asks for: `pan`, the px to scroll by, or null for a zoom of
 * `zoom` px about the cursor or the anchor. A browser may turn a Shift wheel
 * sideways itself, so with Shift the distance is read from whichever way it came.
 */
export declare function routeWheel(event: Pick<WheelEvent, 'shiftKey' | 'ctrlKey' | 'metaKey'>, delta: {
    x: number;
    y: number;
}, onAxis: boolean, keys: WheelKeyOptions): {
    pan: number | null;
    zoom: number;
    aboutCursor: boolean;
};
