/**
 * The value-level helpers of the chart-wide history (history.ts): equality
 * over the plain data a capture holds, and the study-source references inside
 * a study's settings. Pure and stateless, so they live apart from the class
 * that records and walks the steps.
 */
import type { Chart, IndicatorSettings, SeriesApi } from '../index.js';
/** Structural equality for the plain data a capture holds. */
export declare function same(a: unknown, b: unknown): boolean;
export declare const isSource: (v: unknown) => v is {
    kind: 'indicator';
    instanceId: string;
    plotKey: string;
};
/** Settings with every study-source reference renamed, as a detached copy. */
export declare function renameSources(settings: Readonly<IndicatorSettings>, rename: (id: string) => string): IndicatorSettings;
/**
 * A series' chart type as a step records it: the renderer, and after a `+` the
 * transform the chart applies, so point and figure drawn from a host's own
 * columns and point and figure the chart forms are two types, and a series
 * with no transform records exactly what it always did.
 */
export declare function chartTypeOf(chart: Chart, series: SeriesApi): string | null;
/** Put a recorded chart type back, through the host's own setter when it gave one. */
export declare function setChartTypeOf(chart: Chart, series: SeriesApi, recorded: string, set?: (type: string) => unknown): void;
