/**
 * HiDPI canvas handling (ARCHITECTURE.md §3.1).
 *
 * Each canvas has two coordinate systems: **media** (CSS px, what you reason
 * about) and **bitmap** (device px = media × devicePixelRatio, the backing
 * buffer). Drawing 1px lines in the bitmap scope with integer snapping keeps
 * them crisp on retina/HiDPI displays.
 */
/**
 * Pure: move every boundary between stacked boxes onto a device-pixel edge,
 * so each box is a whole number of device pixels tall.
 *
 * Shared by weight, three panes in 517 px are 310.2 px and 103.4 px tall, and
 * at a device pixel ratio of 1.5 their boundaries fall inside a device pixel.
 * A canvas sized to such a box has a backing store the browser has to stretch
 * by a fraction of a pixel to cover it, which blurs every line on it, and the
 * separator lands on a row the two panes share. Rounding the running
 * total, rather than each height, keeps the error at half a device pixel per
 * boundary instead of letting it accumulate down the stack, and leaves the
 * outer edge where the caller put it: the container's own box is the browser's.
 */
export declare function alignToDevicePixels(boxes: readonly {
    top: number;
    height: number;
}[], dpr: number): {
    top: number;
    height: number;
}[];
/**
 * Pure: whether the rule between stacked panes is drawn as the pane's 1 px top
 * border, with the pane's canvases starting under it. At a whole-number ratio
 * 1 px is a whole number of device pixels, so the canvases under the border
 * still start on a device pixel, and the layout stays the one every release
 * before this has shown. At a fractional ratio a 1 px border ends part way
 * into a device pixel, so the rule is laid over the canvases instead
 * (`hairlineHeight`). A ratio that cannot be used counts as 1.
 */
export declare function separatorIsBorder(dpr: number): boolean;
/**
 * Pure: the height in CSS px of a rule that covers whole device pixels, at
 * least one. At ratios 1, 2 and 3 that is 1 px; at 1.25 and 1.5 it is one
 * device pixel, where 1 px would end part way into the next.
 */
export declare function hairlineHeight(dpr: number): number;
/**
 * A single `<canvas>` element with media/bitmap sizing. Constructed only in a
 * browser; the size math above is the part exercised by unit tests.
 */
export declare class CanvasLayer {
    readonly element: HTMLCanvasElement;
    readonly ctx: CanvasRenderingContext2D;
    private _mediaWidth;
    private _mediaHeight;
    private _dpr;
    /** The device-pixel box the browser last reported for this canvas, 0 when none is trusted. */
    private _deviceWidth;
    private _deviceHeight;
    constructor(doc: Document, zIndex: number);
    get mediaWidth(): number;
    get mediaHeight(): number;
    get pixelRatio(): number;
    /** Resize backing buffer + CSS box. No-op if nothing changed. */
    resize(mediaWidth: number, mediaHeight: number, dpr: number): void;
    /**
     * Size the backing store to the device pixels the browser reports the box
     * covers (`devicePixelContentBoxSize`). `media x dpr` is only an estimate:
     * a box that starts part way into a device pixel is snapped by the browser
     * to one pixel more or fewer, and a backing store one pixel off is stretched
     * across the box, blurring everything on it. The media size and the ratio
     * are unchanged, so drawing code keeps scaling by `dpr`.
     *
     * A report more than a pixel away from `media x dpr` is not a snapped box
     * but a different scale, and is refused: an emulated device scale reports
     * the box at the host's real ratio while `devicePixelRatio` says another,
     * and a store sized to it would crop the chart.
     *
     * Returns true when the bitmap changed, which clears it: the caller repaints.
     */
    setDeviceSize(width: number, height: number): boolean;
    /**
     * Drop the reported box, for a report the caller could not match to this
     * canvas's current size: `resize` then estimates until the next report.
     */
    forgetDeviceSize(): void;
    /** A reported device size, if it is whole, positive and within a pixel of `estimate`. */
    private _reported;
    /**
     * A device size last reported, if a box of `estimate` device pixels can
     * still snap to it: the floor or the ceiling of the estimate, which for a
     * whole size is the one less than a pixel away.
     */
    private _snapsTo;
    /** Clear the whole bitmap and reset the transform to bitmap (device-px) scope. */
    clearBitmap(): void;
}
