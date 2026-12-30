/**
 * Time navigator (ARCHITECTURE.md section 8): hover-revealed zoom, reset and
 * one-bar step controls just above the time axis.
 *
 * Invisible until the pointer nears the bottom of the chart, so a clean chart
 * stays clean. It fades in and out rather than snapping, which is what keeps it
 * from reading as a glitch when the cursor crosses the reveal band.
 *
 * Reveal is driven by an explicit `setPointer` from the chart, **not** by
 * `rc.hoverId`. Hover ids come from `bestHit`, which picks the nearest primitive,
 * so a drawing or an order line near the bottom of the chart would win the
 * hit and silently hide the controls. Pointer position is the honest input here;
 * hit-testing still owns the buttons themselves.
 */
import type { IPrimitive, PrimitiveHit, PrimitiveHost, PrimitiveRenderContext, ZOrder } from './primitive.js';
/** Command each button runs. These are `Chart` shortcut command ids. */
export type TimeNavigatorAction = 'zoomOut' | 'zoomIn' | 'resetScale' | 'panLeftBar' | 'panRightBar' | 'scrollToLatest';
/** Colours of the button plates, where the theme's own mix is not the look wanted. */
export interface TimeNavigatorButtonStyle {
    background?: string;
    hoverBackground?: string;
    /** Outline. `'transparent'` leaves it out. */
    border?: string;
    icon?: string;
    /** A soft shadow under the plate in this colour. Default none. */
    shadow?: string;
}
export interface TimeNavigatorOptions {
    /** Prefix for hit ids. Lets a host run more than one. */
    id: string;
    /** Buttons, left to right. A `null` inserts a gap between groups. */
    buttons: readonly (TimeNavigatorAction | null)[];
    /** Button box size in media px. */
    size: number;
    /** Gap between buttons, and the wider gap a `null` produces. */
    gap: number;
    groupGap: number;
    /** Distance from the bottom of the plot to the bottom of the buttons. */
    bottomMargin: number;
    /**
     * Height of the reveal band above the plot bottom. The pointer anywhere in
     * this band brings the controls in.
     */
    revealHeight: number;
    /** Seconds the fade takes. 0 disables the animation. */
    fadeSeconds: number;
    /** Tooltip label overrides per action. */
    labels: Partial<Record<TimeNavigatorAction, string>>;
    /** Optional keyboard hint shown next to the label, e.g. `"Ctrl + −"`. */
    hints: Partial<Record<TimeNavigatorAction, string>>;
    /** Show the tooltip above the hovered button. */
    showTooltip: boolean;
    /**
     * A button at the bottom right of the plot that scrolls back to the latest
     * bar, there for as long as that bar is off screen to the right. Default false.
     */
    latestButton: boolean;
    /** Plate colours. Unset fields keep the ones mixed from the theme. */
    buttonStyle: TimeNavigatorButtonStyle;
    font: number;
    radius: number;
    zOrder: ZOrder;
}
export declare const DEFAULT_TIME_NAVIGATOR_OPTIONS: TimeNavigatorOptions;
export declare class TimeNavigator implements IPrimitive {
    private _opts;
    private _host;
    /** Button geometry from the last paint, in media px relative to the plot. */
    private _boxes;
    /** The way back to the latest bar, while it is offered. */
    private _latest;
    /** Pointer in plot-local media px, or null when it left the pane. */
    private _pointer;
    /** 0 hidden, 1 fully shown. Eased toward the target each frame. */
    private _opacity;
    private _lastFrameMs;
    private _now;
    constructor(opts?: Partial<TimeNavigatorOptions>, now?: () => number);
    attached(host: PrimitiveHost): void;
    detached(): void;
    zOrder(): ZOrder;
    options(): TimeNavigatorOptions;
    setOptions(patch: Partial<TimeNavigatorOptions>): void;
    /**
     * Tell the navigator where the pointer is, in plot-local media px. `null`
     * when it leaves. The chart calls this; hosts driving their own navigator
     * should too.
     */
    setPointer(p: {
        x: number;
        y: number;
    } | null): void;
    /** True when the pointer is inside the reveal band. */
    private _revealed;
    private _targetOpacity;
    /** Top of the reveal band, recomputed each paint from the plot height. */
    private _revealTop;
    /** Whether the fade is still running: the chart keeps painting while true. */
    animating(): boolean;
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
    private _boxAt;
    /** Which button the pointer is over, or null. */
    private _hoveredAction;
    private _button;
    private _tooltip;
    /**
     * Buttons hit-test only while visible, so a hidden navigator never steals a
     * click from the chart body underneath it.
     */
    hitTest(x: number, y: number): PrimitiveHit | null;
}
/** Blend two colours; `t` 0 -> a, 1 -> b. Used for opaque plates over the series. */
export declare function mix(a: string, b: string, t: number): string;
