import type { PriceScale } from '../scale/price-scale.js';
import type { Alert, AlertChartHost, AlertDrawingValue } from './types.js';
interface AlertVisualHost extends AlertChartHost {
    panes?(): readonly {
        priceScale: PriceScale;
    }[];
    primarySeries?(): {
        priceScale(): PriceScale;
    } | null;
}
/** `alert:<id>:<index>` taken apart, or null for an id that is not ours. */
export declare function parseAlertLineId(externalId: string): {
    id: string;
    index: number;
} | null;
/** One reusable line per bound. Evaluation and host notifications never depend on drawing. */
export declare class AlertVisuals {
    private readonly _chart;
    private readonly _lines;
    constructor(_chart: AlertVisualHost);
    update(alert: Alert, value: AlertDrawingValue | undefined, paused: boolean, timeframe?: string): void;
    /** Preview affects only the primitive; the controller owns the committed threshold. */
    preview(externalId: string, price: number): void;
    coordinateToPrice(externalId: string, y: number): number | undefined;
    remove(id: string): void;
    destroy(): void;
}
export {};
