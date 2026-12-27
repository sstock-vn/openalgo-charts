import type { IPrimitive, PrimitiveHost, PrimitiveRenderContext, PrimitiveHit } from './primitive.js';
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
export {};
