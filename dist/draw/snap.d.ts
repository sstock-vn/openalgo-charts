import type { DrawingPoint, MagnetMode, MagnetRadius } from './types.js';
import type { DrawingChartHost } from './controller-types.js';
/** The 1.9.x boolean and the 2.0 modes, folded onto one. */
export declare function magnetModeOf(value: boolean | MagnetMode | undefined): MagnetMode;
/** A bar of the price series at its own time: what the price pane snaps to. */
export interface SnapBar {
    time: number;
    open: number;
    high: number;
    low: number;
    close: number;
}
/**
 * The slice of the chart the magnet reads. Every member past the data layer
 * is optional: without `priceToCoordinate` the weak magnet cannot judge
 * "close" on the price pane, without a pane's own projection (`panes`) a
 * study pane cannot be compared at all, and without the price series or the
 * studies there is nothing to snap to.
 */
type MagnetHost = Pick<DrawingChartHost, 'dataLayer' | 'priceToCoordinate' | 'primaryBars' | 'indicators' | 'panes' | 'seriesStyle'>;
/**
 * The price bar whose slot `time` falls in, or null past the data or on a
 * host that cannot say. What a drag snaps against: the chart reports no bar
 * while a drawing is in hand, only the pointer's time.
 */
export declare function barAt(host: MagnetHost, time: number): SnapBar | null;
/**
 * Where the magnet lands `point` on `paneIndex`, or null when it does not
 * pull. `bar` is the price bar the anchor is on: the one the chart reported
 * under the pointer, or `barAt` for a drag. `strong` always takes the nearest
 * value; `weak` only one within {@link WEAK_MAGNET_PX} on screen, so a click
 * on open space stays where it was made. `indicators` adds, on the price
 * pane, the values the overlay studies plot at that bar
 * (`DrawingControllerOptions.magnetIndicators`).
 */
export declare function magnetPoint(host: MagnetHost, point: DrawingPoint, paneIndex: number, mode: 'weak' | 'strong', pricePane: number, bar: SnapBar | null, radius?: MagnetRadius, indicators?: boolean): DrawingPoint | null;
export {};
