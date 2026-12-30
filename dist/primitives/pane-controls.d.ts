/**
 * The controls a pane carries besides its legend rows: the row that counts the
 * studies and folds their legends, and below it in this file the buttons of the
 * pane under the pointer, in its top right corner
 * (`paneControls: 'corner'`), and the two of the price axis under it, at the
 * foot of its strip (`axisChrome.priceButtons`).
 *
 * One primitive for the whole chart, moved to the pane the pointer is on: only
 * one pane is ever pointed at, and a set per pane would be a primitive on every
 * pane of every chart for something seen on one. It asks for its state at each
 * paint, so a pane folded or moved from elsewhere never leaves it stale.
 */
import type { PriceScaleId } from '../model/series.js';
import type { PriceScale } from '../scale/price-scale.js';
import type { IPrimitive, PrimitiveHit, PrimitiveHost, PrimitiveRenderContext } from './primitive.js';
import { type PaneLegendAction } from './pane-legend.js';
/** What the buttons act on now. Null while there is nothing to offer. */
export interface PaneControlsState {
    paneIndex: number;
    actions: readonly PaneLegendAction[];
    collapsed: boolean;
    maximized: boolean;
    /** The price axis the pointer is on, in place of the pane's own buttons. */
    axis: {
        x: number;
        width: number;
        scaleId: PriceScaleId;
        scale: PriceScale;
    } | null;
}
export declare class PaneControls implements IPrimitive {
    private readonly _state;
    private _host;
    private _boxes;
    constructor(state: () => PaneControlsState | null);
    attached(host: PrimitiveHost): void;
    detached(): void;
    zOrder(): 'top';
    refresh(): void;
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
    private _drawPane;
    private _drawAxis;
    /** Opaque, as the time navigator's: a series showing through a glyph reads as a fault. One that is on is inverted. */
    private _plate;
    hitTest(x: number, y: number): PrimitiveHit | null;
}
export declare const INDICATOR_LEGEND_TOGGLE = "indicator-legend::toggle";
interface ToggleOptions {
    count: number;
    collapsed: boolean;
    left: number;
    top: number;
    height: number;
    /** The host's wording of the row; the default is used when absent. */
    label?: ((count: number) => string) | undefined;
}
/** Internal chart control. Its label and hit area never depend on hover or readout switches. */
export declare class IndicatorLegendToggle implements IPrimitive {
    private _host;
    private _bounds;
    private _options;
    attached(host: PrimitiveHost): void;
    detached(): void;
    zOrder(): 'top';
    setOptions(options: ToggleOptions): void;
    draw(ctx: CanvasRenderingContext2D, rc: PrimitiveRenderContext): void;
    hitTest(x: number, y: number): PrimitiveHit | null;
}
/**
 * @internal What a pane's frame draws and the pointer can reach: a folded
 * pane only its legend rows and its buttons, and with `legendsHidden` no
 * legend row, no fold row and no buttons at all
 * (`ChartOptions.legendHiddenWhileMeasuring`).
 */
export declare function paneLivePrimitives(all: readonly IPrimitive[], collapsed: boolean, legendsHidden: boolean): readonly IPrimitive[];
export {};
