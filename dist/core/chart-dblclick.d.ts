import { type InvalidateMask } from './invalidate-mask.js';
import type { LogicalRange } from '../scale/time-scale.js';
/**
 * The members of the chart an axis double-click reads and drives, written out
 * rather than taken from `Chart` so this module stays off the chart's import loop.
 */
export interface AxisDoubleClickHost {
    readonly _width: number;
    readonly _leftAxisWidth: number;
    readonly _rightAxisWidth: number;
    readonly _timeAxisHeight: number;
    readonly _timeScale: {
        visibleRange(): LogicalRange;
    };
    readonly _navigation: {
        readonly zoomEnabled?: boolean;
    };
    readonly _motion: {
        _stopNavigationMotion(): void;
    };
    _hasFitContent: boolean;
    _bottomPaneIndex(): number;
    _fitDefaultView(): boolean;
    _emitViewportIfMoved(before: LogicalRange): void;
    /** Method syntax on purpose: it accepts the chart's narrower scale id type. */
    setPriceAxisAutoFit(paneIndex: number, scaleId: string, on: boolean): void;
    invalidate(build: (mask: InvalidateMask) => void): void;
}
/**
 * A double-click on an axis resets that axis alone: a price axis goes back to
 * auto-fit, the time axis to the default view, and the other axes keep what
 * the user set. Returns false when the press was on a plot, which the caller
 * then handles with the plot's action.
 */
export declare function axisDoubleClick(host: AxisDoubleClickHost, p: {
    x: number;
    pane: number;
    localY: number;
    paneHeight: number;
}, slot: {
    readonly scaleId: string;
} | undefined): boolean;
